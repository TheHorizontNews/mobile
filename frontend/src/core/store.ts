import { AppState as RNAppState } from "react-native";
import { useSyncExternalStore } from "react";

import { setThemeId } from "@/src/theme";
import { storage } from "@/src/utils/storage";

import { ACHIEVEMENTS, createDefaultState, EARN_TIERS, PENALTY_TIERS, requiredXp } from "./data";
import { haptic, playSound, setFeedbackPrefs, type SoundId } from "./feedback";
import { cancelScheduled, scheduleTimerEnd } from "./notify";
import type { AppState, InventoryItem, PiggyGoal, SaveStatus, Snapshot, Task, TimerSession } from "./types";

export const STORAGE_KEY = "respect_system_v3_rpg";
const BACKUP_KEY = "respect_system_backup";

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 9)}`;
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const today = () => new Date().toLocaleDateString("ru-RU");
const nowStr = () => new Date().toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/* ------------------------------------------------------------------ */
/* UI store: toasts, sheets, save status                               */
/* ------------------------------------------------------------------ */
export type SheetState =
  | { type: "timerPrompt"; task: Task }
  | { type: "timer" }
  | { type: "taskEditor"; task: Task }
  | { type: "rewardEditor"; item: InventoryItem }
  | { type: "goalEditor"; goal: PiggyGoal }
  | { type: "journal" }
  | { type: "dayResult"; text: string; tone: "good" | "bad" }
  | null;
export type Toast = { id: string; text: string; tone: "good" | "bad" | "info" | "gold" };
interface UiState { loaded: boolean; saveStatus: SaveStatus; toast: Toast | null; sheet: SheetState; baseCamp: boolean }

let ui: UiState = { loaded: false, saveStatus: "loading", toast: null, sheet: null, baseCamp: false };
const uiListeners = new Set<() => void>();
function setUi(patch: Partial<UiState>) { ui = { ...ui, ...patch }; uiListeners.forEach((l) => l()); }
const subUi = (l: () => void) => { uiListeners.add(l); return () => { uiListeners.delete(l); }; };
export function useUi<T>(select: (s: UiState) => T): T {
  return useSyncExternalStore(subUi, () => select(ui), () => select(ui));
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;
export function showToast(text: string, tone: Toast["tone"] = "info") {
  if (toastTimer) clearTimeout(toastTimer);
  setUi({ toast: { id: uid(), text, tone } });
  toastTimer = setTimeout(() => setUi({ toast: null }), 2800);
}
export const openSheet = (sheet: SheetState) => setUi({ sheet });
export const closeSheet = () => setUi({ sheet: null });
export const dismissBaseCamp = () => setUi({ baseCamp: false });

/* ------------------------------------------------------------------ */
/* App state                                                           */
/* ------------------------------------------------------------------ */
let state: AppState = createDefaultState();
const listeners = new Set<() => void>();
const sub = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getState = () => state;
export function useApp<T>(select: (s: AppState) => T): T {
  return useSyncExternalStore(sub, () => select(state), () => select(state));
}

function applyPrefs(s: AppState) {
  setThemeId(s.theme);
  setFeedbackPrefs({ soundOn: s.alarmSettings.soundOn, hapticsOn: s.alarmSettings.hapticsOn, volume: s.alarmSettings.volume });
}

function setState(next: AppState) {
  state = next;
  applyPrefs(next);
  listeners.forEach((l) => l());
  scheduleSave();
}

/* Persistence: primary + backup key, debounced, flushed on background. */
let saveTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSave() {
  if (!ui.loaded) return;
  if (ui.saveStatus !== "saving") setUi({ saveStatus: "saving" });
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void flushSave(), 200);
}
export async function flushSave() {
  if (!ui.loaded) return;
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  const json = JSON.stringify({ ...state, undoStack: state.undoStack.slice(-15), redoStack: [], lastActiveTimestamp: Date.now() });
  const a = await storage.setItem(STORAGE_KEY, json);
  const b = await storage.setItem(BACKUP_KEY, json);
  setUi({ saveStatus: a || b ? "saved" : "error" });
}

function normalizeTask(task: Partial<Task>): Task {
  return {
    id: task.id || uid(),
    categoryId: task.categoryId || "cat_routine",
    kind: task.kind || "earn",
    tierId: task.tierId || "tier_2",
    title: task.title || "Без названия",
    desc: task.desc || "",
    points: Number(task.points) || 0,
    xp: Number(task.xp) || 0,
    hourly: Boolean(task.hourly),
    boss: Boolean(task.boss || task.tierId === "tier_boss"),
    mandatory: Boolean(task.mandatory),
    doneToday: Boolean(task.doneToday),
    bossDoneToday: Boolean(task.bossDoneToday),
    accumulatedMins: Number(task.accumulatedMins) || 0,
    pausedRemSec: Number(task.pausedRemSec) || 0,
    pausedElapsedSec: Number(task.pausedElapsedSec) || 0,
    subtasks: Array.isArray(task.subtasks) ? task.subtasks : [],
    icon: task.icon || "bolt",
    color: task.color || "emerald",
  };
}

export function migrateState(input: unknown): { state: AppState; wasAway: boolean } {
  const defaults = createDefaultState();
  if (!input || typeof input !== "object") return { state: defaults, wasAway: false };
  const old = input as Partial<AppState>;
  const wasAway = Boolean(old.lastActiveTimestamp && Date.now() - old.lastActiveTimestamp > 48 * 3600 * 1000);
  const merged: AppState = {
    ...defaults,
    ...old,
    version: 5,
    points: Number(old.points) || 0,
    gameOver: Boolean(old.gameOver),
    activeTimer: old.activeTimer && old.activeTimer.taskId ? old.activeTimer : null,
    alarmSettings: { ...defaults.alarmSettings, ...(old.alarmSettings || {}), defaultTimerOn: false },
    stats: { ...defaults.stats, ...(old.stats || {}) },
    categories: Array.isArray(old.categories) && old.categories.length ? old.categories : defaults.categories,
    tasks: Array.isArray(old.tasks) ? old.tasks.map(normalizeTask) : defaults.tasks,
    inventory: Array.isArray(old.inventory) ? old.inventory : defaults.inventory,
    piggyBank: Array.isArray(old.piggyBank) ? old.piggyBank : defaults.piggyBank,
    achievements: ACHIEVEMENTS.map((a) => ({ ...a, unlocked: false, unlockedAt: null, ...((old.achievements || []).find((o) => o.id === a.id) || {}), title: a.title, desc: a.desc, icon: a.icon, hidden: a.hidden })),
    history: Array.isArray(old.history) ? old.history : [],
    undoStack: [],
    redoStack: [],
    lastActiveTimestamp: Date.now(),
  };
  if (wasAway) {
    const ach = merged.achievements.find((i) => i.id === "ach_return");
    if (ach && !ach.unlocked) { ach.unlocked = true; ach.unlockedAt = today(); merged.unviewedAchievements += 1; }
  }
  return { state: merged, wasAway };
}

async function readKey(key: string): Promise<unknown | null> {
  const raw = await storage.getItem(key, null);
  if (typeof raw !== "string") return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export async function loadApp() {
  const primary = await readKey(STORAGE_KEY);
  const data = primary ?? (await readKey(BACKUP_KEY));
  const { state: loaded, wasAway } = migrateState(data);
  state = loaded;
  applyPrefs(loaded);
  setUi({ loaded: true, saveStatus: "saved", baseCamp: wasAway });
  listeners.forEach((l) => l());
}

RNAppState.addEventListener("change", (s) => { if (s !== "active") void flushSave(); });

/* ------------------------------------------------------------------ */
/* Game logic                                                          */
/* ------------------------------------------------------------------ */
let events: { sound?: SoundId; toast?: Toast["tone"]; text?: string }[] = [];

function snapshot(label: string, s: AppState): Snapshot {
  const { points, level, xp, hearts, streak, bestStreak, dayCount, tasks, inventory, piggyBank, stats, history, gameOver } = clone(s);
  return { label, state: { points, level, xp, hearts, streak, bestStreak, dayCount, tasks, inventory, piggyBank, stats, history, gameOver } };
}

function addXp(s: AppState, amount: number) {
  s.xp += amount;
  while (s.xp >= requiredXp(s.level)) { s.xp -= requiredXp(s.level); s.level += 1; events.push({ sound: "achievement", toast: "gold", text: `Новый уровень: ${s.level}` }); }
  while (s.xp < 0 && s.level > 1) { s.level -= 1; s.xp += requiredXp(s.level); }
  if (s.xp < 0) s.xp = 0;
}

function log(s: AppState, text: string, deltaPts = 0, deltaXp = 0) {
  s.history.unshift({ id: uid(), text, deltaPts, deltaXp, at: nowStr() });
  s.history = s.history.slice(0, 150);
}

function unlock(s: AppState, id: string) {
  const a = s.achievements.find((i) => i.id === id);
  if (!a || a.unlocked) return;
  a.unlocked = true; a.unlockedAt = today(); s.unviewedAchievements += 1;
  events.push({ sound: "achievement", toast: "gold", text: `Монумент открыт: ${a.title}` });
}

function checkAchievements(s: AppState) {
  const c: Record<string, boolean> = {
    ach_first: s.stats.totalTasksCompleted >= 1,
    ach_focus60: s.stats.timers60Completed >= 1,
    ach_lvl3: s.level >= 3,
    ach_piggy: s.stats.piggyGoalsCompleted >= 1,
    ach_streak3: s.bestStreak >= 3,
    ach_boss: s.stats.bossTasksCompleted >= 1,
    ach_rest: s.stats.invHoursSpent >= 1,
    ach_creator: s.stats.customItemsCreated >= 1,
    ach_survivor: s.stats.survivedAt1Heart,
  };
  Object.entries(c).forEach(([id, ok]) => { if (ok) unlock(s, id); });
}

function loseHeart(s: AppState, reason: string) {
  s.hearts = Math.max(0, s.hearts - 1);
  events.push({ sound: "penalty", toast: "bad", text: `Потеряно сердце: ${reason}` });
  if (s.hearts > 0) return;
  if (s.difficulty === "hardcore") {
    s.gameOver = true;
    log(s, "Хардкор: все сердца потеряны");
  } else {
    s.hearts = 1;
    const debt = s.points < 0 ? -s.points : 0;
    s.points = Math.max(0, s.points);
    s.streak = 0;
    log(s, `Устойчивость: подъём с 1 сердцем${debt ? `, долг ${debt} списан` : ""}`);
    events.push({ toast: "info", text: "Устойчивость: вы поднимаетесь с одним сердцем" });
  }
}

function flushEvents(): boolean {
  const list = events; events = [];
  const last = list.filter((e) => e.text).at(-1);
  const sound = list.find((e) => e.sound === "achievement")?.sound || list.find((e) => e.sound)?.sound;
  if (sound) playSound(sound);
  if (last?.text) showToast(last.text, last.toast);
  return Boolean(last?.text);
}

function commit(label: string, change: (d: AppState) => void, opts: { undo?: boolean } = {}): boolean {
  const next = clone(state);
  if (opts.undo !== false) { next.undoStack = [...state.undoStack, snapshot(label, state)].slice(-25); next.redoStack = []; }
  change(next);
  checkAchievements(next);
  next.lastActiveTimestamp = Date.now();
  setState(next);
  return flushEvents();
}

const findTask = (s: AppState, id: string) => s.tasks.find((t) => t.id === id);

function awardTask(d: AppState, t: Task, label: string) {
  d.points += t.points; addXp(d, t.xp); t.doneToday = true;
  if (t.boss) { t.bossDoneToday = true; d.stats.bossTasksCompleted += 1; }
  d.stats.totalEarnedPoints += t.points; d.stats.totalTasksCompleted += 1;
  log(d, label, t.points, t.xp);
}

export function completeTask(taskId: string) {
  const task = findTask(state, taskId);
  if (!task) return;
  if (task.kind === "penalty") {
    const toasted = commit(`Штраф: ${task.title}`, (d) => {
      const t = findTask(d, taskId)!;
      d.points -= t.points; addXp(d, -t.xp); d.stats.conscienceChecksDone += 1;
      log(d, `Штраф: ${t.title}`, -t.points, -t.xp);
      events.push({ sound: "penalty" });
      if (d.points < 0) loseHeart(d, "счёт ушёл в минус");
    });
    haptic("warning");
    if (!toasted) showToast(`Штраф учтён: −${task.points}`, "bad");
    return;
  }
  if (task.boss && task.bossDoneToday) { showToast("Босс уже повержен сегодня", "info"); return; }
  const toasted = commit(`Задача: ${task.title}`, (d) => awardTask(d, findTask(d, taskId)!, `Выполнено: ${task.title}`));
  playSound("complete"); haptic("success");
  if (!toasted) showToast(`+${task.points} очков · +${task.xp} XP`, "good");
}

/* Timer */
export function timerElapsed(t: TimerSession, now = Date.now()) {
  return t.running && t.startedAt ? t.elapsedSec + Math.max(0, Math.floor((now - t.startedAt) / 1000)) : t.elapsedSec;
}

export async function startTimer(taskId: string, minutes: number, alarm: boolean, scout = false) {
  const task = findTask(state, taskId);
  if (!task) return;
  if (state.activeTimer) await cancelScheduled(state.activeTimer.notificationId);
  const resume = !scout && (task.pausedRemSec || 0) > 0 && (task.pausedElapsedSec || 0) > 0;
  const total = scout ? 120 : resume ? (task.pausedRemSec || 0) + (task.pausedElapsedSec || 0) : minutes * 60;
  const elapsed = resume ? task.pausedElapsedSec || 0 : 0;
  const timer: TimerSession = { taskId, title: task.title, running: true, startedAt: Date.now(), totalSec: total, elapsedSec: elapsed, alarmEnabled: alarm, scout, notificationId: null };
  setState({ ...state, activeTimer: timer });
  haptic("medium");
  showToast(scout ? "Разведка: 2 минуты без обязательств" : resume ? "Сессия продолжена с паузы" : `Фокус ${minutes} мин. запущен`, "info");
  if (alarm) {
    const id = await scheduleTimerEnd(total - elapsed, task.title);
    if (state.activeTimer && state.activeTimer.taskId === taskId) setState({ ...state, activeTimer: { ...state.activeTimer, notificationId: id } });
  }
}

export function pauseTimer() {
  const t = state.activeTimer;
  if (!t || !t.running) return;
  const actual = timerElapsed(t);
  void cancelScheduled(t.notificationId);
  setState({
    ...state,
    tasks: state.tasks.map((task) => task.id === t.taskId && !t.scout ? { ...task, pausedRemSec: Math.max(0, t.totalSec - actual), pausedElapsedSec: actual } : task),
    activeTimer: { ...t, running: false, startedAt: null, elapsedSec: actual, notificationId: null },
  });
  haptic("light");
}

export async function resumeTimer() {
  const t = state.activeTimer;
  if (!t || t.running) return;
  setState({ ...state, activeTimer: { ...t, running: true, startedAt: Date.now() } });
  haptic("light");
  if (t.alarmEnabled) {
    const id = await scheduleTimerEnd(t.totalSec - t.elapsedSec, t.title);
    if (state.activeTimer) setState({ ...state, activeTimer: { ...state.activeTimer, notificationId: id } });
  }
}

export function finishTimer(forcedElapsed?: number) {
  const t = state.activeTimer;
  if (!t) return;
  const actual = Math.min(t.totalSec, forcedElapsed ?? timerElapsed(t));
  void cancelScheduled(t.notificationId);
  const task = findTask(state, t.taskId);
  if (!task) { setState({ ...state, activeTimer: null }); return; }
  const reachedEnd = actual >= t.totalSec;
  const toasted = commit(t.scout ? `Разведка: ${task.title}` : `Фокус: ${task.title}`, (d) => {
    d.activeTimer = null;
    const target = findTask(d, task.id)!;
    target.pausedRemSec = 0; target.pausedElapsedSec = 0;
    if (t.scout) {
      if (actual >= 60) unlock(d, "ach_scout");
      log(d, `Разведка: ${target.title}`);
      return;
    }
    const minutes = Math.floor(actual / 60);
    if (minutes < 1) { log(d, `Фокус короче минуты: ${target.title}`); return; }
    if (target.hourly) {
      const acc = (target.accumulatedMins || 0) + minutes;
      const blocks = Math.floor(acc / 60);
      target.accumulatedMins = acc % 60;
      if (blocks > 0) {
        d.points += target.points * blocks; addXp(d, target.xp * blocks);
        d.stats.totalEarnedPoints += target.points * blocks; d.stats.totalTasksCompleted += blocks; d.stats.timers60Completed += blocks;
        target.doneToday = true;
        log(d, `${blocks} ч. фокуса: ${target.title}`, target.points * blocks, target.xp * blocks);
      } else log(d, `${minutes} мин. фокуса: ${target.title}`);
    } else {
      awardTask(d, target, `${minutes} мин. и задача завершена: ${target.title}`);
    }
  });
  if (reachedEnd && t.alarmEnabled) playSound((state.alarmSettings.melodyId as SoundId) || "bowl", true);
  else if (actual >= 60) playSound("complete");
  haptic(actual >= 60 ? "success" : "light");
  if (!toasted) showToast(t.scout ? "Разведка завершена" : actual < 60 ? "Сессия сохранена без начисления" : `Учтено ${Math.floor(actual / 60)} мин.`, actual < 60 ? "info" : "good");
}

/* Shop / inventory / piggy */
export function buy(id: string) {
  const item = state.inventory.find((i) => i.id === id);
  if (!item) return;
  if (state.points < item.cost) { haptic("error"); showToast(`Не хватает ${item.cost - state.points} оч.`, "bad"); return; }
  const toasted = commit("Покупка", (d) => {
    const it = d.inventory.find((i) => i.id === id)!;
    d.points -= it.cost; it.count += 1; log(d, `Куплено: ${it.title}`, -it.cost);
  });
  playSound("buy"); haptic("success");
  if (!toasted) showToast(`Куплено: ${item.title}`, "good");
}

export function useItem(id: string) {
  const item = state.inventory.find((i) => i.id === id);
  if (!item || item.count < 1) return;
  if (item.isFreeze) { showToast("Заморозка сработает сама при провале дня", "info"); return; }
  const toasted = commit("Использование награды", (d) => {
    const it = d.inventory.find((i) => i.id === id)!;
    it.count -= 1; if (it.kind === "inv_hourly") d.stats.invHoursSpent += 1;
    unlock(d, "ach_rest");
    log(d, `Использовано: ${it.title}`);
  });
  haptic("medium");
  if (!toasted) showToast(`Наслаждайтесь: ${item.title}`, "good");
}

export function contribute(id: string, requested: number) {
  const goal = state.piggyBank.find((g) => g.id === id);
  if (!goal) return;
  const amount = Math.min(requested, goal.targetCost - goal.savedPoints, Math.max(0, state.points));
  if (amount <= 0) { haptic("error"); showToast("На счёте нет свободных очков", "bad"); return; }
  const toasted = commit("Вклад в копилку", (d) => {
    const g = d.piggyBank.find((x) => x.id === id)!;
    d.points -= amount; g.savedPoints += amount; g.lastDeposit = amount;
    if (g.savedPoints >= g.targetCost) {
      g.savedPoints = 0; d.stats.piggyGoalsCompleted += 1;
      const existing = d.inventory.find((i) => i.fromPiggyId === g.id);
      if (existing) existing.count += 1;
      else d.inventory.push({ id: uid(), fromPiggyId: g.id, hiddenInShop: true, kind: "inv_ticket", title: g.title, desc: "Награда из копилки", cost: g.targetCost, count: 1, unit: "билет", icon: g.icon, color: g.color });
      log(d, `Цель собрана: ${g.title}`, -amount);
      events.push({ sound: "achievement", toast: "gold", text: `Цель собрана! «${g.title}» в Инвентаре` });
    } else log(d, `В копилку «${g.title}»`, -amount);
  });
  if (!toasted) { playSound("buy"); showToast(`+${amount} в копилку`, "good"); }
  haptic("light");
}

/* Editing */
export function toggleSubtask(taskId: string, stepId: string) {
  commit("Шаг задачи", (d) => {
    const s = findTask(d, taskId)?.subtasks.find((x) => x.id === stepId);
    if (s) s.done = !s.done;
  });
  haptic("select");
}

export function saveTask(task: Task) {
  const tier = task.kind === "penalty" ? PENALTY_TIERS[task.tierId] : EARN_TIERS[task.tierId];
  const fixed: Task = { ...task, points: tier?.points ?? task.points, xp: tier?.xp ?? task.xp, hourly: task.kind === "earn" && Boolean(EARN_TIERS[task.tierId]?.hourly), boss: task.kind === "earn" && task.tierId === "tier_boss", mandatory: task.kind === "earn" && task.mandatory };
  const toasted = commit(task.id ? "Изменение задачи" : "Новая задача", (d) => {
    const i = d.tasks.findIndex((t) => t.id === task.id);
    if (i >= 0) d.tasks[i] = { ...d.tasks[i], ...fixed };
    else { d.tasks.push({ ...fixed, id: uid() }); d.stats.customItemsCreated += 1; }
  });
  haptic("success");
  if (!toasted) showToast(task.id ? "Задача обновлена" : "Новая задача добавлена", "good");
}

export function deleteTask(id: string) {
  if (state.activeTimer?.taskId === id) { void cancelScheduled(state.activeTimer.notificationId); }
  commit("Удаление задачи", (d) => { d.tasks = d.tasks.filter((t) => t.id !== id); if (d.activeTimer?.taskId === id) d.activeTimer = null; });
  haptic("warning"); showToast("Задача удалена · можно отменить в Журнале", "info");
}

export function reorderTasks(orderedIds: string[]) {
  const set = new Set(orderedIds);
  const queue = orderedIds.map((id) => findTask(state, id)!).filter(Boolean);
  const tasks = state.tasks.map((t) => (set.has(t.id) ? queue.shift()! : t));
  commit("Сортировка задач", (d) => { d.tasks = clone(tasks); });
}

export function saveReward(item: InventoryItem) {
  const toasted = commit(item.id ? "Изменение награды" : "Новая награда", (d) => {
    const i = d.inventory.findIndex((x) => x.id === item.id);
    const unit = item.kind === "inv_hourly" ? "ч." : item.unit || "билет";
    if (i >= 0) d.inventory[i] = { ...d.inventory[i], ...item, unit };
    else { d.inventory.push({ ...item, unit, id: uid(), count: 0 }); d.stats.customItemsCreated += 1; }
  });
  haptic("success");
  if (!toasted) showToast(item.id ? "Награда обновлена" : "Награда добавлена в Магазин", "good");
}
export function deleteReward(id: string) {
  commit("Удаление награды", (d) => { d.inventory = d.inventory.filter((x) => x.id !== id); });
  haptic("warning"); showToast("Награда удалена", "info");
}
export function saveGoal(goal: PiggyGoal) {
  const toasted = commit(goal.id ? "Изменение цели" : "Новая цель", (d) => {
    const i = d.piggyBank.findIndex((x) => x.id === goal.id);
    if (i >= 0) d.piggyBank[i] = { ...d.piggyBank[i], ...goal, savedPoints: Math.min(d.piggyBank[i].savedPoints, goal.targetCost - 1) };
    else { d.piggyBank.push({ ...goal, id: uid(), savedPoints: 0 }); d.stats.customItemsCreated += 1; }
  });
  haptic("success");
  if (!toasted) showToast(goal.id ? "Цель обновлена" : "Новая цель в копилке", "good");
}
export function deleteGoal(id: string) {
  const goal = state.piggyBank.find((g) => g.id === id);
  commit("Удаление цели", (d) => {
    const g = d.piggyBank.find((x) => x.id === id);
    if (g && g.savedPoints > 0) { d.points += g.savedPoints; log(d, `Возврат из копилки «${g.title}»`, g.savedPoints); }
    d.piggyBank = d.piggyBank.filter((x) => x.id !== id);
  });
  haptic("warning"); showToast(goal?.savedPoints ? `Цель удалена, ${goal.savedPoints} оч. вернулись на счёт` : "Цель удалена", "info");
}

/* Day */
export function finishDay() {
  let result = { text: "", tone: "good" as "good" | "bad" };
  commit("Завершение дня", (d) => {
    const missed = d.tasks.filter((t) => t.kind === "earn" && t.mandatory && !t.doneToday);
    const penalty = missed.length * 5;
    d.points -= penalty;
    const freeze = d.inventory.find((i) => i.isFreeze && i.count > 0);
    if (d.points < 0 && freeze) {
      freeze.count -= 1; d.points = Math.max(d.points, 0);
      result = { text: `Заморозка спасла день. Серия ${d.streak} сохранена, сердца целы.`, tone: "good" };
      log(d, "Заморозка дня использована");
    } else if (d.points < 0) {
      d.streak = 0;
      result = { text: `Пропущено обязательных: ${missed.length}. Штраф −${penalty}. Счёт в минусе — серия сброшена.`, tone: "bad" };
      loseHeart(d, "день завершён в минусе");
    } else {
      d.streak += 1; d.bestStreak = Math.max(d.bestStreak, d.streak);
      if (d.hearts === 1) d.stats.survivedAt1Heart = true;
      let extra = "";
      if (d.streak % 3 === 0 && d.hearts < d.maxHearts) {
        d.hearts += 1; extra = " Восстановлено сердце.";
        if (d.hearts === 2) d.stats.recoveredFrom1Heart = true;
      }
      result = { text: missed.length ? `Пропущено обязательных: ${missed.length}, штраф −${penalty}. Серия: ${d.streak}.${extra}` : `Минимум дня закрыт. Серия: ${d.streak} дн.${extra}`, tone: missed.length ? "bad" : "good" };
    }
    d.dayCount += 1;
    d.tasks.forEach((t) => { t.doneToday = false; t.bossDoneToday = false; t.accumulatedMins = 0; t.subtasks.forEach((s) => { s.done = false; }); });
    log(d, `Завершён день. Пропущено: ${missed.length}`, -penalty);
  });
  haptic(result.tone === "good" ? "success" : "warning");
  if (!state.gameOver) openSheet({ type: "dayResult", ...result });
}

/* Undo / redo */
export function undo() {
  const entry = state.undoStack.at(-1);
  if (!entry) return;
  setState({ ...state, ...clone(entry.state), undoStack: state.undoStack.slice(0, -1), redoStack: [...state.redoStack, snapshot(entry.label, state)].slice(-25) });
  haptic("light"); showToast(`Отменено: ${entry.label}`, "info");
}
export function redo() {
  const entry = state.redoStack.at(-1);
  if (!entry) return;
  setState({ ...state, ...clone(entry.state), redoStack: state.redoStack.slice(0, -1), undoStack: [...state.undoStack, snapshot(entry.label, state)].slice(-25) });
  haptic("light"); showToast(`Возвращено: ${entry.label}`, "info");
}

/* Settings */
export function setTheme(theme: string) { setState({ ...state, theme }); haptic("select"); }
export function setDifficulty(difficulty: AppState["difficulty"]) { setState({ ...state, difficulty }); haptic("select"); }
export function setAlarmSettings(patch: Partial<AppState["alarmSettings"]>) { setState({ ...state, alarmSettings: { ...state.alarmSettings, ...patch } }); }
export function markAchievementsViewed() { if (state.unviewedAchievements) setState({ ...state, unviewedAchievements: 0 }); }

export function importState(raw: unknown) {
  const { state: next } = migrateState(raw);
  setState(next);
  showToast("Резервная копия загружена", "good");
}

export function restartAfterGameOver() {
  const fresh = createDefaultState();
  const next: AppState = {
    ...state,
    points: 0, level: 1, xp: 0, hearts: state.maxHearts, streak: 0, dayCount: 1, gameOver: false, activeTimer: null,
    inventory: state.inventory.map((i) => ({ ...i, count: 0 })).filter((i) => !i.fromPiggyId),
    piggyBank: state.piggyBank.map((g) => ({ ...g, savedPoints: 0 })),
    tasks: state.tasks.map((t) => ({ ...t, doneToday: false, bossDoneToday: false, accumulatedMins: 0, pausedRemSec: 0, pausedElapsedSec: 0, subtasks: t.subtasks.map((s) => ({ ...s, done: false })) })),
    stats: { ...fresh.stats, gameOvers: (state.stats.gameOvers || 0) + 1 },
    undoStack: [], redoStack: [],
    history: [{ id: uid(), text: "Новый путь после Game Over", deltaPts: 0, deltaXp: 0, at: nowStr() }],
  };
  setState(next);
  haptic("medium");
  showToast("Новый путь начат. Монументы остались с вами.", "info");
}

export function newTaskDraft(categoryId?: string, kind: Task["kind"] = "earn"): Task {
  return { id: "", categoryId: categoryId || (kind === "penalty" ? "cat_penalty" : state.categories[0]?.id || "cat_work"), kind, tierId: kind === "penalty" ? "pen_2" : "tier_2", title: "", desc: "", points: 2, xp: 30, mandatory: false, doneToday: false, subtasks: [], icon: kind === "penalty" ? "alert" : "bolt", color: kind === "penalty" ? "red" : "emerald" };
}
export const newRewardDraft = (): InventoryItem => ({ id: "", kind: "inv_hourly", title: "", desc: "", cost: 3, count: 0, unit: "ч.", icon: "gift", color: "pink" });
export const newGoalDraft = (): PiggyGoal => ({ id: "", title: "", desc: "", targetCost: 25, savedPoints: 0, icon: "target", color: "amber" });

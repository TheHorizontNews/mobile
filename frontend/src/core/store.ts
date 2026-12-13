import { AppState as RNAppState } from "react-native";
import { useSyncExternalStore } from "react";

import { setThemeId } from "@/src/theme";
import { storage } from "@/src/utils/storage";

import { ACHIEVEMENTS, addDays, createDefaultState, currentTimezone, dateKey, EARN_TIERS, humanDate, QUALITY, requiredXp, tasksForDate } from "./data";
import { haptic, playSound, setFeedbackPrefs, type SoundId } from "./feedback";
import { cancelScheduled, scheduleTimerEnd } from "./notify";
import type { AppState, DayRecord, DaySummary, InventoryItem, PendingReview, PiggyGoal, Quality, SaveStatus, Snapshot, Task, TimerSession } from "./types";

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
  | { type: "review"; pending: PendingReview }
  | { type: "levelUp"; level: number; gift: string | null }
  | { type: "dayReport"; report: DaySummary & { date: string } }
  | null;
export type Toast = { id: string; text: string; tone: "good" | "bad" | "info" | "gold" };
interface UiState { loaded: boolean; saveStatus: SaveStatus; toast: Toast | null; sheet: SheetState; baseCamp: boolean; menuOpen: boolean; tutorial: "ask" | "run" | null }

let ui: UiState = { loaded: false, saveStatus: "loading", toast: null, sheet: null, baseCamp: false, menuOpen: false, tutorial: null };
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
export const setMenuOpen = (menuOpen: boolean) => setUi({ menuOpen });
export const startTutorial = () => setUi({ tutorial: "run", menuOpen: false, sheet: null });
export function endTutorial() { setUi({ tutorial: null }); if (!state.tutorialSeen) setState({ ...state, tutorialSeen: true }); }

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
    date: task.date,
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
    currentDate: typeof old.currentDate === "string" ? old.currentDate : dateKey(),
    days: old.days && typeof old.days === "object" ? old.days : {},
    tutorialSeen: Boolean(old.tutorialSeen),
    pendingDayReport: old.pendingDayReport || null,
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
  setUi({ loaded: true, saveStatus: "saved", baseCamp: wasAway, tutorial: loaded.tutorialSeen ? null : "ask" });
  listeners.forEach((l) => l());
  rolloverIfNeeded();
  if (!ui.tutorial) showPendingReport();
}

RNAppState.addEventListener("change", (s) => { if (s !== "active") void flushSave(); else rolloverIfNeeded(); });

/* ------------------------------------------------------------------ */
/* Game logic                                                          */
/* ------------------------------------------------------------------ */
let events: { sound?: SoundId; toast?: Toast["tone"]; text?: string }[] = [];

function snapshot(label: string, s: AppState): Snapshot {
  const { points, level, xp, hearts, streak, bestStreak, dayCount, tasks, inventory, piggyBank, stats, history, gameOver, days } = clone(s);
  return { label, state: { points, level, xp, hearts, streak, bestStreak, dayCount, tasks, inventory, piggyBank, stats, history, gameOver, days } };
}

let levelGifts: { level: number; gift: string | null }[] = [];

function addXp(s: AppState, amount: number) {
  s.xp += amount;
  while (s.xp >= requiredXp(s.level)) {
    s.xp -= requiredXp(s.level); s.level += 1;
    const pool = s.inventory.filter((i) => !i.hiddenInShop);
    const gift = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    if (gift) { gift.count += 1; log(s, `Подарок за ${s.level} уровень: ${gift.title}`); }
    levelGifts.push({ level: s.level, gift: gift ? gift.title : null });
    events.push({ sound: "achievement" });
  }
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
  const gifts = levelGifts; levelGifts = [];
  const last = list.filter((e) => e.text).at(-1);
  const sound = list.find((e) => e.sound === "achievement")?.sound || list.find((e) => e.sound)?.sound;
  if (sound) playSound(sound);
  if (last?.text) showToast(last.text, last.toast);
  const lastGift = gifts.at(-1);
  if (lastGift && !state.gameOver) { haptic("success"); openSheet({ type: "levelUp", level: lastGift.level, gift: lastGift.gift }); }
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
const dayOf = (s: AppState, key = s.currentDate): DayRecord => {
  if (!s.days[key]) s.days[key] = { date: key, completions: [], penalties: [] };
  return s.days[key];
};

export function completeTask(taskId: string) {
  const task = findTask(state, taskId);
  if (!task) return;
  if (task.kind === "penalty") {
    const toasted = commit(`Штраф: ${task.title}`, (d) => {
      const t = findTask(d, taskId)!;
      d.points -= t.points; addXp(d, -t.xp); d.stats.conscienceChecksDone += 1;
      log(d, `Штраф: ${t.title}`, -t.points, -t.xp);
      dayOf(d).penalties.push({ title: t.title, points: t.points, at: nowStr() });
      events.push({ sound: "penalty" });
    });
    haptic("warning");
    if (!toasted) showToast(d0(`Штраф учтён: −${task.points}`), "bad");
    return;
  }
  if (task.boss && task.bossDoneToday) { showToast("Босс уже повержен сегодня", "info"); return; }
  openSheet({ type: "review", pending: { taskId, title: task.title, points: task.points, xp: task.xp, blocks: 0, minutes: 0 } });
}
const d0 = (t: string) => (state.points < 0 ? `${t}. Минус на счёте в полночь стоит сердца` : t);

export function submitReview(p: PendingReview, quality: Quality, comment: string) {
  closeSheet();
  const factor = QUALITY.find((q) => q.id === quality)?.factor ?? 1;
  const pts = Math.ceil(p.points * factor);
  const xp = Math.ceil(p.xp * factor);
  const qLabel = QUALITY.find((q) => q.id === quality)?.label || "";
  const toasted = commit(`Задача: ${p.title}`, (d) => {
    const t = findTask(d, p.taskId);
    d.points += pts; addXp(d, xp);
    d.stats.totalEarnedPoints += pts;
    if (quality !== "none") {
      d.stats.totalTasksCompleted += Math.max(1, p.blocks);
      d.stats.timers60Completed += p.blocks;
      if (t) { t.doneToday = true; if (t.boss) { t.bossDoneToday = true; d.stats.bossTasksCompleted += 1; } }
    }
    dayOf(d).completions.push({ id: uid(), taskId: p.taskId, title: p.title, quality, comment: comment.trim(), points: pts, xp, minutes: p.minutes || undefined, at: nowStr() });
    log(d, `${qLabel}: ${p.title}${comment.trim() ? ` — «${comment.trim()}»` : ""}`, pts, xp);
  });
  if (quality === "none") { haptic("warning"); if (!toasted) showToast("Записано без начисления", "info"); return; }
  playSound("complete"); haptic("success");
  if (!toasted && !ui.sheet) showToast(`+${pts} очков · +${xp} XP`, "good");
}

/* Timer */
export function timerElapsed(t: TimerSession, now = Date.now()) {
  return t.running && t.startedAt ? t.elapsedSec + Math.max(0, Math.floor((now - t.startedAt) / 1000)) : t.elapsedSec;
}

async function scheduleFor(t: TimerSession) {
  if (!t.alarmEnabled) return;
  const ids = await scheduleTimerEnd(t.totalSec - t.elapsedSec, t.title, state.alarmSettings.alertType, state.alarmSettings.repeatAlarm);
  if (state.activeTimer && state.activeTimer.taskId === t.taskId && state.activeTimer.running) setState({ ...state, activeTimer: { ...state.activeTimer, notificationIds: ids } });
  else void cancelScheduled(ids);
}

export async function startTimer(taskId: string, minutes: number, alarm: boolean, scout = false) {
  const task = findTask(state, taskId);
  if (!task) return;
  if (state.activeTimer) await cancelScheduled(state.activeTimer.notificationIds);
  const resume = !scout && (task.pausedRemSec || 0) > 0 && (task.pausedElapsedSec || 0) > 0;
  const total = scout ? 120 : resume ? (task.pausedRemSec || 0) + (task.pausedElapsedSec || 0) : minutes * 60;
  const elapsed = resume ? task.pausedElapsedSec || 0 : 0;
  const timer: TimerSession = { taskId, title: task.title, running: true, startedAt: Date.now(), totalSec: total, elapsedSec: elapsed, alarmEnabled: alarm, scout, notificationIds: [] };
  setState({ ...state, activeTimer: timer });
  haptic("medium");
  showToast(scout ? "Разведка: 2 минуты без обязательств" : resume ? "Сессия продолжена с паузы" : `Фокус ${minutes} мин. запущен`, "info");
  await scheduleFor(timer);
}

export function pauseTimer() {
  const t = state.activeTimer;
  if (!t || !t.running) return;
  const actual = timerElapsed(t);
  void cancelScheduled(t.notificationIds);
  setState({
    ...state,
    tasks: state.tasks.map((task) => task.id === t.taskId && !t.scout ? { ...task, pausedRemSec: Math.max(0, t.totalSec - actual), pausedElapsedSec: actual } : task),
    activeTimer: { ...t, running: false, startedAt: null, elapsedSec: actual, notificationIds: [] },
  });
  haptic("light");
}

export async function resumeTimer() {
  const t = state.activeTimer;
  if (!t || t.running) return;
  const next = { ...t, running: true, startedAt: Date.now() };
  setState({ ...state, activeTimer: next });
  haptic("light");
  await scheduleFor(next);
}

export function cancelTimer() {
  const t = state.activeTimer;
  if (!t) return;
  void cancelScheduled(t.notificationIds);
  setState({
    ...state,
    activeTimer: null,
    tasks: state.tasks.map((task) => (task.id === t.taskId ? { ...task, pausedRemSec: 0, pausedElapsedSec: 0 } : task)),
    history: [{ id: uid(), text: `Таймер отменён: ${t.title}`, deltaPts: 0, deltaXp: 0, at: nowStr() }, ...state.history].slice(0, 150),
  });
  haptic("warning");
  showToast("Таймер отменён без начисления", "info");
}

export function finishTimer(forcedElapsed?: number) {
  const t = state.activeTimer;
  if (!t) return;
  const actual = Math.min(t.totalSec, forcedElapsed ?? timerElapsed(t));
  void cancelScheduled(t.notificationIds);
  const task = findTask(state, t.taskId);
  if (!task) { setState({ ...state, activeTimer: null }); return; }
  const reachedEnd = actual >= t.totalSec;
  const minutes = Math.floor(actual / 60);
  let review: PendingReview | null = null;
  let note = "";
  commit(t.scout ? `Разведка: ${task.title}` : `Фокус: ${task.title}`, (d) => {
    d.activeTimer = null;
    const target = findTask(d, task.id)!;
    target.pausedRemSec = 0; target.pausedElapsedSec = 0;
    if (t.scout) {
      if (actual >= 60) unlock(d, "ach_scout");
      log(d, `Разведка: ${target.title}`);
      note = "Разведка завершена";
      return;
    }
    if (minutes < 1) { log(d, `Фокус короче минуты: ${target.title}`); note = "Сессия короче минуты — без начисления"; return; }
    if (target.hourly) {
      const acc = (target.accumulatedMins || 0) + minutes;
      const blocks = Math.floor(acc / 60);
      target.accumulatedMins = acc % 60;
      if (blocks > 0) review = { taskId: target.id, title: target.title, points: target.points * blocks, xp: target.xp * blocks, blocks, minutes };
      else { log(d, `${minutes} мин. фокуса: ${target.title}`); note = `Учтено ${minutes} мин. До полного часа: ${60 - acc} мин.`; }
    } else {
      review = { taskId: target.id, title: target.title, points: target.points, xp: target.xp, blocks: 0, minutes };
    }
  }, { undo: false });
  if (reachedEnd && t.alarmEnabled) playSound((state.alarmSettings.melodyId as SoundId) || "bowl", true);
  haptic(minutes >= 1 ? "success" : "light");
  if (review) openSheet({ type: "review", pending: review });
  else if (note) showToast(note, "info");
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
  const tier = task.kind === "penalty" ? undefined : EARN_TIERS[task.tierId];
  const penaltyXp = Math.round(task.points * 13);
  const fixed: Task = { ...task, tierId: task.kind === "penalty" ? "pen_custom" : task.tierId, date: task.kind === "penalty" ? undefined : task.date, points: tier?.points ?? task.points, xp: tier?.xp ?? (task.kind === "penalty" ? penaltyXp : task.xp), hourly: task.kind === "earn" && Boolean(EARN_TIERS[task.tierId]?.hourly), boss: task.kind === "earn" && task.tierId === "tier_boss", mandatory: task.kind === "earn" && task.mandatory };
  const toasted = commit(task.id ? "Изменение задачи" : "Новая задача", (d) => {
    const i = d.tasks.findIndex((t) => t.id === task.id);
    if (i >= 0) d.tasks[i] = { ...d.tasks[i], ...fixed };
    else { d.tasks.push({ ...fixed, id: uid() }); d.stats.customItemsCreated += 1; }
  });
  haptic("success");
  if (!toasted) showToast(task.id ? "Задача обновлена" : "Новая задача добавлена", "good");
}

export function deleteTask(id: string) {
  if (state.activeTimer?.taskId === id) { void cancelScheduled(state.activeTimer.notificationIds); }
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

/* Day: closes automatically at local midnight */
function closeDay(d: AppState, key: string, firstDay: boolean): DaySummary {
  const list = tasksForDate(d.tasks, key).filter((t) => t.kind === "earn");
  const done = firstDay ? list.filter((t) => t.doneToday) : [];
  const missed = list.filter((t) => !done.includes(t)).map((t) => t.title);
  const mandatory = list.filter((t) => t.mandatory);
  const success = mandatory.length ? mandatory.every((t) => done.includes(t)) : done.length > 0;
  let heartLost = false;
  if (d.points < 0) { heartLost = true; loseHeart(d, `${humanDate(key)} закрыт в минусе`); }
  const freeze = d.inventory.find((i) => i.isFreeze && i.count > 0);
  if (!success && freeze && d.streak > 0) { freeze.count -= 1; log(d, `Заморозка сохранила серию (${humanDate(key)})`); }
  else if (!success) d.streak = 0;
  else {
    d.streak += 1; d.bestStreak = Math.max(d.bestStreak, d.streak);
    if (d.hearts === 1) d.stats.survivedAt1Heart = true;
    if (d.streak % 3 === 0 && d.hearts < d.maxHearts) { d.hearts += 1; if (d.hearts === 2) d.stats.recoveredFrom1Heart = true; log(d, "Серия 3 дня: сердце восстановлено"); }
  }
  const summary: DaySummary = { total: list.length, done: done.length, missed, success, balance: d.points, heartLost };
  dayOf(d, key).summary = summary;
  log(d, `День ${humanDate(key)}: ${done.length} из ${list.length}`);
  return summary;
}

export function rolloverIfNeeded() {
  if (!ui.loaded) return;
  const todayKey = dateKey();
  if (state.currentDate >= todayKey) return;
  const d = clone(state);
  let key = d.currentDate;
  let first: (DaySummary & { date: string }) | null = null;
  let guard = 0;
  while (key < todayKey && guard < 60 && !d.gameOver) {
    const sum = closeDay(d, key, guard === 0);
    if (guard === 0) first = { ...sum, date: key };
    key = addDays(key, 1); guard += 1; d.dayCount += 1;
  }
  d.currentDate = todayKey;
  d.timezone = currentTimezone();
  d.tasks = d.tasks.filter((t) => !t.date || t.date >= todayKey);
  d.tasks.forEach((t) => { t.doneToday = false; t.bossDoneToday = false; t.accumulatedMins = 0; t.subtasks.forEach((x) => { x.done = false; }); });
  d.undoStack = []; d.redoStack = [];
  d.pendingDayReport = first && (first.missed.length || first.heartLost) ? first : null;
  checkAchievements(d);
  setState(d);
  flushEvents();
  showPendingReport();
}

export function showPendingReport() {
  const r = state.pendingDayReport;
  if (!r || state.gameOver || ui.sheet) return;
  openSheet({ type: "dayReport", report: r });
  setState({ ...state, pendingDayReport: null });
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

export function newTaskDraft(categoryId?: string, kind: Task["kind"] = "earn", date?: string): Task {
  return { date: kind === "earn" && date && date !== state.currentDate ? date : undefined, id: "", categoryId: categoryId || (kind === "penalty" ? "cat_penalty" : state.categories[0]?.id || "cat_work"), kind, tierId: kind === "penalty" ? "pen_custom" : "tier_2", title: "", desc: "", points: 2, xp: kind === "penalty" ? 26 : 30, mandatory: false, doneToday: false, subtasks: [], icon: kind === "penalty" ? "alert" : "bolt", color: kind === "penalty" ? "red" : "emerald" };
}
export const newRewardDraft = (): InventoryItem => ({ id: "", kind: "inv_hourly", title: "", desc: "", cost: 3, count: 0, unit: "ч.", icon: "gift", color: "pink" });
export const newGoalDraft = (): PiggyGoal => ({ id: "", title: "", desc: "", targetCost: 25, savedPoints: 0, icon: "target", color: "amber" });

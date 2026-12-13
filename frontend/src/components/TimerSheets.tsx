import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ALERT_TYPES, humanDate, MELODIES, QUALITY } from "@/src/core/data";
import { getNotifyPermission, openAppSettings, requestNotifyPermission, type NotifyPermission } from "@/src/core/notify";
import { cancelTimer, closeSheet, finishTimer, getState, openSheet, pauseTimer, redo, resumeTimer, setAlarmSettings, startTimer, submitReview, timerElapsed, undo, useApp } from "@/src/core/store";
import type { AlertType, DaySummary, PendingReview, Quality, Task } from "@/src/core/types";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

import { Field, Stepper } from "./EditorParts";
import { Icon } from "./Icon";
import { fmt } from "./RpgHeader";
import { Sheet } from "./Sheet";
import { Button, Chip, Empty, ProgressBar, Toggle } from "./ui";

export function TimerPromptSheet({ task }: { task: Task }) {
  const st = useStyles();
  const { colors: c } = useTheme();
  const melody = useApp((s) => MELODIES.find((m) => m.id === s.alarmSettings.melodyId)?.name);
  const paused = (task.pausedRemSec || 0) > 0;
  const [timerOn, setTimerOn] = useState(paused);
  const [alarmOn, setAlarmOn] = useState(getState().alarmSettings.defaultAlarmOn);
  const leftToHour = 60 - (task.accumulatedMins || 0);
  const [minutes, setMinutes] = useState(task.hourly ? leftToHour : 30);
  const alertType = useApp((s) => s.alarmSettings.alertType);
  const [perm, setPerm] = useState<NotifyPermission>("undetermined");
  useEffect(() => { void getNotifyPermission().then(setPerm); }, []);

  const start = async () => {
    if (!timerOn) { closeSheet(); openSheetReview(task); return; }
    let allow = alarmOn;
    if (alarmOn && perm === "undetermined") { const p = await requestNotifyPermission(); setPerm(p); }
    else if (alarmOn && perm === "denied") { const p = await requestNotifyPermission(); setPerm(p); }
    allow = alarmOn;
    closeSheet();
    void startTimer(task.id, minutes, allow);
  };

  return (
    <Sheet visible eyebrow="ЧЕСТНЫЙ ФОРМАТ" title={task.title} onClose={closeSheet} testID="timer-prompt-sheet"
      footer={<Button testID="timer-prompt-start-button" icon={timerOn ? "timer" : "check"} label={timerOn ? (paused ? `Продолжить с ${fmt(task.pausedRemSec || 0)}` : `Запустить на ${minutes} мин.`) : "Отметить выполненной"} onPress={() => void start()} full />}
    >
      <Text style={st.lead}>Награда считается по фактическому времени. Таймер по умолчанию выключен.</Text>
      <View style={st.rewardRow}>
        <View style={st.rewardBox}><Text style={st.rewardValue}>+{task.points}</Text><Text style={st.rewardLabel}>очков</Text></View>
        <View style={st.rewardBox}><Text style={st.rewardValue}>+{task.xp}</Text><Text style={st.rewardLabel}>XP</Text></View>
        {task.hourly ? <View style={st.rewardBox}><Text style={st.rewardValue}>{task.accumulatedMins || 0}</Text><Text style={st.rewardLabel}>из 60 мин</Text></View> : null}
      </View>
      <Toggle testID="timer-prompt-timer-toggle" label="Завести таймер" hint={task.hourly ? "Очки за каждый полный час фокуса" : "Очки, если отработано от 1 минуты"} value={timerOn} onChange={setTimerOn} />
      {timerOn ? (
        <Animated.View entering={FadeInDown.duration(220)}>
          {paused ? (
            <View style={st.pausedNote}><Icon name="pause" size={18} color={c.brandPrimary} /><Text style={st.pausedText}>Сессия на паузе: осталось {fmt(task.pausedRemSec || 0)}, отработано {fmt(task.pausedElapsedSec || 0)}</Text></View>
          ) : (
            <View>
              <Stepper testID="timer-prompt-duration" label="Длительность" value={minutes} onChange={setMinutes} min={1} max={180} step={5} suffix="мин." />
              <View style={st.presets}>
                {(task.hourly && leftToHour < 60 ? [leftToHour, 15, 30, 45, 60] : [15, 30, 45, 60, 90]).filter((m, i, a) => a.indexOf(m) === i).map((m) => (
                  <Pressable key={m} testID={`timer-preset-${m}`} onPress={() => setMinutes(m)} style={[st.preset, m === minutes && { backgroundColor: c.brandPrimary, borderColor: c.brandPrimary }]}>
                    <Text style={[st.presetText, m === minutes && { color: c.onBrandPrimary }]}>{m}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
          {task.hourly && (task.accumulatedMins || 0) > 0 && !paused ? <Text style={[st.permHint, { marginTop: spacing.sm }]} testID="timer-prompt-hour-progress">Уже зафиксировано {task.accumulatedMins} мин. — до полного часа осталось {leftToHour} мин.</Text> : null}
          <View style={{ height: spacing.md }} />
          <Toggle testID="timer-prompt-alarm-toggle" label="Установить будильник" hint={`Мелодия «${melody}» и уведомление, даже если телефон заблокирован`} value={alarmOn} onChange={setAlarmOn} />
          {alarmOn ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.sm }}>
              {ALERT_TYPES.map((a) => <Chip key={a.id} testID={`timer-prompt-alert-${a.id}`} icon={a.icon} label={a.name} active={alertType === a.id} onPress={() => setAlarmSettings({ alertType: a.id as AlertType })} />)}
            </ScrollView>
          ) : null}
          {alarmOn && perm === "blocked" ? (
            <View style={st.permBox} testID="timer-prompt-permission-blocked">
              <Text style={st.permText}>Уведомления выключены в настройках телефона. Сигнал прозвучит только при открытом приложении.</Text>
              <Button testID="timer-prompt-open-settings" small variant="soft" icon="settings" label="Открыть настройки" onPress={openAppSettings} />
            </View>
          ) : alarmOn && perm !== "granted" && perm !== "unsupported" ? (
            <Text style={st.permHint}>При запуске спросим разрешение на уведомление — чтобы сообщить о конце фокуса.</Text>
          ) : null}
        </Animated.View>
      ) : null}
    </Sheet>
  );
}

export function TimerSheet() {
  const st = useStyles();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const { colors: c } = useTheme();
  const timer = useApp((s) => s.activeTimer);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, []);
  useEffect(() => { if (!timer) closeSheet(); }, [timer]);
  if (!timer) return null;
  const elapsed = timerElapsed(timer, now);
  const remaining = Math.max(0, timer.totalSec - elapsed);
  return (
    <Sheet visible eyebrow={timer.scout ? "РАЗВЕДКА" : timer.running ? "ФОКУС ИДЁТ" : "ПАУЗА"} title={timer.title} onClose={closeSheet} testID="timer-sheet"
      footer={confirmCancel ? (
        <>
          <Text style={st.permText}>Отменить сессию? Время не засчитается, очки не начислятся.</Text>
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <Button testID="timer-sheet-cancel-no" style={{ flex: 1 }} variant="ghost" label="Нет, вернуться" onPress={() => setConfirmCancel(false)} />
            <Button testID="timer-sheet-cancel-yes" style={{ flex: 1 }} variant="solidDanger" icon="stop" label="Да, отменить" onPress={() => { closeSheet(); cancelTimer(); }} />
          </View>
        </>
      ) : (
        <>
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <Button testID="timer-sheet-toggle" style={{ flex: 1 }} variant="ghost" icon={timer.running ? "pause" : "play"} label={timer.running ? "Пауза" : "Продолжить"} onPress={timer.running ? pauseTimer : () => void resumeTimer()} />
            <Button testID="timer-sheet-finish" style={{ flex: 1 }} variant="success" icon="check" label="Готово" onPress={() => { closeSheet(); finishTimer(); }} />
          </View>
          <Button testID="timer-sheet-cancel" variant="danger" icon="stop" label="Отменить задачу" onPress={() => setConfirmCancel(true)} full />
        </>
      )}
    >
      <View style={st.clockWrap}>
        <Text style={st.clock} testID="timer-sheet-remaining">{fmt(remaining)}</Text>
        <Text style={st.clockSub}>Прошло {fmt(elapsed)} · Засчитается {Math.floor(elapsed / 60)} мин.</Text>
      </View>
      <ProgressBar percent={(elapsed / timer.totalSec) * 100} height={12} color={c.brandPrimary} />
      <Text style={[st.lead, { marginTop: spacing.lg }]}>«Готово» засчитывает только реально отработанные минуты. Пауза сохраняет точный остаток.</Text>
    </Sheet>
  );
}

export function JournalSheet() {
  const st = useStyles();
  const history = useApp((s) => s.history);
  const undoLen = useApp((s) => s.undoStack.length);
  const redoLen = useApp((s) => s.redoStack.length);
  const undoLabel = useApp((s) => s.undoStack.at(-1)?.label);
  return (
    <Sheet visible eyebrow="ИСТОРИЯ" title="Журнал действий" onClose={closeSheet} testID="journal-sheet">
      <View style={{ flexDirection: "row", gap: spacing.sm, marginBottom: spacing.sm }}>
        <Button testID="journal-undo-button" style={{ flex: 1 }} variant="soft" icon="undo" label={`Отмена ${undoLen}`} disabled={!undoLen} onPress={undo} />
        <Button testID="journal-redo-button" style={{ flex: 1 }} variant="ghost" icon="redo" label={`Вернуть ${redoLen}`} disabled={!redoLen} onPress={redo} />
      </View>
      {undoLabel ? <Text style={st.permHint}>Последнее: {undoLabel}</Text> : null}
      <View style={{ height: spacing.md }} />
      {history.length ? history.map((h) => (
        <View key={h.id} style={st.hRow}>
          <View style={{ flex: 1 }}>
            <Text style={st.hText}>{h.text}</Text>
            <Text style={st.hAt}>{h.at}</Text>
          </View>
          {h.deltaPts ? <Text style={[st.hPts, h.deltaPts < 0 && st.hNeg]}>{h.deltaPts > 0 ? "+" : ""}{h.deltaPts}</Text> : null}
        </View>
      )) : <Empty icon="journal" title="История пока пуста" text="Здесь появится каждое начисление, покупка и штраф." />}
    </Sheet>
  );
}

function openSheetReview(task: Task) {
  openSheet({ type: "review", pending: { taskId: task.id, title: task.title, points: task.points, xp: task.xp, blocks: 0, minutes: 0 } });
}

export function ReviewSheet({ pending }: { pending: PendingReview }) {
  const st = useStyles();
  const { colors: c } = useTheme();
  const [q, setQ] = useState<Quality>("full");
  const [comment, setComment] = useState("");
  const factor = QUALITY.find((x) => x.id === q)!.factor;
  return (
    <Sheet visible dismissable={false} eyebrow="ОТЧЁТ О ВЫПОЛНЕНИИ" title={pending.title} onClose={closeSheet} testID="review-sheet"
      footer={<Button testID="review-submit-button" icon="check" label={factor ? `Зафиксировать +${Math.ceil(pending.points * factor)} очков` : "Зафиксировать без очков"} onPress={() => submitReview(pending, q, comment)} full />}
    >
      {pending.minutes ? <Text style={st.lead}>Отработано {pending.minutes} мин.{pending.blocks ? ` · полных часов: ${pending.blocks}` : ""}</Text> : null}
      <Text style={st.question}>Насколько качественно выполнена задача?</Text>
      <View style={{ gap: spacing.sm }}>
        {QUALITY.map((o) => {
          const active = q === o.id;
          const tint = o.id === "full" ? c.success : o.id === "partial" ? c.warning : c.error;
          return (
            <Pressable key={o.id} testID={`review-quality-${o.id}`} onPress={() => setQ(o.id)} style={[st.qOpt, active && { borderColor: tint, backgroundColor: tint + "1F" }]}>
              <View style={[st.qIcon, { backgroundColor: tint + "26" }]}><Icon name={o.icon} size={20} color={tint} /></View>
              <View style={{ flex: 1 }}>
                <Text style={st.qLabel}>{o.label}</Text>
                <Text style={st.permHint}>{o.desc}{o.factor ? ` · +${Math.ceil(pending.points * o.factor)} оч.` : ""}</Text>
              </View>
              {active ? <Icon name="check" size={20} color={tint} /> : null}
            </Pressable>
          );
        })}
      </View>
      <Field testID="review-comment-input" label="Комментарий: что и как сделано" value={comment} onChangeText={setComment} placeholder="Например: написал 2 главы, отвлекался на телефон" multiline />
    </Sheet>
  );
}

export function LevelUpSheet({ level, gift }: { level: number; gift: string | null }) {
  const st = useStyles();
  const { colors: c } = useTheme();
  return (
    <Sheet visible eyebrow="НОВЫЙ УРОВЕНЬ" title={`Уровень ${level}!`} onClose={closeSheet} testID="level-up-sheet"
      footer={<Button testID="level-up-continue" icon="check" label="Забрать" onPress={closeSheet} full />}
    >
      <View style={[st.resultIcon, { backgroundColor: c.warningSoft }]}><Icon name="party" size={44} color={c.warning} /></View>
      <Text style={st.resultText} testID="level-up-gift">{gift ? `Случайный подарок из магазина: «${gift}». Он уже в Инвентаре.` : "Добавьте награды в Магазин — за следующий уровень вы получите одну из них в подарок."}</Text>
    </Sheet>
  );
}

export function DayReportSheet({ report }: { report: DaySummary & { date: string } }) {
  const st = useStyles();
  const { colors: c } = useTheme();
  const good = report.missed.length === 0;
  return (
    <Sheet visible eyebrow="ИТОГИ ДНЯ · АВТОМАТИЧЕСКИ" title={`${humanDate(report.date)}: ${report.done} из ${report.total}`} onClose={closeSheet} testID="day-report-sheet"
      footer={<Button testID="day-report-continue" label="Понятно, продолжаем" icon="flag" onPress={closeSheet} full />}
    >
      <View style={[st.resultIcon, { backgroundColor: good ? c.successSoft : c.errorSoft }]}>
        <Icon name={good ? "trophy" : "campfire"} size={44} color={good ? c.success : c.error} />
      </View>
      <Text style={st.resultText} testID="day-report-text">{good ? "Все задачи дня выполнены." : `Не выполнено задач: ${report.missed.length}.`}{report.heartLost ? " Счёт был в минусе — потеряно сердце." : ""}</Text>
      {report.missed.map((m) => (
        <View key={m} style={st.missRow}><Icon name="close" size={16} color={c.error} /><Text style={st.hText}>{m}</Text></View>
      ))}
    </Sheet>
  );
}

const useStyles = makeStyles((c) => ({
  lead: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: c.onSurfaceTertiary, marginBottom: spacing.lg },
  rewardRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.lg },
  rewardBox: { flex: 1, padding: spacing.md, borderRadius: radius.md, backgroundColor: c.brandTertiary, alignItems: "center" },
  rewardValue: { fontFamily: fonts.display, fontSize: 20, color: c.brandPrimary },
  rewardLabel: { fontFamily: fonts.medium, fontSize: 12, color: c.onSurfaceTertiary },
  presets: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  preset: { flex: 1, height: 40, borderRadius: radius.pill, borderWidth: 1, borderColor: c.surfaceTertiary, alignItems: "center", justifyContent: "center" },
  presetText: { fontFamily: fonts.bold, fontSize: 14, color: c.onSurfaceSecondary },
  pausedNote: { flexDirection: "row", gap: spacing.sm, alignItems: "center", padding: spacing.md, borderRadius: radius.md, backgroundColor: c.brandTertiary },
  pausedText: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: c.onSurface },
  permBox: { padding: spacing.md, borderRadius: radius.md, backgroundColor: c.warningSoft, gap: spacing.sm, alignItems: "flex-start" },
  permText: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: c.onSurface },
  permHint: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: c.muted },
  clockWrap: { alignItems: "center", paddingVertical: spacing.xl },
  clock: { fontFamily: fonts.display, fontSize: 64, color: c.onSurface, letterSpacing: 2 },
  clockSub: { fontFamily: fonts.medium, fontSize: 14, color: c.muted, marginTop: spacing.sm },
  hRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.surfaceTertiary },
  hText: { fontFamily: fonts.medium, fontSize: 14, color: c.onSurface },
  hAt: { fontFamily: fonts.regular, fontSize: 12, color: c.muted, marginTop: 2 },
  hPts: { fontFamily: fonts.display, fontSize: 15, color: c.success },
  hNeg: { color: c.error },
  resultIcon: { width: 96, height: 96, borderRadius: 32, alignSelf: "center", alignItems: "center", justifyContent: "center", marginVertical: spacing.lg },
  question: { fontFamily: fonts.bold, fontSize: 16, color: c.onSurface, marginBottom: spacing.md },
  qOpt: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 60, padding: spacing.md, borderRadius: radius.md, borderWidth: 1.5, borderColor: c.surfaceTertiary, backgroundColor: c.surfaceSecondary },
  qIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  qLabel: { fontFamily: fonts.bold, fontSize: 15, color: c.onSurface },
  missRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: 6 },
  resultText: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: c.onSurface, textAlign: "center", marginBottom: spacing.lg },
}));

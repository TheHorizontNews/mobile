import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { MELODIES } from "@/src/core/data";
import { getNotifyPermission, openAppSettings, requestNotifyPermission, type NotifyPermission } from "@/src/core/notify";
import { closeSheet, completeTask, finishTimer, getState, pauseTimer, redo, resumeTimer, startTimer, timerElapsed, undo, useApp } from "@/src/core/store";
import type { Task } from "@/src/core/types";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

import { Stepper } from "./EditorParts";
import { Icon } from "./Icon";
import { fmt } from "./RpgHeader";
import { Sheet } from "./Sheet";
import { Button, Empty, ProgressBar, Toggle } from "./ui";

export function TimerPromptSheet({ task }: { task: Task }) {
  const st = useStyles();
  const { colors: c } = useTheme();
  const melody = useApp((s) => MELODIES.find((m) => m.id === s.alarmSettings.melodyId)?.name);
  const paused = (task.pausedRemSec || 0) > 0;
  const [timerOn, setTimerOn] = useState(paused);
  const [alarmOn, setAlarmOn] = useState(getState().alarmSettings.defaultAlarmOn);
  const [minutes, setMinutes] = useState(task.hourly ? 60 : 25);
  const [perm, setPerm] = useState<NotifyPermission>("undetermined");
  useEffect(() => { void getNotifyPermission().then(setPerm); }, []);

  const start = async () => {
    if (!timerOn) { closeSheet(); completeTask(task.id); return; }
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
                {[15, 25, 45, 60, 90].map((m) => (
                  <Pressable key={m} testID={`timer-preset-${m}`} onPress={() => setMinutes(m)} style={[st.preset, m === minutes && { backgroundColor: c.brandPrimary, borderColor: c.brandPrimary }]}>
                    <Text style={[st.presetText, m === minutes && { color: c.onBrandPrimary }]}>{m}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
          <View style={{ height: spacing.md }} />
          <Toggle testID="timer-prompt-alarm-toggle" label="Установить будильник" hint={`Мелодия «${melody}» и уведомление, даже если приложение свёрнуто`} value={alarmOn} onChange={setAlarmOn} />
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
      footer={
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <Button testID="timer-sheet-toggle" style={{ flex: 1 }} variant="ghost" icon={timer.running ? "pause" : "play"} label={timer.running ? "Пауза" : "Продолжить"} onPress={timer.running ? pauseTimer : () => void resumeTimer()} />
          <Button testID="timer-sheet-finish" style={{ flex: 1 }} variant="success" icon="check" label="Готово" onPress={() => { closeSheet(); finishTimer(); }} />
        </View>
      }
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
        <Button testID="journal-undo-button" style={{ flex: 1 }} variant="soft" icon="undo" label={`Отменить (${undoLen})`} disabled={!undoLen} onPress={undo} />
        <Button testID="journal-redo-button" style={{ flex: 1 }} variant="ghost" icon="redo" label={`Вернуть (${redoLen})`} disabled={!redoLen} onPress={redo} />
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

export function DayResultSheet({ text, tone }: { text: string; tone: "good" | "bad" }) {
  const st = useStyles();
  const { colors: c } = useTheme();
  const day = useApp((s) => s.dayCount);
  return (
    <Sheet visible eyebrow="ИТОГИ ДНЯ" title={tone === "good" ? "День засчитан" : "День с потерями"} onClose={closeSheet} testID="day-result-sheet"
      footer={<Button testID="day-result-continue" label={`Начать день ${day}`} icon="flag" onPress={closeSheet} full />}
    >
      <View style={[st.resultIcon, { backgroundColor: tone === "good" ? c.successSoft : c.errorSoft }]}>
        <Icon name={tone === "good" ? "trophy" : "campfire"} size={44} color={tone === "good" ? c.success : c.error} />
      </View>
      <Text style={st.resultText} testID="day-result-text">{text}</Text>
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
  resultText: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: c.onSurface, textAlign: "center", marginBottom: spacing.lg },
}));

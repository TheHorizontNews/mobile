import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";
import { useReorderableDrag } from "react-native-reorderable-list";

import { EARN_TIERS, PENALTY_TIERS } from "@/src/core/data";
import { haptic } from "@/src/core/feedback";
import { completeTask, getState, openSheet, resumeTimer, showToast, startTimer, toggleSubtask } from "@/src/core/store";
import type { Task } from "@/src/core/types";
import { accent, fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

import { Icon } from "./Icon";
import { IconSlot, PressableScale, ProgressBar } from "./ui";

export function onTaskAction(task: Task) {
  if (task.kind === "penalty") { completeTask(task.id); return; }
  const active = getState().activeTimer;
  if (active) {
    if (active.taskId === task.id) { if (!active.running) void resumeTimer(); openSheet({ type: "timer" }); return; }
    showToast("Сначала завершите текущий таймер", "info"); openSheet({ type: "timer" }); return;
  }
  openSheet({ type: "timerPrompt", task });
}

export function DraggableTaskCard({ task }: { task: Task }) {
  const drag = useReorderableDrag();
  return <TaskCard task={task} onDrag={drag} />;
}

export function TaskCard({ task, onDrag }: { task: Task; onDrag?: () => void }) {
  const st = useStyles();
  const { colors: c } = useTheme();
  const [open, setOpen] = useState(false);
  const penalty = task.kind === "penalty";
  const done = task.subtasks.filter((s) => s.done).length;
  const tier = penalty ? PENALTY_TIERS[task.tierId] : EARN_TIERS[task.tierId];
  const paused = (task.pausedRemSec || 0) > 0;
  const tint = penalty ? c.error : accent(task.color);

  return (
    <View style={st.cell}>
      <PressableScale
        testID={`task-card-${task.id}`}
        scaleTo={0.985}
        container
        delayLongPress={280}
        onLongPress={onDrag ? () => { haptic("medium"); onDrag(); } : undefined}
        onPress={() => task.subtasks.length && setOpen((v) => !v)}
        style={[st.card, penalty && st.penaltyCard, task.doneToday && st.doneCard]}
      >
        <View style={[st.stripe, { backgroundColor: tint }]} />
        <View style={st.row}>
          <View>
            <IconSlot icon={task.icon} color={penalty ? "red" : task.color} />
            {task.doneToday ? <View style={st.doneBadge}><Icon name="check" size={12} color={c.onSuccess} /></View> : null}
          </View>
          <View style={st.body}>
            <View style={st.titleRow}>
              <Text style={st.title}>{task.title}</Text>
              <Pressable testID={`task-edit-${task.id}`} hitSlop={8} accessibilityLabel="Редактировать" onPress={() => openSheet({ type: "taskEditor", task })} style={st.editBtn}>
                <Icon name="edit" size={18} color={c.onSurfaceTertiary} />
              </Pressable>
            </View>
            <View style={st.tags}>
              {task.mandatory ? <Text style={[st.tag, st.tagMin]}>МИНИМУМ</Text> : null}
              {task.boss ? <Text style={[st.tag, st.tagBoss]}>БОСС</Text> : null}
              {penalty ? <Text style={[st.tag, st.tagPenalty]}>ШТРАФ</Text> : null}
              {task.doneToday && !penalty ? <Text style={[st.tag, st.tagDone]}>ГОТОВО</Text> : null}
              {paused ? <Text style={[st.tag, st.tagPaused]}>НА ПАУЗЕ</Text> : null}
              {tier && !task.boss ? <Text style={st.tierText} numberOfLines={1}>{tier.name}</Text> : null}
            </View>
          </View>
        </View>
        {task.desc ? <Text style={st.desc}>{task.desc}</Text> : null}
        {task.hourly ? (
          <View style={st.hourly}>
            <View style={{ flex: 1 }}><ProgressBar percent={((task.accumulatedMins || 0) / 60) * 100} color={tint} height={6} /></View>
            <Text style={st.xp}>{task.accumulatedMins || 0}/60 мин</Text>
          </View>
        ) : null}
        <View style={st.bottom}>
          <View style={st.meta}>
            <Text style={[st.pts, { color: penalty ? c.error : c.success }]}>{penalty ? "−" : "+"}{task.points} оч.</Text>
            <Text style={st.xp}>{penalty ? "−" : "+"}{task.xp} XP</Text>
          </View>
          {!penalty ? (
            <PressableScale testID={`task-scout-${task.id}`} accessibilityLabel="Разведка 2 минуты" onPress={() => { if (getState().activeTimer) { showToast("Сначала завершите текущий таймер", "info"); return; } void startTimer(task.id, 2, false, true); }} style={st.scoutBtn}>
              <Icon name="compass" size={16} color={c.onSurfaceSecondary} />
              <Text style={st.scoutText}>2 мин</Text>
            </PressableScale>
          ) : null}
          <PressableScale testID={`task-action-${task.id}`} onPress={() => { haptic("light"); onTaskAction(task); }} style={[st.actionBtn, { backgroundColor: penalty ? c.error : c.brandPrimary }]}>
            <Icon name={penalty ? "alert" : task.doneToday && !paused ? "redo" : "play"} size={18} color={penalty ? c.onError : c.onBrandPrimary} />
            <Text style={[st.actionText, { color: penalty ? c.onError : c.onBrandPrimary }]}>{penalty ? `Учесть −${task.points}` : paused ? "Дальше" : task.doneToday ? "Ещё" : "Старт"}</Text>
          </PressableScale>
        </View>
        {task.subtasks.length > 0 ? (
          <Animated.View layout={LinearTransition} style={st.steps}>
            <Pressable testID={`task-steps-toggle-${task.id}`} onPress={() => { haptic("select"); setOpen((v) => !v); }} style={st.stepsHead}>
              <Icon name="step" size={16} color={c.brandPrimary} />
              <Text style={st.stepsText}>{done}/{task.subtasks.length} шагов</Text>
              <View style={{ flex: 1 }} />
              <Icon name={open ? "chevronUp" : "chevronDown"} size={18} color={c.muted} />
            </Pressable>
            {open ? task.subtasks.map((s) => (
              <Animated.View key={s.id} entering={FadeIn} exiting={FadeOut}>
                <Pressable testID={`subtask-${s.id}`} onPress={() => toggleSubtask(task.id, s.id)} style={st.step}>
                  <Icon name={s.done ? "step" : "stepEmpty"} size={20} color={s.done ? c.success : c.muted} />
                  <Text style={[st.stepLabel, s.done && st.stepDone]}>{s.text}</Text>
                </Pressable>
              </Animated.View>
            )) : null}
          </Animated.View>
        ) : null}
      </PressableScale>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  cell: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  card: { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, borderWidth: 1, borderColor: c.surfaceTertiary, padding: spacing.lg, paddingLeft: spacing.lg + 4, overflow: "hidden" },
  penaltyCard: { borderColor: c.error + "55", backgroundColor: c.errorSoft },
  doneCard: { borderColor: c.success + "66" },
  stripe: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4 },
  row: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start" },
  doneBadge: { position: "absolute", right: -4, bottom: -4, width: 20, height: 20, borderRadius: 10, backgroundColor: c.success, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: c.surfaceSecondary },
  body: { flex: 1, minWidth: 0 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 4 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 17, lineHeight: 23, color: c.onSurface },
  editBtn: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: -8, marginRight: -8 },
  tags: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 6 },
  tag: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, overflow: "hidden" },
  tagMin: { color: c.onBrandPrimary, backgroundColor: c.brandPrimary },
  tagBoss: { color: c.onWarning, backgroundColor: c.warning },
  tagPenalty: { color: c.onError, backgroundColor: c.error },
  tagDone: { color: c.onSuccess, backgroundColor: c.success },
  tagPaused: { color: c.onSurface, backgroundColor: c.surfaceTertiary },
  tierText: { fontFamily: fonts.medium, fontSize: 12, color: c.muted, flexShrink: 1 },
  desc: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: c.onSurfaceSecondary, marginTop: spacing.md },
  hourly: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.md },
  bottom: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: c.surfaceTertiary },
  meta: { flex: 1, flexDirection: "row", gap: spacing.md, alignItems: "center" },
  pts: { fontFamily: fonts.display, fontSize: 15 },
  xp: { fontFamily: fonts.semibold, fontSize: 13, color: c.onSurfaceTertiary },
  actionBtn: { height: 44, paddingHorizontal: spacing.lg, borderRadius: radius.pill, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  actionText: { fontFamily: fonts.bold, fontSize: 15 },
  scoutBtn: { height: 44, paddingHorizontal: spacing.md, borderRadius: radius.pill, borderWidth: 1, borderColor: c.surfaceTertiary, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 },
  scoutText: { fontFamily: fonts.semibold, fontSize: 14, color: c.onSurfaceSecondary },
  steps: { marginTop: spacing.md, borderTopWidth: 1, borderTopColor: c.surfaceTertiary, paddingTop: spacing.sm },
  stepsHead: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 32 },
  stepsText: { fontFamily: fonts.semibold, fontSize: 13, color: c.onSurfaceSecondary },
  step: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 40 },
  stepLabel: { flex: 1, fontFamily: fonts.medium, fontSize: 14, color: c.onSurface },
  stepDone: { color: c.muted, textDecorationLine: "line-through" },
}));

import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { AppState as RNAppState, Modal, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { playSound } from "@/src/core/feedback";
import { finishTimer, getState, restartAfterGameOver, rolloverIfNeeded, timerElapsed, useApp, useUi } from "@/src/core/store";
import { fonts, radius, spacing, useTheme } from "@/src/theme";

import { GoalEditorSheet, RewardEditorSheet, TaskEditorSheet } from "./EditorSheets";
import { Icon } from "./Icon";
import { DayReportSheet, JournalSheet, LevelUpSheet, ReviewSheet, TimerPromptSheet, TimerSheet } from "./TimerSheets";
import { Button } from "./ui";

export function SheetHost() {
  const sheet = useUi((u) => u.sheet);
  if (!sheet) return null;
  switch (sheet.type) {
    case "timerPrompt": return <TimerPromptSheet task={sheet.task} />;
    case "timer": return <TimerSheet />;
    case "taskEditor": return <TaskEditorSheet task={sheet.task} />;
    case "rewardEditor": return <RewardEditorSheet item={sheet.item} />;
    case "goalEditor": return <GoalEditorSheet goal={sheet.goal} />;
    case "journal": return <JournalSheet />;
    case "review": return <ReviewSheet key={sheet.pending.taskId + sheet.pending.minutes} pending={sheet.pending} />;
    case "levelUp": return <LevelUpSheet level={sheet.level} gift={sheet.gift} />;
    case "dayReport": return <DayReportSheet report={sheet.report} />;
  }
}

export function ToastHost() {
  const toast = useUi((u) => u.toast);
  const insets = useSafeAreaInsets();
  const { colors: c } = useTheme();
  if (!toast) return null;
  const tone = { good: [c.success, c.onSuccess, "check"], bad: [c.error, c.onError, "alert"], info: [c.surfaceInverse, c.onSurfaceInverse, "bolt"], gold: [c.warning, c.onWarning, "trophy"] }[toast.tone] as [string, string, string];
  return (
    <View pointerEvents="none" style={[styles.toastWrap, { top: insets.top + spacing.sm }]}>
      <Animated.View key={toast.id} entering={FadeInUp.springify().damping(16)} exiting={FadeOutUp} style={[styles.toast, { backgroundColor: tone[0] }]} testID="toast">
        <Icon name={tone[2]} size={18} color={tone[1]} />
        <Text style={[styles.toastText, { color: tone[1] }]} numberOfLines={2} testID="toast-text">{toast.text}</Text>
      </Animated.View>
    </View>
  );
}

/** Closes the day automatically at local midnight while the app is open. */
export function DayWatcher() {
  const loaded = useUi((u) => u.loaded);
  useEffect(() => {
    if (!loaded) return;
    const id = setInterval(rolloverIfNeeded, 30000);
    return () => clearInterval(id);
  }, [loaded]);
  return null;
}

/** Auto-finishes the focus timer when time is up, also after the app returns from background. */
export function TimerWatcher() {
  const running = useApp((s) => Boolean(s.activeTimer?.running));
  const loaded = useUi((u) => u.loaded);
  useEffect(() => {
    if (!loaded) return;
    const check = () => {
      const t = getState().activeTimer;
      if (t?.running && timerElapsed(t) >= t.totalSec) finishTimer(t.totalSec);
    };
    check();
    if (!running) return;
    const id = setInterval(check, 1000);
    const sub = RNAppState.addEventListener("change", (s) => { if (s === "active") check(); });
    return () => { clearInterval(id); sub.remove(); };
  }, [running, loaded]);
  return null;
}

export function GameOver() {
  const over = useApp((s) => s.gameOver);
  const level = useApp((s) => s.level);
  const days = useApp((s) => s.dayCount);
  const tasks = useApp((s) => s.stats.totalTasksCompleted);
  const insets = useSafeAreaInsets();
  const { colors: c } = useTheme();
  useEffect(() => { if (over) playSound("penalty"); }, [over]);
  return (
    <Modal visible={over} animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => undefined}>
      <LinearGradient colors={[c.surface, c.errorSoft, c.surface]} style={[styles.go, { paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.xl, backgroundColor: c.surface }]}>
        <View testID="game-over-screen" style={{ flex: 1, justifyContent: "center", alignItems: "center", gap: spacing.lg }}>
          <Animated.View entering={ZoomIn.springify()} style={[styles.skull, { backgroundColor: c.errorSoft, borderColor: c.error }]}>
            <Icon name="skull" size={64} color={c.error} />
          </Animated.View>
          <Text style={[styles.goTitle, { color: c.error }]}>GAME OVER</Text>
          <Text style={[styles.goText, { color: c.onSurfaceTertiary }]}>Хардкор: все сердца потеряны. Очки, уровень и инвентарь сгорают. Монументы и ваши задачи остаются — путь можно начать заново.</Text>
          <View style={styles.goStats}>
            {[[level, "уровень"], [days, "дней пути"], [tasks, "задач"]].map(([v, l]) => (
              <View key={String(l)} style={[styles.goStat, { backgroundColor: c.surfaceSecondary, borderColor: c.surfaceTertiary }]}>
                <Text style={[styles.goStatV, { color: c.onSurface }]}>{v}</Text>
                <Text style={[styles.goStatL, { color: c.muted }]}>{l}</Text>
              </View>
            ))}
          </View>
        </View>
        <View style={{ gap: spacing.sm }}>
          <Button testID="game-over-restart-button" variant="solidDanger" icon="flag" label="Начать путь заново" onPress={restartAfterGameOver} full />
        </View>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  toastWrap: { position: "absolute", left: spacing.lg, right: spacing.lg, alignItems: "center" },
  toast: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.pill, maxWidth: 520 },
  toastText: { fontFamily: fonts.bold, fontSize: 14, flexShrink: 1 },
  go: { flex: 1, paddingHorizontal: spacing.xl },
  skull: { width: 128, height: 128, borderRadius: 44, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  goTitle: { fontFamily: fonts.display, fontSize: 36, letterSpacing: 2 },
  goText: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22, textAlign: "center" },
  goStats: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  goStat: { flex: 1, alignItems: "center", padding: spacing.md, borderRadius: radius.md, borderWidth: 1 },
  goStatV: { fontFamily: fonts.display, fontSize: 22 },
  goStatL: { fontFamily: fonts.medium, fontSize: 12 },
});

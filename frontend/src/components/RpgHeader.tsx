import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSequence, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { requiredXp } from "@/src/core/data";
import { finishTimer, openSheet, pauseTimer, resumeTimer, setMenuOpen, timerElapsed, useApp } from "@/src/core/store";
import { useTutorialTarget } from "@/src/core/tutorial";

import { BrandLogo } from "./BrandLogo";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

import { Icon } from "./Icon";
import { ProgressBar, PressableScale } from "./ui";

export const fmt = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.max(0, sec) % 60).padStart(2, "0")}`;

function Points({ value }: { value: number }) {
  const st = useStyles();
  const s = useSharedValue(1);
  useEffect(() => { s.value = withSequence(withSpring(1.18, { damping: 8 }), withSpring(1)); }, [value, s]);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <Animated.Text testID="header-points-value" style={[st.balanceValue, value < 0 && st.negative, a]}>{value}</Animated.Text>;
}

export function RpgHeader() {
  const st = useStyles();
  const { colors: c } = useTheme();
  const insets = useSafeAreaInsets();
  const level = useApp((s) => s.level);
  const xp = useApp((s) => s.xp);
  const hearts = useApp((s) => s.hearts);
  const maxHearts = useApp((s) => s.maxHearts);
  const points = useApp((s) => s.points);
  const day = useApp((s) => s.dayCount);
  const streak = useApp((s) => s.streak);
  const need = requiredXp(level);
  const menuRef = useTutorialTarget("menu");
  const heartsRef = useTutorialTarget("hearts");
  const balanceRef = useTutorialTarget("balance");
  const xpRef = useTutorialTarget("xp");
  return (
    <View style={[st.wrap, { paddingTop: insets.top + spacing.sm }]} testID="rpg-header">
      <View style={st.row}>
        <View ref={menuRef} collapsable={false}>
          <Pressable testID="burger-menu-button" accessibilityLabel="Открыть меню" onPress={() => setMenuOpen(true)} style={st.burger}>
            <Icon name="menu" size={24} color={c.onSurface} />
          </Pressable>
        </View>
        <BrandLogo size={38} />
        <View style={{ flex: 1 }}>
          <Text style={st.brand} numberOfLines={1}>Corewager</Text>
          <View style={st.subRow}>
            <Text style={st.sub} testID="header-day">День {day}</Text>
            {streak > 0 ? <View style={st.streak}><Icon name="fire" size={12} color={c.warning} /><Text style={[st.sub, { color: c.warning }]}>{streak}</Text></View> : null}
          </View>
        </View>
        <View ref={heartsRef} collapsable={false} style={st.hearts} testID="header-hearts" accessibilityLabel={`${hearts} из ${maxHearts} сердец`}>
          {Array.from({ length: maxHearts }, (_, i) => (
            <Icon key={i} name={i < hearts ? "heart" : "heartEmpty"} size={19} color={i < hearts ? c.heart : c.muted} />
          ))}
        </View>
        <View ref={balanceRef} collapsable={false}>
          <PressableScale testID="header-balance-button" accessibilityLabel="Открыть журнал" onPress={() => openSheet({ type: "journal" })} style={st.balance}>
            <Text style={st.balanceLabel}>СЧЁТ</Text>
            <Points value={points} />
          </PressableScale>
        </View>
      </View>
      <View ref={xpRef} collapsable={false} style={st.xpRow}>
        <View style={st.level} testID="header-level"><Text style={st.levelText}>УР {level}</Text></View>
        <View style={{ flex: 1 }}><ProgressBar percent={(xp / need) * 100} color={c.brandPrimary} height={8} /></View>
        <Text style={st.xpText} testID="header-xp">{xp}/{need} XP</Text>
      </View>
      <TimerBanner />
    </View>
  );
}

function TimerBanner() {
  const st = useStyles();
  const { colors: c } = useTheme();
  const timer = useApp((s) => s.activeTimer);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!timer?.running) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [timer?.running]);
  if (!timer) return null;
  const elapsed = timerElapsed(timer, now);
  const remaining = Math.max(0, timer.totalSec - elapsed);
  return (
    <Animated.View entering={FadeInDown.springify()} style={st.timer} testID="timer-banner">
      <Pressable style={st.timerMain} onPress={() => openSheet({ type: "timer" })} testID="timer-banner-open">
        <View style={[st.timerIcon, { backgroundColor: timer.running ? c.brandPrimary : c.surfaceTertiary }]}>
          <Icon name={timer.scout ? "compass" : timer.running ? "timer" : "pause"} size={20} color={timer.running ? c.onBrandPrimary : c.onSurface} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={st.timerState}>{timer.scout ? "РАЗВЕДКА" : timer.running ? "ФОКУС ИДЁТ" : "ПАУЗА"}</Text>
          <Text style={st.timerTitle} numberOfLines={1}>{timer.title}</Text>
        </View>
        <Text style={st.timerClock} testID="timer-banner-remaining">{fmt(remaining)}</Text>
      </Pressable>
      <Pressable testID="timer-banner-toggle" accessibilityLabel={timer.running ? "Пауза" : "Продолжить"} onPress={timer.running ? pauseTimer : () => void resumeTimer()} style={st.timerBtn}>
        <Icon name={timer.running ? "pause" : "play"} size={20} color={c.onSurface} />
      </Pressable>
      <Pressable testID="timer-banner-finish" accessibilityLabel="Готово" onPress={() => finishTimer()} style={[st.timerBtn, { backgroundColor: c.success }]}>
        <Icon name="check" size={20} color={c.onSuccess} />
      </Pressable>
    </Animated.View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { backgroundColor: c.surface, paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: c.surfaceSecondary },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  burger: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.surfaceTertiary },
  mark: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  brand: { fontFamily: fonts.display, fontSize: 15, color: c.onSurface },
  subRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  sub: { fontFamily: fonts.semibold, fontSize: 12, color: c.muted },
  streak: { flexDirection: "row", alignItems: "center", gap: 2 },
  hearts: { flexDirection: "row", gap: 1 },
  balance: { minWidth: 64, height: 46, paddingHorizontal: spacing.md, borderRadius: radius.md, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.brandPrimary + "66", alignItems: "center", justifyContent: "center" },
  balanceLabel: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.5, color: c.muted },
  balanceValue: { fontFamily: fonts.display, fontSize: 18, color: c.brandPrimary },
  negative: { color: c.error },
  xpRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.md },
  level: { paddingHorizontal: 10, height: 24, borderRadius: radius.pill, backgroundColor: c.brandTertiary, justifyContent: "center" },
  levelText: { fontFamily: fonts.display, fontSize: 11, color: c.brandPrimary },
  xpText: { fontFamily: fonts.semibold, fontSize: 11, color: c.muted, minWidth: 64, textAlign: "right" },
  timer: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.md, padding: spacing.sm, borderRadius: radius.lg, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.brandPrimary },
  timerMain: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  timerIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  timerState: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.5, color: c.brandPrimary },
  timerTitle: { fontFamily: fonts.semibold, fontSize: 13, color: c.onSurface },
  timerClock: { fontFamily: fonts.display, fontSize: 18, color: c.onSurface },
  timerBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: c.surfaceTertiary, alignItems: "center", justifyContent: "center" },
}));

import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/src/components/Icon";
import { RpgHeader } from "@/src/components/RpgHeader";
import { Button, IconSlot, ProgressBar, SectionTitle, Segmented } from "@/src/components/ui";
import { contribute, markAchievementsViewed, newGoalDraft, openSheet, useApp } from "@/src/core/store";
import { usesNativeTabs } from "@/src/navigation";
import { accent, fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export default function GoalsScreen() {
  const st = useStyles();
  const insets = useSafeAreaInsets();
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;
  const { seg } = useLocalSearchParams<{ seg?: string }>();
  const [tab, setTab] = useState<"piggy" | "ach">("piggy");
  useEffect(() => { if (seg) setTab(seg as "piggy" | "ach"); }, [seg]);
  const unviewed = useApp((s) => s.unviewedAchievements);
  useFocusEffect(useCallback(() => { if (tab === "ach") markAchievementsViewed(); }, [tab]));
  return (
    <View style={st.screen} testID="goals-screen">
      <RpgHeader />
      <View style={st.segWrap}>
        <Segmented testID="goals-segment" value={tab} onChange={(v) => { setTab(v); if (v === "ach") markAchievementsViewed(); }} options={[{ id: "piggy", label: "Копилка" }, { id: "ach", label: "Монументы", badge: unviewed }]} />
      </View>
      <ScrollView contentContainerStyle={[st.content, { paddingBottom: bottomChrome + spacing.xl }]} showsVerticalScrollIndicator={false}>
        {tab === "piggy" ? <Piggy /> : <Monuments />}
      </ScrollView>
    </View>
  );
}

function Piggy() {
  const st = useStyles();
  const { colors: c } = useTheme();
  const goals = useApp((s) => s.piggyBank);
  return (
    <View>
      <SectionTitle eyebrow="ДОЛГАЯ ИГРА" title="Умная копилка" text="При 100% награда автоматически попадёт в Инвентарь." />
      {goals.map((g, i) => {
        const pct = Math.round((g.savedPoints / g.targetCost) * 100);
        const rest = g.targetCost - g.savedPoints;
        return (
          <Animated.View key={g.id} entering={FadeInDown.delay(i * 50).springify()} style={st.goal} testID={`goal-card-${g.id}`}>
            <View style={st.goalHead}>
              <IconSlot icon={g.icon} color={g.color} />
              <View style={{ flex: 1 }}>
                <Text style={st.goalTitle}>{g.title}</Text>
                {g.desc ? <Text style={st.goalDesc} numberOfLines={2}>{g.desc}</Text> : null}
              </View>
              <Pressable testID={`goal-edit-${g.id}`} hitSlop={10} accessibilityLabel="Редактировать" onPress={() => openSheet({ type: "goalEditor", goal: g })} style={st.edit}>
                <Icon name="edit" size={16} color={c.muted} />
              </Pressable>
            </View>
            <View style={st.goalNums}>
              <Text style={[st.pct, { color: accent(g.color) }]} testID={`goal-percent-${g.id}`}>{pct}%</Text>
              <Text style={st.saved}>{g.savedPoints} / {g.targetCost} оч.{g.lastDeposit ? ` · последний взнос +${g.lastDeposit}` : ""}</Text>
            </View>
            <ProgressBar percent={pct} color={accent(g.color)} height={12} />
            <View style={st.deposit}>
              <Button testID={`goal-deposit-1-${g.id}`} style={{ flex: 1 }} small variant="ghost" label="+1" onPress={() => contribute(g.id, 1)} />
              <Button testID={`goal-deposit-5-${g.id}`} style={{ flex: 1 }} small variant="ghost" label="+5" onPress={() => contribute(g.id, 5)} />
              <Button testID={`goal-deposit-fill-${g.id}`} style={{ flex: 1.6 }} small label={`Добить ${rest}`} onPress={() => contribute(g.id, rest)} />
            </View>
          </Animated.View>
        );
      })}
      <Button testID="create-goal-button" variant="soft" icon="target" label="Новая цель" onPress={() => openSheet({ type: "goalEditor", goal: newGoalDraft() })} full />
    </View>
  );
}

function Monuments() {
  const st = useStyles();
  const { colors: c } = useTheme();
  const stats = useApp((s) => s.stats);
  const best = useApp((s) => s.bestStreak);
  const list = useApp((s) => s.achievements);
  const opened = list.filter((a) => a.unlocked).length;
  return (
    <View>
      <SectionTitle eyebrow="ПУТЬ" title="Достижения и монументы" text="Скрытые победы открываются после события и не подсказывают условие заранее." />
      <View style={st.stats}>
        {[[stats.totalTasksCompleted, "задач", "sword"], [stats.timers60Completed, "часов фокуса", "timer"], [best, "лучшая серия", "fire"]].map(([v, l, ic]) => (
          <View key={String(l)} style={st.stat}>
            <Icon name={String(ic)} size={18} color={c.brandPrimary} />
            <Text style={st.statV}>{v}</Text>
            <Text style={st.statL}>{l}</Text>
          </View>
        ))}
      </View>
      <Text style={st.counter}>Открыто {opened} из {list.length}</Text>
      <View style={st.achGrid}>
        {list.map((a, i) => {
          const secret = a.hidden && !a.unlocked;
          return (
            <Animated.View key={a.id} entering={ZoomIn.delay(i * 30)} style={st.achCell}>
              <View style={[st.ach, a.unlocked && st.achOn]} testID={`achievement-${a.id}`}>
                <View style={[st.achIcon, { backgroundColor: a.unlocked ? c.warning + "26" : c.surfaceTertiary }]}>
                  <Icon name={a.unlocked ? a.icon : secret ? "lock" : a.icon} size={26} color={a.unlocked ? c.warning : c.muted} />
                </View>
                <Text style={[st.achTitle, !a.unlocked && { color: c.onSurfaceTertiary }]} numberOfLines={2}>{secret ? "Скрытый монумент" : a.title}</Text>
                <Text style={st.achDesc} numberOfLines={2}>{secret ? "Откроется неожиданно" : a.desc}</Text>
                {a.unlockedAt ? <Text style={st.achAt}>Открыто {a.unlockedAt}</Text> : null}
              </View>
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.surface },
  segWrap: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  goal: { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, borderWidth: 1, borderColor: c.surfaceTertiary, padding: spacing.lg, gap: spacing.md, marginBottom: spacing.md },
  goalHead: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start" },
  goalTitle: { fontFamily: fonts.bold, fontSize: 16, color: c.onSurface },
  goalDesc: { fontFamily: fonts.regular, fontSize: 13, color: c.muted, marginTop: 2 },
  edit: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  goalNums: { flexDirection: "row", alignItems: "baseline", gap: spacing.sm },
  pct: { fontFamily: fonts.display, fontSize: 32 },
  saved: { flex: 1, fontFamily: fonts.medium, fontSize: 12, color: c.muted },
  deposit: { flexDirection: "row", gap: spacing.sm },
  stats: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md },
  stat: { flex: 1, padding: spacing.md, borderRadius: radius.lg, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.surfaceTertiary, gap: 2 },
  statV: { fontFamily: fonts.display, fontSize: 22, color: c.onSurface, marginTop: 4 },
  statL: { fontFamily: fonts.medium, fontSize: 11, color: c.muted },
  counter: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: c.brandPrimary, marginBottom: spacing.sm },
  achGrid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -spacing.xs },
  achCell: { width: "50%", padding: spacing.xs },
  ach: { minHeight: 168, padding: spacing.md, borderRadius: radius.lg, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.surfaceTertiary, gap: 6 },
  achOn: { borderColor: c.warning + "88" },
  achIcon: { width: 52, height: 52, borderRadius: 18, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  achTitle: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: c.onSurface },
  achDesc: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: c.muted },
  achAt: { fontFamily: fonts.semibold, fontSize: 11, color: c.warning },
}));

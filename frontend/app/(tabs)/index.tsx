import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import ReorderableList, { reorderItems, type ReorderableListReorderEvent } from "react-native-reorderable-list";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DayView } from "@/src/components/DayView";
import { Icon } from "@/src/components/Icon";
import { RpgHeader } from "@/src/components/RpgHeader";
import { DraggableTaskCard, TaskCard } from "@/src/components/TaskCard";
import { Button, Chip, Empty } from "@/src/components/ui";
import { addDays, humanDate, parseKey, tasksForDate, WEEKDAYS } from "@/src/core/data";
import { haptic } from "@/src/core/feedback";
import { dismissBaseCamp, newTaskDraft, openSheet, reorderTasks, useApp, useUi } from "@/src/core/store";
import { useTutorialTarget } from "@/src/core/tutorial";
import type { Task } from "@/src/core/types";
import { usesNativeTabs } from "@/src/navigation";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export default function QuestsScreen() {
  const st = useStyles();
  const { colors: c } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;
  const tasks = useApp((s) => s.tasks);
  const categories = useApp((s) => s.categories);
  const today = useApp((s) => s.currentDate);
  const timezone = useApp((s) => s.timezone);
  const baseCamp = useUi((u) => u.baseCamp);
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<string | null>(null);
  const date = selected || today;
  const isToday = date === today;
  const datesRef = useTutorialTarget("dates");
  const newTaskRef = useTutorialTarget("newTask");
  const firstTaskRef = useTutorialTarget("firstTask");
  const penaltiesRef = useTutorialTarget("penalties");

  const todays = useMemo(() => tasksForDate(tasks, today).filter((t) => filter === "all" || t.categoryId === filter), [tasks, today, filter]);
  const earn = useMemo(() => todays.filter((t) => t.kind === "earn"), [todays]);
  const penalties = useMemo(() => todays.filter((t) => t.kind === "penalty"), [todays]);
  const allEarn = tasksForDate(tasks, today).filter((t) => t.kind === "earn");
  const mandatory = allEarn.filter((t) => t.mandatory);
  const goal = mandatory.length ? mandatory : allEarn;
  const done = goal.filter((t) => t.doneToday).length;
  const strip = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(today, i - 3)), [today]);

  const onReorder = ({ from, to }: ReorderableListReorderEvent) => {
    haptic("select");
    reorderTasks(reorderItems(earn, from, to).map((t) => t.id));
  };
  const openNewTask = (kind: Task["kind"] = "earn") => openSheet({ type: "taskEditor", task: newTaskDraft(filter !== "all" && filter !== "cat_penalty" ? filter : undefined, kind, date) });

  const header = (
    <View style={st.listHead}>
      {baseCamp ? (
        <Animated.View entering={FadeInDown} style={st.camp} testID="basecamp-banner">
          <Icon name="campfire" size={26} color={c.warning} />
          <View style={{ flex: 1 }}>
            <Text style={st.campTitle}>Снятие с привала</Text>
            <Text style={st.campText}>Прогресс и сердца сохранены. Начните мягко — с 2-минутной разведки.</Text>
          </View>
          <Button testID="basecamp-continue-button" small variant="soft" label="Вперёд" onPress={dismissBaseCamp} />
        </Animated.View>
      ) : null}
      <Animated.View entering={FadeInDown.delay(50).springify()}>
        <LinearGradient colors={[c.brandPrimary, c.brandSecondary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.hero}>
          <View style={{ flex: 1 }}>
            <Text style={[st.heroEyebrow, { color: c.onBrandPrimary }]}>СЕГОДНЯ · {humanDate(today).toUpperCase()}</Text>
            <Text style={[st.heroTitle, { color: c.onBrandPrimary }]}>Двигайтесь маленькими честными шагами</Text>
            <Text style={[st.heroText, { color: c.onBrandPrimary }]}>День закроется сам в 00:00 · {timezone}</Text>
          </View>
          <View style={[st.heroScore, { borderColor: c.onBrandPrimary + "55" }]} testID="hero-minimum-score">
            <Text style={[st.heroScoreValue, { color: c.onBrandPrimary }]}>{done}/{goal.length}</Text>
            <Text style={[st.heroScoreLabel, { color: c.onBrandPrimary }]}>{mandatory.length ? "минимум\nдня" : "задач\nдня"}</Text>
          </View>
        </LinearGradient>
      </Animated.View>
      <View style={st.sectionRow}>
        <View style={{ flex: 1 }}>
          <Text style={st.sectionTitle}>Задачи</Text>
          <Text style={st.hint}>удерживайте карточку, чтобы переставить</Text>
        </View>
        <View ref={newTaskRef} collapsable={false}>
          <Button testID="header-new-task-button" icon="plus" label="Новая задача" onPress={() => openNewTask()} />
        </View>
      </View>
    </View>
  );

  const footer = (
    <View style={[st.footer, { paddingBottom: bottomChrome + spacing.xl }]}>
      <View ref={penaltiesRef} collapsable={false} style={st.penHead}>
        <View style={{ flex: 1 }}>
          <Text style={st.sectionTitle}>Штрафы</Text>
          <Text style={st.hint}>всегда ниже задач · стоимость задаёте сами</Text>
        </View>
        <Button testID="new-penalty-button" small variant="danger" icon="plus" label="Штраф" onPress={() => openNewTask("penalty")} />
      </View>
      {penalties.map((t) => <TaskCard key={t.id} task={t} />)}
      {!penalties.length ? <Text style={[st.hint, { paddingHorizontal: spacing.lg }]}>Штрафов в этом разделе нет.</Text> : null}
      <Text style={st.footHint}>Итоги дня подводятся автоматически в полночь. Если счёт в минусе — теряется одно сердце.</Text>
    </View>
  );

  return (
    <View style={st.screen} testID="quests-screen">
      <RpgHeader />
      <View ref={datesRef} collapsable={false} style={st.stripRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.strip} contentOffset={{ x: 0, y: 0 }}>
          {strip.map((k) => {
            const d = parseKey(k);
            const active = k === date;
            const isT = k === today;
            return (
              <Pressable key={k} testID={`date-chip-${k}`} onPress={() => { haptic("select"); setSelected(k === today ? null : k); }} style={[st.dateChip, active && { backgroundColor: c.brandPrimary, borderColor: c.brandPrimary }, !active && isT && { borderColor: c.brandPrimary }]}>
                <Text style={[st.dateWd, active && { color: c.onBrandPrimary }]}>{isT ? "Сегодня" : WEEKDAYS[d.getDay()]}</Text>
                <Text style={[st.dateNum, active && { color: c.onBrandPrimary }]}>{d.getDate()}</Text>
              </Pressable>
            );
          })}
          <Pressable testID="open-calendar-button" accessibilityLabel="Календарь" onPress={() => router.navigate("/calendar")} style={[st.dateChip, { justifyContent: "center" }]}>
            <Icon name="calendar" size={22} color={c.brandPrimary} />
          </Pressable>
        </ScrollView>
      </View>
      {isToday ? (
        <>
          <View style={st.chipsRow}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}>
              <Chip testID="filter-all" label="Все" active={filter === "all"} onPress={() => setFilter("all")} />
              {categories.map((cat) => <Chip key={cat.id} testID={`filter-${cat.id}`} label={cat.name} active={filter === cat.id} onPress={() => setFilter(cat.id)} />)}
            </ScrollView>
          </View>
          <ReorderableList<Task>
            data={earn}
            keyExtractor={(t) => t.id}
            renderItem={({ item, index }) => (index === 0 ? <View ref={firstTaskRef} collapsable={false}><DraggableTaskCard task={item} /></View> : <DraggableTaskCard task={item} />)}
            onReorder={onReorder}
            ListHeaderComponent={header}
            ListFooterComponent={footer}
            ListEmptyComponent={<View style={{ paddingHorizontal: spacing.lg }}><Empty icon="sword" title="Здесь пока нет задач" text="Создайте первую задачу — маленькую и честную." /></View>}
            showsVerticalScrollIndicator={false}
            testID="task-list"
          />
        </>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: bottomChrome + spacing.xl }} testID="day-scroll">
          <Text style={st.sectionTitle}>{humanDate(date)}</Text>
          <DayView date={date} />
          {date > today ? <Button testID="add-dated-task-button" style={{ marginTop: spacing.lg }} variant="soft" icon="plus" label="Задача на эту дату" onPress={() => openNewTask()} full /> : null}
          <Button testID="back-to-today-button" style={{ marginTop: spacing.sm }} variant="ghost" label="Вернуться к сегодня" onPress={() => setSelected(null)} full />
        </ScrollView>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.surface },
  stripRow: { height: 72, justifyContent: "center", backgroundColor: c.surface },
  strip: { gap: spacing.sm, paddingHorizontal: spacing.lg, alignItems: "center" },
  dateChip: { width: 58, height: 58, flexShrink: 0, borderRadius: 16, borderWidth: 1.5, borderColor: c.surfaceTertiary, backgroundColor: c.surfaceSecondary, alignItems: "center", justifyContent: "center" },
  dateWd: { fontFamily: fonts.semibold, fontSize: 10, color: c.muted },
  dateNum: { fontFamily: fonts.display, fontSize: 18, color: c.onSurface },
  chipsRow: { height: 56, justifyContent: "center", backgroundColor: c.surface },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg, alignItems: "center" },
  listHead: { paddingHorizontal: spacing.lg, paddingTop: spacing.xs, gap: spacing.md, marginBottom: spacing.md },
  camp: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, backgroundColor: c.warningSoft, borderWidth: 1, borderColor: c.warning + "66" },
  campTitle: { fontFamily: fonts.bold, fontSize: 14, color: c.onSurface },
  campText: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: c.onSurfaceTertiary },
  hero: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, borderRadius: 24 },
  heroEyebrow: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 2, opacity: 0.8 },
  heroTitle: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, marginTop: 4 },
  heroText: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 17, marginTop: 6, opacity: 0.85 },
  heroScore: { width: 84, height: 84, borderRadius: 26, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  heroScoreValue: { fontFamily: fonts.display, fontSize: 24 },
  heroScoreLabel: { fontFamily: fonts.semibold, fontSize: 10, textAlign: "center", lineHeight: 12 },
  sectionRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.sm },
  sectionTitle: { fontFamily: fonts.display, fontSize: 20, color: c.onSurface },
  hint: { fontFamily: fonts.medium, fontSize: 11, color: c.muted },
  footer: { paddingTop: spacing.lg, gap: spacing.sm },
  penHead: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md, marginBottom: spacing.sm, borderTopWidth: 1, borderTopColor: c.surfaceSecondary },
  footHint: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: c.muted, textAlign: "center", paddingHorizontal: spacing.lg, marginTop: spacing.md },
}));

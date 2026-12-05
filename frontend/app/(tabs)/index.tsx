import { LinearGradient } from "expo-linear-gradient";
import { useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import ReorderableList, { reorderItems, type ReorderableListReorderEvent } from "react-native-reorderable-list";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/src/components/Icon";
import { RpgHeader } from "@/src/components/RpgHeader";
import { TaskCard } from "@/src/components/TaskCard";
import { Button, Chip, Empty } from "@/src/components/ui";
import { haptic } from "@/src/core/feedback";
import { dismissBaseCamp, finishDay, newTaskDraft, openSheet, reorderTasks, showToast, useApp, useUi } from "@/src/core/store";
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
  const baseCamp = useUi((u) => u.baseCamp);
  const [filter, setFilter] = useState("all");
  const filtered = useMemo(() => tasks.filter((t) => filter === "all" || t.categoryId === filter), [tasks, filter]);
  const mandatory = tasks.filter((t) => t.kind === "earn" && t.mandatory);
  const done = mandatory.filter((t) => t.doneToday).length;

  const onReorder = ({ from, to }: ReorderableListReorderEvent) => {
    haptic("select");
    reorderTasks(reorderItems(filtered, from, to).map((t) => t.id));
  };

  const openNewTask = () => openSheet({ type: "taskEditor", task: newTaskDraft(filter !== "all" && filter !== "cat_penalty" ? filter : undefined, filter === "cat_penalty" ? "penalty" : "earn") });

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
            <Text style={[st.heroEyebrow, { color: c.onBrandPrimary }]}>ТЕКУЩИЙ КВЕСТ</Text>
            <Text style={[st.heroTitle, { color: c.onBrandPrimary }]}>Двигайтесь маленькими честными шагами</Text>
            <Text style={[st.heroText, { color: c.onBrandPrimary }]}>Награда — по фактическому времени, а не по плану.</Text>
          </View>
          <View style={[st.heroScore, { borderColor: c.onBrandPrimary + "55" }]} testID="hero-minimum-score">
            <Text style={[st.heroScoreValue, { color: c.onBrandPrimary }]}>{done}/{mandatory.length}</Text>
            <Text style={[st.heroScoreLabel, { color: c.onBrandPrimary }]}>минимум{"\n"}дня</Text>
          </View>
        </LinearGradient>
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(100).springify()} style={st.power}>
        <View style={st.powerIcon}><Icon name="breath" size={20} color={c.info} /></View>
        <View style={{ flex: 1 }}>
          <Text style={st.powerTitle}>Бесплатные усиления</Text>
          <Text style={st.powerText}>Вода, свет, 5 глубоких выдохов — без очков и фарма</Text>
        </View>
        <Button testID="powerup-pause-button" small variant="ghost" label="Пауза" onPress={() => showToast("Усиление взято. Выдохните и возвращайтесь.", "info")} />
      </Animated.View>
      <View style={st.sectionRow}>
        <View style={{ flex: 1 }}>
          <Text style={st.sectionTitle}>Квесты</Text>
          <Text style={st.hint}>удерживайте карточку, чтобы переставить</Text>
        </View>
        <Button testID="header-new-task-button" icon="plus" label="Новая задача" onPress={openNewTask} />
      </View>
    </View>
  );

  const footer = (
    <View style={[st.footer, { paddingBottom: bottomChrome + spacing.xl }]}>
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <Button testID="new-task-button" style={{ flex: 1 }} variant="soft" icon="plus" label="Задача" onPress={() => openSheet({ type: "taskEditor", task: newTaskDraft(filter !== "all" && filter !== "cat_penalty" ? filter : undefined) })} />
        <Button testID="new-penalty-button" style={{ flex: 1 }} variant="danger" icon="plus" label="Штраф" onPress={() => openSheet({ type: "taskEditor", task: newTaskDraft(undefined, "penalty") })} />
      </View>
      <Button testID="finish-day-button" icon="flag" label="Подвести итоги дня" onPress={finishDay} full />
      <Text style={st.footHint}>Каждое пропущенное обязательное дело — −5 очков. Минус на счёте стоит сердца.</Text>
    </View>
  );

  return (
    <View style={st.screen} testID="quests-screen">
      <RpgHeader />
      <View style={st.chipsRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}>
          <Chip testID="filter-all" label="Все" active={filter === "all"} onPress={() => setFilter("all")} />
          {categories.map((cat) => <Chip key={cat.id} testID={`filter-${cat.id}`} label={cat.name} active={filter === cat.id} onPress={() => setFilter(cat.id)} />)}
        </ScrollView>
      </View>
      <ReorderableList<Task>
        data={filtered}
        keyExtractor={(t) => t.id}
        renderItem={({ item }) => <TaskCard task={item} />}
        onReorder={onReorder}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ListEmptyComponent={<View style={{ paddingHorizontal: spacing.lg }}><Empty icon="sword" title="В этом разделе пока нет квестов" text="Создайте первую задачу — маленькую и честную." /></View>}
        showsVerticalScrollIndicator={false}
        testID="task-list"
      />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.surface },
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
  power: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.surfaceTertiary },
  powerIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: c.info + "22", alignItems: "center", justifyContent: "center" },
  powerTitle: { fontFamily: fonts.bold, fontSize: 14, color: c.onSurface },
  powerText: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: c.muted },
  sectionRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.sm },
  sectionTitle: { fontFamily: fonts.display, fontSize: 20, color: c.onSurface },
  hint: { fontFamily: fonts.medium, fontSize: 11, color: c.muted },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.md },
  footHint: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: c.muted, textAlign: "center" },
}));

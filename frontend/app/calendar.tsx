import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DayView } from "@/src/components/DayView";
import { Icon } from "@/src/components/Icon";
import { Button } from "@/src/components/ui";
import { dateKey, MONTHS_NOM, parseKey } from "@/src/core/data";
import { newTaskDraft, openSheet, useApp } from "@/src/core/store";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const WEEK = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export default function CalendarScreen() {
  const st = useStyles();
  const { colors: c } = useTheme();
  const insets = useSafeAreaInsets();
  const current = useApp((s) => s.currentDate);
  const days = useApp((s) => s.days);
  const timezone = useApp((s) => s.timezone);
  const [selected, setSelected] = useState(current);
  const [month, setMonth] = useState(() => { const d = parseKey(current); return { y: d.getFullYear(), m: d.getMonth() }; });

  const cells = useMemo(() => {
    const first = new Date(month.y, month.m, 1);
    const offset = (first.getDay() + 6) % 7;
    const count = new Date(month.y, month.m + 1, 0).getDate();
    return [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => dateKey(new Date(month.y, month.m, i + 1)))];
  }, [month]);
  const shift = (n: number) => setMonth(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });

  return (
    <View style={st.screen} testID="calendar-screen">
      <View style={[st.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="calendar-back-button" accessibilityLabel="Назад" onPress={() => (router.canGoBack() ? router.back() : router.navigate("/"))} style={st.iconBtn}>
          <Icon name="chevronLeft" size={26} color={c.onSurface} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={st.title}>Календарь</Text>
          <Text style={st.tz} testID="calendar-timezone">Часовой пояс: {timezone}</Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xl }}>
        <View style={st.monthRow}>
          <Pressable testID="calendar-prev-month" onPress={() => shift(-1)} style={st.iconBtn}><Icon name="chevronLeft" size={24} color={c.onSurface} /></Pressable>
          <Text style={st.month} testID="calendar-month-label">{MONTHS_NOM[month.m]} {month.y}</Text>
          <Pressable testID="calendar-next-month" onPress={() => shift(1)} style={st.iconBtn}><Icon name="chevronRight" size={24} color={c.onSurface} /></Pressable>
        </View>
        <View style={st.grid}>
          {WEEK.map((w) => <Text key={w} style={st.wd}>{w}</Text>)}
          {cells.map((k, i) => {
            if (!k) return <View key={`e${i}`} style={st.cell} />;
            const sum = days[k]?.summary;
            const isToday = k === current;
            const tone = sum ? (sum.success ? c.success : sum.done ? c.warning : c.error) : null;
            const active = k === selected;
            return (
              <View key={k} style={st.cell}>
                <Pressable testID={`calendar-day-${k}`} onPress={() => setSelected(k)} style={[st.day, tone && { backgroundColor: tone + "2E" }, isToday && { borderColor: c.brandPrimary, borderWidth: 2 }, active && { backgroundColor: c.brandPrimary }]}>
                  <Text style={[st.dayText, active && { color: c.onBrandPrimary }]}>{parseKey(k).getDate()}</Text>
                  {tone ? <View style={[st.dot, { backgroundColor: active ? c.onBrandPrimary : tone }]} /> : null}
                </Pressable>
              </View>
            );
          })}
        </View>
        <View style={st.legend}>
          {[[c.success, "все выполнено"], [c.warning, "частично"], [c.error, "не выполнено"]].map(([col, l]) => (
            <View key={l} style={st.legendItem}><View style={[st.dot, { backgroundColor: col }]} /><Text style={st.tz}>{l}</Text></View>
          ))}
        </View>
        <DayView date={selected} />
        {selected >= current ? (
          <Button testID="calendar-add-task-button" style={{ marginTop: spacing.lg }} variant="soft" icon="plus" label={selected === current ? "Задача на сегодня" : "Задача на эту дату"} onPress={() => openSheet({ type: "taskEditor", task: newTaskDraft(undefined, "earn", selected) })} full />
        ) : null}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: c.surfaceSecondary },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: fonts.display, fontSize: 20, color: c.onSurface },
  tz: { fontFamily: fonts.medium, fontSize: 12, color: c.muted },
  monthRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.md },
  month: { fontFamily: fonts.displaySemi, fontSize: 17, color: c.onSurface },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  wd: { width: `${100 / 7}%`, textAlign: "center", fontFamily: fonts.bold, fontSize: 12, color: c.muted, marginBottom: spacing.sm },
  cell: { width: `${100 / 7}%`, padding: 3 },
  day: { aspectRatio: 1, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: "transparent" },
  dayText: { fontFamily: fonts.bold, fontSize: 15, color: c.onSurface },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 3 },
  legend: { flexDirection: "row", gap: spacing.lg, marginTop: spacing.md, flexWrap: "wrap" },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
}));

import { Text, View } from "react-native";

import { humanDate, QUALITY, tasksForDate } from "@/src/core/data";
import { useApp } from "@/src/core/store";
import { accent, fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

import { Icon } from "./Icon";
import { Empty, IconSlot } from "./ui";

/** Read-only record of a day: past (closed), today (live) or future (planned). */
export function DayView({ date }: { date: string }) {
  const st = useStyles();
  const { colors: c } = useTheme();
  const current = useApp((s) => s.currentDate);
  const record = useApp((s) => s.days[date]);
  const tasks = useApp((s) => s.tasks);
  const future = date > current;
  const past = date < current;

  if (future) {
    const planned = tasksForDate(tasks, date).filter((t) => t.kind === "earn");
    return (
      <View testID="day-view-future">
        <Text style={st.head}>Запланировано на {humanDate(date)}</Text>
        {planned.map((t) => (
          <View key={t.id} style={st.row}>
            <IconSlot icon={t.icon} color={t.color} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={st.title}>{t.title}</Text>
              <Text style={st.sub}>{t.date ? "Только в эту дату" : "Каждый день"}{t.mandatory ? " · минимум" : ""} · +{t.points} оч.</Text>
            </View>
          </View>
        ))}
        {!planned.length ? <Empty icon="calendar" title="Пока пусто" text="Добавьте задачу на эту дату." /> : null}
      </View>
    );
  }

  const sum = record?.summary;
  const completions = record?.completions || [];
  const penalties = record?.penalties || [];
  return (
    <View testID={past ? "day-view-past" : "day-view-today"}>
      {sum ? (
        <View style={[st.sumCard, { borderColor: sum.success ? c.success : sum.done ? c.warning : c.error }]} testID="day-view-summary">
          <Text style={[st.sumValue, { color: sum.success ? c.success : sum.done ? c.warning : c.error }]}>{sum.done}/{sum.total}</Text>
          <View style={{ flex: 1 }}>
            <Text style={st.title}>{sum.success ? "День засчитан" : "День не закрыт полностью"}</Text>
            <Text style={st.sub}>Счёт в полночь: {sum.balance}{sum.heartLost ? " · потеряно сердце" : ""}</Text>
          </View>
        </View>
      ) : past ? <Empty icon="calendar" title="Нет записи" text="В этот день приложение не использовалось." /> : null}
      {sum?.missed.length ? (
        <>
          <Text style={st.head}>Не выполнено</Text>
          {sum.missed.map((m) => <View key={m} style={st.miss}><Icon name="close" size={16} color={c.error} /><Text style={st.missText}>{m}</Text></View>)}
        </>
      ) : null}
      {completions.length ? <Text style={st.head}>Выполнено</Text> : null}
      {completions.map((x) => {
        const q = QUALITY.find((o) => o.id === x.quality)!;
        const tint = x.quality === "full" ? c.success : x.quality === "partial" ? c.warning : c.error;
        return (
          <View key={x.id} style={st.row} testID={`day-completion-${x.id}`}>
            <View style={[st.qIcon, { backgroundColor: tint + "26" }]}><Icon name={q.icon} size={18} color={tint} /></View>
            <View style={{ flex: 1 }}>
              <Text style={st.title}>{x.title}</Text>
              <Text style={st.sub}>{q.label} · +{x.points} оч.{x.minutes ? ` · ${x.minutes} мин.` : ""} · {x.at}</Text>
              {x.comment ? <Text style={st.comment}>«{x.comment}»</Text> : null}
            </View>
          </View>
        );
      })}
      {penalties.length ? <Text style={st.head}>Штрафы</Text> : null}
      {penalties.map((p, i) => (
        <View key={`${p.at}-${i}`} style={st.miss}><Icon name="alert" size={16} color={accent("red")} /><Text style={st.missText}>{p.title} · −{p.points}</Text></View>
      ))}
      {!past && !completions.length && !penalties.length ? <Text style={st.sub}>Сегодня пока ничего не выполнено.</Text> : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  head: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: c.muted, textTransform: "uppercase", marginTop: spacing.lg, marginBottom: spacing.sm },
  row: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start", padding: spacing.md, borderRadius: radius.md, backgroundColor: c.surfaceSecondary, marginBottom: spacing.sm },
  title: { fontFamily: fonts.bold, fontSize: 15, color: c.onSurface },
  sub: { fontFamily: fonts.regular, fontSize: 13, color: c.muted, marginTop: 2 },
  comment: { fontFamily: fonts.medium, fontSize: 14, color: c.onSurfaceSecondary, marginTop: 6, fontStyle: "italic" },
  qIcon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  sumCard: { flexDirection: "row", alignItems: "center", gap: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1.5, backgroundColor: c.surfaceSecondary },
  sumValue: { fontFamily: fonts.display, fontSize: 28 },
  miss: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: 6 },
  missText: { fontFamily: fonts.medium, fontSize: 14, color: c.onSurface, flex: 1 },
}));

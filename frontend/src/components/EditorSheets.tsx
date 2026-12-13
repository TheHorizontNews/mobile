import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { addDays, EARN_TIERS, humanDate, parseKey, WEEKDAYS } from "@/src/core/data";
import { closeSheet, getState, deleteGoal, deleteReward, deleteTask, saveGoal, saveReward, saveTask, uid, useApp } from "@/src/core/store";
import type { InventoryItem, PiggyGoal, Task } from "@/src/core/types";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

import { ColorPicker, Field, IconPicker, Stepper } from "./EditorParts";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";
import { Button, Chip, FieldLabel, Segmented, Toggle } from "./ui";

function DeleteRow({ onDelete, label, testID }: { onDelete: () => void; label: string; testID: string }) {
  const [confirm, setConfirm] = useState(false);
  return confirm ? (
    <View style={{ flexDirection: "row", gap: spacing.sm }}>
      <Button testID={`${testID}-cancel`} style={{ flex: 1 }} variant="ghost" label="Оставить" onPress={() => setConfirm(false)} />
      <Button testID={`${testID}-confirm`} style={{ flex: 1 }} variant="danger" icon="delete" label="Да, удалить" onPress={() => { closeSheet(); onDelete(); }} />
    </View>
  ) : (
    <Button testID={testID} variant="danger" icon="delete" label={label} onPress={() => setConfirm(true)} full />
  );
}

export function TaskEditorSheet({ task }: { task: Task }) {
  const st = useStyles();
  const { colors: c } = useTheme();
  const categories = useApp((s) => s.categories);
  const [d, setD] = useState<Task>(JSON.parse(JSON.stringify(task)));
  const [step, setStep] = useState("");
  const today = getState().currentDate;
  const dates = Array.from({ length: 21 }, (_, i) => addDays(today, i));
  const set = (patch: Partial<Task>) => setD((p) => ({ ...p, ...patch }));
  const switchKind = (kind: Task["kind"]) => set(kind === "penalty"
    ? { kind, tierId: "pen_custom", points: 2, color: "red", date: undefined, icon: d.icon === "bolt" ? "alert" : d.icon, categoryId: categories.some((x) => x.id === "cat_penalty") ? "cat_penalty" : d.categoryId, mandatory: false }
    : { kind, tierId: "tier_2", color: d.color === "red" ? "emerald" : d.color });
  const addStep = () => { if (!step.trim()) return; set({ subtasks: [...d.subtasks, { id: uid(), text: step.trim(), done: false }] }); setStep(""); };

  return (
    <Sheet visible eyebrow="КОНСТРУКТОР" title={task.id ? "Изменить задачу" : "Новая задача"} onClose={closeSheet} testID="task-editor-sheet"
      footer={
        <>
          <Button testID="task-editor-save-button" icon="check" label="Сохранить" disabled={!d.title.trim()} onPress={() => { saveTask({ ...d, title: d.title.trim() }); closeSheet(); }} full />
          {task.id ? <DeleteRow testID="task-editor-delete-button" label="Удалить задачу" onDelete={() => deleteTask(task.id)} /> : null}
        </>
      }
    >
      <Segmented testID="task-editor-kind" value={d.kind} onChange={switchKind} options={[{ id: "earn", label: "Задача" }, { id: "penalty", label: "Штраф" }]} />
      <Field testID="task-editor-title-input" label="Название" value={d.title} onChangeText={(t) => set({ title: t })} placeholder="Например: 30 страниц книги" />
      <Field testID="task-editor-desc-input" label="Описание" value={d.desc} onChangeText={(t) => set({ desc: t })} placeholder="Что считается выполнением" multiline />
      <FieldLabel>Раздел</FieldLabel>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {categories.map((cat) => <Chip key={cat.id} testID={`task-editor-category-${cat.id}`} label={cat.name} active={d.categoryId === cat.id} onPress={() => set({ categoryId: cat.id })} />)}
      </ScrollView>
      {d.kind === "penalty" ? (
        <>
          <Stepper testID="task-editor-penalty-cost" label="Стоимость штрафа" value={d.points} onChange={(points) => set({ points })} min={1} max={200} suffix="очков" />
          <Text style={st.hintText}>Опыт тоже снимается: −{Math.round(d.points * 13)} XP</Text>
        </>
      ) : (
        <>
          <FieldLabel>Когда выполнять</FieldLabel>
          <Segmented testID="task-editor-repeat" value={d.date ? "once" : "daily"} onChange={(v) => set({ date: v === "once" ? (d.date || today) : undefined })} options={[{ id: "daily", label: "Каждый день" }, { id: "once", label: "В одну дату" }]} />
          {d.date ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingTop: spacing.md }}>
              {dates.map((k) => {
                const active = d.date === k;
                return (
                  <Pressable key={k} testID={`task-editor-date-${k}`} onPress={() => set({ date: k })} style={[st.dateOpt, active && { backgroundColor: c.brandPrimary, borderColor: c.brandPrimary }]}>
                    <Text style={[st.dateWd, active && { color: c.onBrandPrimary }]}>{k === today ? "Сегодня" : WEEKDAYS[parseKey(k).getDay()]}</Text>
                    <Text style={[st.dateNum, active && { color: c.onBrandPrimary }]}>{parseKey(k).getDate()}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}
          {d.date ? <Text style={st.hintText}>Задача появится только {humanDate(d.date)}</Text> : null}
        </>
      )}
      {d.kind === "earn" ? <FieldLabel>Сложность</FieldLabel> : null}
      <View style={{ gap: spacing.sm }}>
        {Object.entries(d.kind === "penalty" ? {} : EARN_TIERS).map(([id, t]) => {
          const active = d.tierId === id;
          return (
            <Pressable key={id} testID={`task-editor-tier-${id}`} onPress={() => set({ tierId: id, points: t.points, xp: t.xp })} style={[st.tier, active && { borderColor: d.kind === "penalty" ? c.error : c.brandPrimary, backgroundColor: d.kind === "penalty" ? c.errorSoft : c.brandTertiary }]}>
              <View style={[st.radio, active && { borderColor: d.kind === "penalty" ? c.error : c.brandPrimary }]}>{active ? <View style={[st.radioDot, { backgroundColor: d.kind === "penalty" ? c.error : c.brandPrimary }]} /> : null}</View>
              <Text style={st.tierName}>{t.name}</Text>
              <Text style={[st.tierPts, { color: d.kind === "penalty" ? c.error : c.success }]}>{d.kind === "penalty" ? "−" : "+"}{t.points}</Text>
              <Text style={st.tierXp}>{t.xp} XP</Text>
            </Pressable>
          );
        })}
      </View>
      {d.kind === "earn" ? <><View style={{ height: spacing.lg }} /><Toggle testID="task-editor-mandatory-toggle" label="Обязательный минимум дня" hint="Входит в минимум дня — от него зависит серия" value={Boolean(d.mandatory)} onChange={(v) => set({ mandatory: v })} /></> : null}
      <IconPicker value={d.icon} color={d.color} onChange={(icon) => set({ icon })} />
      <ColorPicker value={d.color} onChange={(color) => set({ color })} />
      <FieldLabel>Шаги</FieldLabel>
      {d.subtasks.map((s) => (
        <View key={s.id} style={st.stepRow}>
          <Icon name="stepEmpty" size={18} color={c.muted} />
          <Text style={st.stepText}>{s.text}</Text>
          <Pressable testID={`task-editor-step-delete-${s.id}`} accessibilityLabel="Удалить шаг" onPress={() => set({ subtasks: d.subtasks.filter((x) => x.id !== s.id) })} style={st.stepDel}>
            <Icon name="close" size={18} color={c.error} />
          </Pressable>
        </View>
      ))}
      <View style={st.addStep}>
        <View style={{ flex: 1 }}>
          <Field testID="task-editor-step-input" label="Новый шаг" value={step} onChangeText={setStep} placeholder="Короткое действие" onSubmitEditing={addStep} returnKeyType="done" />
        </View>
        <Button testID="task-editor-step-add" small variant="soft" icon="plus" label="Добавить" onPress={addStep} style={{ marginBottom: 8 }} />
      </View>
    </Sheet>
  );
}

export function RewardEditorSheet({ item }: { item: InventoryItem }) {
  const [d, setD] = useState<InventoryItem>({ ...item });
  const set = (patch: Partial<InventoryItem>) => setD((p) => ({ ...p, ...patch }));
  return (
    <Sheet visible eyebrow="МАГАЗИН" title={item.id ? "Изменить награду" : "Своя награда"} onClose={closeSheet} testID="reward-editor-sheet"
      footer={
        <>
          <Button testID="reward-editor-save-button" icon="check" label="Сохранить" disabled={!d.title.trim()} onPress={() => { saveReward({ ...d, title: d.title.trim() }); closeSheet(); }} full />
          {item.id ? <DeleteRow testID="reward-editor-delete-button" label="Удалить награду" onDelete={() => deleteReward(item.id)} /> : null}
        </>
      }
    >
      <Segmented testID="reward-editor-kind" value={d.kind} onChange={(kind) => set({ kind, unit: kind === "inv_hourly" ? "ч." : "билет" })} options={[{ id: "inv_hourly", label: "Час отдыха" }, { id: "inv_ticket", label: "Разовый билет" }]} />
      <Field testID="reward-editor-title-input" label="Название" value={d.title} onChangeText={(t) => set({ title: t })} placeholder="Например: Час сериала" />
      <Field testID="reward-editor-desc-input" label="Описание" value={d.desc} onChangeText={(t) => set({ desc: t })} placeholder="Чем вы себя награждаете" />
      <Stepper testID="reward-editor-cost" label="Цена" value={d.cost} onChange={(cost) => set({ cost })} min={1} max={500} suffix="очков" />
      <IconPicker value={d.icon} color={d.color} onChange={(icon) => set({ icon })} />
      <ColorPicker value={d.color} onChange={(color) => set({ color })} />
    </Sheet>
  );
}

export function GoalEditorSheet({ goal }: { goal: PiggyGoal }) {
  const [d, setD] = useState<PiggyGoal>({ ...goal });
  const set = (patch: Partial<PiggyGoal>) => setD((p) => ({ ...p, ...patch }));
  return (
    <Sheet visible eyebrow="КОПИЛКА" title={goal.id ? "Изменить цель" : "Новая цель"} onClose={closeSheet} testID="goal-editor-sheet"
      footer={
        <>
          <Button testID="goal-editor-save-button" icon="check" label="Сохранить" disabled={!d.title.trim()} onPress={() => { saveGoal({ ...d, title: d.title.trim() }); closeSheet(); }} full />
          {goal.id ? <DeleteRow testID="goal-editor-delete-button" label={goal.savedPoints ? `Удалить и вернуть ${goal.savedPoints} оч.` : "Удалить цель"} onDelete={() => deleteGoal(goal.id)} /> : null}
        </>
      }
    >
      <Field testID="goal-editor-title-input" label="Цель" value={d.title} onChangeText={(t) => set({ title: t })} placeholder="Например: Новые кроссовки" />
      <Field testID="goal-editor-desc-input" label="Описание" value={d.desc} onChangeText={(t) => set({ desc: t })} placeholder="Зачем это вам" />
      <Stepper testID="goal-editor-target" label="Сколько очков собрать" value={d.targetCost} onChange={(targetCost) => set({ targetCost })} min={2} max={2000} step={5} suffix="очков" />
      <IconPicker value={d.icon} color={d.color} onChange={(icon) => set({ icon })} />
      <ColorPicker value={d.color} onChange={(color) => set({ color })} />
    </Sheet>
  );
}

const useStyles = makeStyles((c) => ({
  tier: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 52, paddingHorizontal: spacing.md, borderRadius: radius.md, borderWidth: 1.5, borderColor: c.surfaceTertiary, backgroundColor: c.surfaceSecondary },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: c.muted, alignItems: "center", justifyContent: "center" },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  tierName: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: c.onSurface },
  tierPts: { fontFamily: fonts.display, fontSize: 14 },
  tierXp: { fontFamily: fonts.medium, fontSize: 12, color: c.muted, width: 52, textAlign: "right" },
  hintText: { fontFamily: fonts.regular, fontSize: 12, color: c.muted, marginTop: spacing.sm },
  dateOpt: { width: 56, height: 56, borderRadius: 14, borderWidth: 1.5, borderColor: c.surfaceTertiary, backgroundColor: c.surfaceSecondary, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  dateWd: { fontFamily: fonts.semibold, fontSize: 10, color: c.muted },
  dateNum: { fontFamily: fonts.display, fontSize: 16, color: c.onSurface },
  stepRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 44, paddingHorizontal: spacing.md, borderRadius: radius.md, backgroundColor: c.surfaceSecondary, marginBottom: spacing.sm },
  stepText: { flex: 1, fontFamily: fonts.medium, fontSize: 14, color: c.onSurface },
  stepDel: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  addStep: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
}));

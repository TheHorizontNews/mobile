import { ScrollView, StyleSheet, Text, TextInput, View, Pressable, type TextInputProps } from "react-native";

import { COLOR_OPTIONS, ICON_OPTIONS } from "@/src/core/data";
import { haptic } from "@/src/core/feedback";
import { accent, fonts, radius, spacing, useTheme } from "@/src/theme";

import { Icon } from "./Icon";
import { FieldLabel } from "./ui";

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const { colors: c } = useTheme();
  return (
    <View>
      <FieldLabel>{label}</FieldLabel>
      <TextInput
        placeholderTextColor={c.muted}
        {...props}
        style={[styles.input, { color: c.onSurface, backgroundColor: c.surfaceSecondary, borderColor: c.surfaceTertiary }, props.multiline && { minHeight: 84, textAlignVertical: "top", paddingTop: 14 }]}
      />
    </View>
  );
}

export function IconPicker({ value, color, onChange }: { value: string; color: string; onChange: (v: string) => void }) {
  const { colors: c } = useTheme();
  return (
    <View>
      <FieldLabel>Иконка</FieldLabel>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {ICON_OPTIONS.map((name) => {
          const active = name === value;
          return (
            <Pressable key={name} testID={`icon-option-${name}`} onPress={() => { haptic("select"); onChange(name); }} style={[styles.iconOpt, { backgroundColor: active ? accent(color) + "30" : c.surfaceSecondary, borderColor: active ? accent(color) : c.surfaceTertiary }]}>
              <Icon name={name} size={22} color={active ? accent(color) : c.onSurfaceTertiary} />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function ColorPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { colors: c } = useTheme();
  return (
    <View>
      <FieldLabel>Цвет</FieldLabel>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {COLOR_OPTIONS.map((k) => (
          <Pressable key={k} testID={`color-option-${k}`} onPress={() => { haptic("select"); onChange(k); }} style={[styles.colorOpt, { borderColor: k === value ? c.onSurface : "transparent" }]}>
            <View style={[styles.colorDot, { backgroundColor: accent(k) }]} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

export function Stepper({ label, value, onChange, min = 1, max = 999, step = 1, suffix, testID }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; suffix?: string; testID?: string }) {
  const { colors: c } = useTheme();
  const set = (v: number) => { haptic("select"); onChange(Math.max(min, Math.min(max, v))); };
  return (
    <View>
      <FieldLabel>{label}</FieldLabel>
      <View style={[styles.stepper, { backgroundColor: c.surfaceSecondary, borderColor: c.surfaceTertiary }]}>
        <Pressable testID={`${testID}-minus`} onPress={() => set(value - step)} style={[styles.stepBtn, { backgroundColor: c.surfaceTertiary }]}><Text style={[styles.stepSign, { color: c.onSurface }]}>−</Text></Pressable>
        <View style={styles.stepValueWrap}>
          <TextInput
            testID={`${testID}-input`}
            keyboardType="number-pad"
            value={String(value)}
            onChangeText={(t) => { const n = parseInt(t.replace(/\D/g, ""), 10); onChange(Number.isFinite(n) ? Math.min(max, n) : min); }}
            onBlur={() => set(value)}
            style={[styles.stepValue, { color: c.onSurface }]}
          />
          {suffix ? <Text style={[styles.stepSuffix, { color: c.muted }]}>{suffix}</Text> : null}
        </View>
        <Pressable testID={`${testID}-plus`} onPress={() => set(value + step)} style={[styles.stepBtn, { backgroundColor: c.brandPrimary }]}><Text style={[styles.stepSign, { color: c.onBrandPrimary }]}>+</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 52, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: spacing.lg, fontFamily: fonts.medium, fontSize: 16 },
  iconOpt: { width: 48, height: 48, borderRadius: 14, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  colorOpt: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  colorDot: { width: 32, height: 32, borderRadius: 16 },
  stepper: { flexDirection: "row", alignItems: "center", borderRadius: radius.md, borderWidth: 1, padding: 6, gap: spacing.sm },
  stepBtn: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  stepSign: { fontFamily: fonts.bold, fontSize: 22 },
  stepValueWrap: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  stepValue: { fontFamily: fonts.display, fontSize: 22, minWidth: 48, textAlign: "center", padding: 0 },
  stepSuffix: { fontFamily: fonts.medium, fontSize: 14 },
});

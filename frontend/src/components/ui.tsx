import { useEffect, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

import { haptic } from "@/src/core/feedback";
import { accent, fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

import { Icon } from "./Icon";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function PressableScale({ children, onPress, onLongPress, style, disabled, testID, scaleTo = 0.96, delayLongPress, accessibilityLabel, container }: {
  children: ReactNode; onPress?: () => void; onLongPress?: () => void; style?: StyleProp<ViewStyle>; disabled?: boolean; testID?: string; scaleTo?: number; delayLongPress?: number; accessibilityLabel?: string; container?: boolean;
}) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <AnimatedPressable
      testID={testID}
      accessibilityRole={container ? undefined : "button"}
      accessible={!container}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={delayLongPress}
      onPressIn={() => { s.value = withSpring(scaleTo, { damping: 18, stiffness: 400 }); }}
      onPressOut={() => { s.value = withSpring(1, { damping: 14, stiffness: 300 }); }}
      style={[style, a, disabled && { opacity: 0.45 }]}
    >
      {children}
    </AnimatedPressable>
  );
}

type Variant = "primary" | "secondary" | "soft" | "ghost" | "danger" | "solidDanger" | "success";
export function Button({ label, onPress, variant = "primary", icon, testID, disabled, small, full, style }: {
  label: string; onPress: () => void; variant?: Variant; icon?: string; testID?: string; disabled?: boolean; small?: boolean; full?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const { colors: c } = useTheme();
  const map: Record<Variant, { bg: string; fg: string; border?: string }> = {
    primary: { bg: c.brandPrimary, fg: c.onBrandPrimary },
    secondary: { bg: c.brandSecondary, fg: c.onBrandSecondary },
    soft: { bg: c.brandTertiary, fg: c.onBrandTertiary },
    ghost: { bg: "transparent", fg: c.onSurface, border: c.surfaceTertiary },
    danger: { bg: c.errorSoft, fg: c.error },
    solidDanger: { bg: c.error, fg: c.onError },
    success: { bg: c.success, fg: c.onSuccess },
  };
  const v = map[variant];
  return (
    <PressableScale
      testID={testID}
      disabled={disabled}
      onPress={() => { haptic("light"); onPress(); }}
      style={[
        styles.btn,
        { backgroundColor: v.bg, borderColor: v.border || v.bg, minHeight: small ? 36 : 48, paddingHorizontal: small ? spacing.md : spacing.lg },
        full && { alignSelf: "stretch" },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={small ? 16 : 19} color={v.fg} /> : null}
      <Text numberOfLines={1} style={[styles.btnText, { color: v.fg, fontSize: small ? 13 : 15 }]}>{label}</Text>
    </PressableScale>
  );
}

export function IconSlot({ icon, color, size = 48, muted }: { icon: string; color: string; size?: number; muted?: boolean }) {
  const { colors: c } = useTheme();
  const tint = muted ? c.muted : accent(color);
  return (
    <View style={[styles.slot, { width: size, height: size, borderRadius: size * 0.32, backgroundColor: tint + "24", borderColor: tint + "55" }]}>
      <Icon name={icon} size={size * 0.5} color={tint} />
    </View>
  );
}

export function Chip({ label, active, onPress, testID, icon }: { label: string; active: boolean; onPress: () => void; testID?: string; icon?: string }) {
  const { colors: c } = useTheme();
  return (
    <Pressable
      testID={testID}
      onPress={() => { haptic("select"); onPress(); }}
      style={[styles.chip, { backgroundColor: active ? c.brandPrimary : c.surfaceSecondary, borderColor: active ? c.brandPrimary : c.surfaceTertiary }]}
    >
      {icon ? <Icon name={icon} size={15} color={active ? c.onBrandPrimary : c.onSurfaceTertiary} /> : null}
      <Text numberOfLines={1} style={[styles.chipText, { color: active ? c.onBrandPrimary : c.onSurfaceSecondary }]}>{label}</Text>
    </Pressable>
  );
}

export function Toggle({ label, hint, value, onChange, testID }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void; testID?: string }) {
  const { colors: c } = useTheme();
  const x = useSharedValue(value ? 1 : 0);
  useEffect(() => { x.value = withTiming(value ? 1 : 0, { duration: 180 }); }, [value, x]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * 20 }] }));
  return (
    <Pressable testID={testID} accessibilityRole="switch" accessibilityState={{ checked: value }} onPress={() => { haptic("select"); onChange(!value); }} style={[styles.toggleRow, { borderColor: c.surfaceTertiary, backgroundColor: c.surfaceSecondary }]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.toggleLabel, { color: c.onSurface }]}>{label}</Text>
        {hint ? <Text style={[styles.toggleHint, { color: c.muted }]}>{hint}</Text> : null}
      </View>
      <View style={[styles.track, { backgroundColor: value ? c.brandPrimary : c.surfaceTertiary }]}>
        <Animated.View style={[styles.knob, { backgroundColor: value ? c.onBrandPrimary : c.onSurfaceTertiary }, knob]} />
      </View>
    </Pressable>
  );
}

export function Segmented<T extends string>({ options, value, onChange, testID }: { options: { id: T; label: string; badge?: number }[]; value: T; onChange: (v: T) => void; testID?: string }) {
  const { colors: c } = useTheme();
  return (
    <View testID={testID} style={[styles.seg, { backgroundColor: c.surfaceSecondary, borderColor: c.surfaceTertiary }]}>
      {options.map((o) => {
        const active = o.id === value;
        return (
          <Pressable key={o.id} testID={`${testID}-${o.id}`} onPress={() => { haptic("select"); onChange(o.id); }} style={[styles.segItem, active && { backgroundColor: c.brandPrimary }]}>
            <Text style={[styles.segText, { color: active ? c.onBrandPrimary : c.onSurfaceSecondary }]}>{o.label}</Text>
            {o.badge ? <View style={[styles.segBadge, { backgroundColor: c.brandSecondary }]}><Text style={[styles.segBadgeText, { color: c.onBrandSecondary }]}>{o.badge}</Text></View> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function ProgressBar({ percent, color, height = 8 }: { percent: number; color?: string; height?: number }) {
  const { colors: c } = useTheme();
  const w = useSharedValue(0);
  useEffect(() => { w.value = withTiming(Math.max(0, Math.min(100, percent)), { duration: 500 }); }, [percent, w]);
  const a = useAnimatedStyle(() => ({ width: `${w.value}%` }));
  return (
    <View style={{ height, borderRadius: height, backgroundColor: c.surfaceTertiary, overflow: "hidden" }}>
      <Animated.View style={[{ height, borderRadius: height, backgroundColor: color || c.brandPrimary }, a]} />
    </View>
  );
}

export function SectionTitle({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  const st = useStyles();
  return (
    <View style={st.section}>
      <Text style={st.eyebrow}>{eyebrow}</Text>
      <Text style={st.title}>{title}</Text>
      {text ? <Text style={st.text}>{text}</Text> : null}
    </View>
  );
}

export function Empty({ icon = "chest", title, text, children }: { icon?: string; title: string; text?: string; children?: ReactNode }) {
  const st = useStyles();
  const { colors: c } = useTheme();
  return (
    <View style={st.empty} testID="empty-state">
      <View style={st.emptyIcon}><Icon name={icon} size={36} color={c.brandPrimary} /></View>
      <Text style={st.emptyTitle}>{title}</Text>
      {text ? <Text style={st.emptyText}>{text}</Text> : null}
      {children}
    </View>
  );
}

export function FieldLabel({ children }: { children: ReactNode }) {
  const { colors: c } = useTheme();
  return <Text style={{ fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1, color: c.muted, textTransform: "uppercase", marginBottom: spacing.sm, marginTop: spacing.lg }}>{children}</Text>;
}

const styles = StyleSheet.create({
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, borderRadius: radius.pill, borderWidth: 1.5 },
  btnText: { fontFamily: fonts.bold },
  slot: { alignItems: "center", justifyContent: "center", borderWidth: 1 },
  chip: { height: 36, flexShrink: 0, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1 },
  chipText: { fontFamily: fonts.semibold, fontSize: 13 },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, borderRadius: radius.md, borderWidth: 1, marginBottom: spacing.sm },
  toggleLabel: { fontFamily: fonts.semibold, fontSize: 15 },
  toggleHint: { fontFamily: fonts.regular, fontSize: 12, marginTop: 2 },
  track: { width: 48, height: 28, borderRadius: 14, padding: 4 },
  knob: { width: 20, height: 20, borderRadius: 10 },
  seg: { flexDirection: "row", padding: 4, borderRadius: radius.pill, borderWidth: 1 },
  segItem: { flex: 1, height: 40, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6 },
  segText: { fontFamily: fonts.bold, fontSize: 14 },
  segBadge: { minWidth: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  segBadgeText: { fontFamily: fonts.bold, fontSize: 11 },
});

const useStyles = makeStyles((c) => ({
  section: { marginBottom: spacing.lg },
  eyebrow: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 2, color: c.brandPrimary },
  title: { fontFamily: fonts.display, fontSize: 24, color: c.onSurface, marginTop: spacing.xs },
  text: { fontFamily: fonts.regular, fontSize: 14, color: c.muted, marginTop: spacing.xs, lineHeight: 20 },
  empty: { alignItems: "center", padding: spacing.xl, borderRadius: radius.lg, borderWidth: 1, borderStyle: "dashed", borderColor: c.surfaceTertiary, gap: spacing.sm },
  emptyIcon: { width: 72, height: 72, borderRadius: 24, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center", marginBottom: spacing.sm },
  emptyTitle: { fontFamily: fonts.displaySemi, fontSize: 16, color: c.onSurface, textAlign: "center" },
  emptyText: { fontFamily: fonts.regular, fontSize: 14, color: c.muted, textAlign: "center", lineHeight: 20 },
}));

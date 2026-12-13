import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated, { FadeIn, FadeInDown, SlideInLeft } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { endTutorial, openSheet, setMenuOpen, startTutorial, useApp, useUi } from "@/src/core/store";
import { measureTarget, TUTORIAL_STEPS, type Rect } from "@/src/core/tutorial";
import { fonts, radius, spacing, useTheme } from "@/src/theme";

import { BrandLogo } from "./BrandLogo";
import { Icon } from "./Icon";
import { Button } from "./ui";

const MENU: { id: string; label: string; icon: string; go: () => void }[] = [
  { id: "quests", label: "Квесты", icon: "sword", go: () => router.navigate("/") },
  { id: "calendar", label: "Календарь", icon: "calendar", go: () => router.navigate("/calendar") },
  { id: "shop", label: "Магазин", icon: "store", go: () => router.navigate({ pathname: "/shop", params: { seg: "shop" } }) },
  { id: "inventory", label: "Инвентарь", icon: "bag", go: () => router.navigate({ pathname: "/shop", params: { seg: "inv" } }) },
  { id: "piggy", label: "Копилка", icon: "piggy", go: () => router.navigate({ pathname: "/goals", params: { seg: "piggy" } }) },
  { id: "monuments", label: "Монументы", icon: "trophy", go: () => router.navigate({ pathname: "/goals", params: { seg: "ach" } }) },
  { id: "journal", label: "Журнал действий", icon: "journal", go: () => openSheet({ type: "journal" }) },
  { id: "settings", label: "Настройки", icon: "settings", go: () => router.navigate("/settings") },
  { id: "tutorial", label: "Обучение", icon: "school", go: () => { router.navigate("/"); setTimeout(startTutorial, 350); } },
];

export function MenuHost() {
  const open = useUi((u) => u.menuOpen);
  const insets = useSafeAreaInsets();
  const { colors: c } = useTheme();
  const level = useApp((s) => s.level);
  const points = useApp((s) => s.points);
  if (!open) return null;
  return (
    <View style={StyleSheet.absoluteFill} testID="burger-menu">
      <Animated.View entering={FadeIn.duration(160)} style={[StyleSheet.absoluteFill, { backgroundColor: c.backdrop }]}>
        <Pressable testID="burger-menu-backdrop" style={StyleSheet.absoluteFill} onPress={() => setMenuOpen(false)} />
      </Animated.View>
      <Animated.View entering={SlideInLeft.springify().damping(20)} style={[styles.panel, { backgroundColor: c.surface, borderColor: c.surfaceTertiary, paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={styles.panelHead}>
          <BrandLogo size={48} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.brand, { color: c.onSurface }]}>Corewager</Text>
            <Text style={[styles.sub, { color: c.muted }]}>Уровень {level} · {points} очков</Text>
          </View>
          <Pressable testID="burger-menu-close" accessibilityLabel="Закрыть меню" onPress={() => setMenuOpen(false)} style={[styles.close, { backgroundColor: c.surfaceSecondary }]}>
            <Icon name="close" size={20} color={c.onSurface} />
          </Pressable>
        </View>
        {MENU.map((m, i) => (
          <Animated.View key={m.id} entering={FadeInDown.delay(40 + i * 25)}>
            <Pressable testID={`menu-item-${m.id}`} onPress={() => { setMenuOpen(false); m.go(); }} style={({ pressed }) => [styles.item, pressed && { backgroundColor: c.surfaceSecondary }]}>
              <View style={[styles.itemIcon, { backgroundColor: c.brandTertiary }]}><Icon name={m.icon} size={20} color={c.brandPrimary} /></View>
              <Text style={[styles.itemText, { color: c.onSurface }]}>{m.label}</Text>
              <Icon name="chevronRight" size={20} color={c.muted} />
            </Pressable>
          </Animated.View>
        ))}
      </Animated.View>
    </View>
  );
}

export function TutorialHost() {
  const mode = useUi((u) => u.tutorial);
  const { colors: c } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);

  useEffect(() => { if (mode === "run") setStep(0); }, [mode]);
  useEffect(() => {
    if (mode !== "run") return;
    let alive = true;
    setRect(null);
    const id = TUTORIAL_STEPS[step].id;
    const t = setTimeout(() => {
      void measureTarget(id).then((r) => { if (alive) setRect(r && r.y < height - 80 && r.y + r.h > 0 ? r : null); });
    }, 120);
    return () => { alive = false; clearTimeout(t); };
  }, [mode, step, height]);

  if (!mode) return null;

  if (mode === "ask") {
    return (
      <View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: c.backdrop }]} testID="tutorial-ask">
        <Animated.View entering={FadeInDown.springify()} style={[styles.askCard, { backgroundColor: c.surface, borderColor: c.surfaceTertiary }]}>
          <BrandLogo size={96} />
          <Text style={[styles.askTitle, { color: c.onSurface }]}>Пройти обучение?</Text>
          <Text style={[styles.askText, { color: c.onSurfaceTertiary }]}>За минуту покажем каждый блок приложения и объясним, как он работает. Обучение можно пройти позже из меню.</Text>
          <Button testID="tutorial-yes-button" icon="school" label="Да, показать" onPress={startTutorial} full />
          <Button testID="tutorial-no-button" variant="ghost" label="Нет, разберусь сам" onPress={endTutorial} full />
        </Animated.View>
      </View>
    );
  }

  const s = TUTORIAL_STEPS[step];
  const last = step === TUTORIAL_STEPS.length - 1;
  const pad = 6;
  const r = rect ? { x: Math.max(0, rect.x - pad), y: Math.max(0, rect.y - pad), w: Math.min(width, rect.w + pad * 2), h: rect.h + pad * 2 } : null;
  const below = r ? r.y + r.h + 220 < height : true;
  const cardPos = r ? (below ? { top: r.y + r.h + spacing.md } : { bottom: height - r.y + spacing.md }) : { top: height / 2 - 140 };
  const dim = c.backdrop;

  return (
    <View style={StyleSheet.absoluteFill} testID="tutorial-overlay">
      {r ? (
        <>
          <View style={[styles.dim, { backgroundColor: dim, top: 0, left: 0, right: 0, height: r.y }]} />
          <View style={[styles.dim, { backgroundColor: dim, top: r.y + r.h, left: 0, right: 0, bottom: 0 }]} />
          <View style={[styles.dim, { backgroundColor: dim, top: r.y, left: 0, width: r.x, height: r.h }]} />
          <View style={[styles.dim, { backgroundColor: dim, top: r.y, left: r.x + r.w, right: 0, height: r.h }]} />
          <View pointerEvents="none" style={[styles.spot, { left: r.x, top: r.y, width: r.w, height: r.h, borderColor: c.brandPrimary }]} testID="tutorial-spotlight" />
        </>
      ) : <View style={[StyleSheet.absoluteFill, { backgroundColor: dim }]} />}
      <Animated.View key={step} entering={FadeInDown.duration(220)} style={[styles.tip, cardPos, { backgroundColor: c.surface, borderColor: c.brandPrimary }]} testID="tutorial-card">
        <View style={styles.tipHead}>
          <View style={[styles.tipIcon, { backgroundColor: c.brandTertiary }]}><Icon name={s.icon} size={20} color={c.brandPrimary} /></View>
          <Text style={[styles.tipStep, { color: c.brandPrimary }]}>{step + 1} / {TUTORIAL_STEPS.length}</Text>
          <View style={{ flex: 1 }} />
          <Pressable testID="tutorial-skip-button" hitSlop={10} onPress={endTutorial}><Text style={[styles.skip, { color: c.muted }]}>Пропустить</Text></Pressable>
        </View>
        <Text style={[styles.tipTitle, { color: c.onSurface }]} testID="tutorial-title">{s.title}</Text>
        <Text style={[styles.tipText, { color: c.onSurfaceSecondary }]}>{s.text}</Text>
        <View style={styles.dots}>
          {TUTORIAL_STEPS.map((x, i) => <View key={x.id} style={[styles.dot, { backgroundColor: i === step ? c.brandPrimary : c.surfaceTertiary, width: i === step ? 18 : 6 }]} />)}
        </View>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          {step > 0 ? <Button testID="tutorial-back-button" style={{ flex: 1 }} variant="ghost" label="Назад" onPress={() => setStep(step - 1)} /> : null}
          <Button testID="tutorial-next-button" style={{ flex: 1.4 }} icon={last ? "check" : undefined} label={last ? "Начать" : "Далее"} onPress={() => (last ? endTutorial() : setStep(step + 1))} />
        </View>
      </Animated.View>
      <View style={{ height: insets.bottom }} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { position: "absolute", left: 0, top: 0, bottom: 0, width: "84%", maxWidth: 340, borderRightWidth: 1, paddingHorizontal: spacing.lg, borderTopRightRadius: 28, borderBottomRightRadius: 28 },
  panelHead: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.xl },
  brand: { fontFamily: fonts.display, fontSize: 18 },
  sub: { fontFamily: fonts.medium, fontSize: 12, marginTop: 2 },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  item: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 52, paddingHorizontal: spacing.sm, borderRadius: radius.md },
  itemIcon: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  itemText: { flex: 1, fontFamily: fonts.semibold, fontSize: 16 },
  center: { alignItems: "center", justifyContent: "center", padding: spacing.lg },
  askCard: { width: "100%", maxWidth: 420, borderRadius: 28, borderWidth: 1, padding: spacing.xl, alignItems: "center", gap: spacing.md },
  askTitle: { fontFamily: fonts.display, fontSize: 22, textAlign: "center" },
  askText: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, textAlign: "center", marginBottom: spacing.sm },
  dim: { position: "absolute" },
  spot: { position: "absolute", borderWidth: 2.5, borderRadius: 18 },
  tip: { position: "absolute", left: spacing.lg, right: spacing.lg, borderRadius: 22, borderWidth: 1.5, padding: spacing.lg, gap: spacing.sm },
  tipHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  tipIcon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  tipStep: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1 },
  skip: { fontFamily: fonts.semibold, fontSize: 13 },
  tipTitle: { fontFamily: fonts.display, fontSize: 18 },
  tipText: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  dots: { flexDirection: "row", gap: 4, marginVertical: spacing.xs },
  dot: { height: 6, borderRadius: 3 },
});

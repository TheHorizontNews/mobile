// Design tokens: 12 runtime themes (same keys as design_guidelines.json "color").
// Components use useTheme() / makeStyles(); the active theme is switched with setThemeId().
import { useMemo, useSyncExternalStore } from "react";
import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from "react-native";

export type ColorScheme = "light" | "dark";

type Palette = {
  surface: string; onSurface: string; surfaceSecondary: string; onSurfaceSecondary: string;
  surfaceTertiary: string; onSurfaceTertiary: string; brandPrimary: string; onBrandPrimary: string;
  brandSecondary: string; onBrandSecondary: string; muted: string;
};

function build(scheme: ColorScheme, p: Palette) {
  const dark = scheme === "dark";
  return {
    surface: p.surface,
    onSurface: p.onSurface,
    surfaceSecondary: p.surfaceSecondary,
    onSurfaceSecondary: p.onSurfaceSecondary,
    surfaceTertiary: p.surfaceTertiary,
    onSurfaceTertiary: p.onSurfaceTertiary,
    surfaceInverse: p.onSurface,
    onSurfaceInverse: p.surface,
    muted: p.muted,
    brand: p.brandPrimary,
    onBrand: p.onBrandPrimary,
    brandPrimary: p.brandPrimary,
    onBrandPrimary: p.onBrandPrimary,
    brandSecondary: p.brandSecondary,
    onBrandSecondary: p.onBrandSecondary,
    brandTertiary: p.brandPrimary + (dark ? "2E" : "1F"),
    onBrandTertiary: p.brandPrimary,
    success: dark ? "#00E676" : "#0E9F4E",
    onSuccess: dark ? "#00150A" : "#FFFFFF",
    successSoft: dark ? "#00E67626" : "#0E9F4E1A",
    warning: dark ? "#FFD60A" : "#C27803",
    onWarning: "#1A1300",
    warningSoft: dark ? "#FFD60A26" : "#C278031A",
    error: dark ? "#FF3D5E" : "#D7263D",
    onError: "#FFFFFF",
    errorSoft: dark ? "#FF3D5E26" : "#D7263D1A",
    info: dark ? "#4D9BFF" : "#1D63D8",
    onInfo: "#FFFFFF",
    heart: dark ? "#FF3D7F" : "#E0245E",
    border: p.surfaceTertiary,
    borderStrong: p.brandPrimary,
    divider: p.surfaceSecondary,
    backdrop: dark ? "#000000B3" : "#0000006B",
  };
}

export type ThemeColors = ReturnType<typeof build>;

export const THEME_LIST: { id: string; name: string; scheme: ColorScheme; colors: ThemeColors }[] = [
  { id: "cyber", name: "Кибер Неон", scheme: "dark", colors: build("dark", { surface: "#07080D", onSurface: "#FFFFFF", surfaceSecondary: "#12141F", onSurfaceSecondary: "#E6E8F2", surfaceTertiary: "#1E2233", onSurfaceTertiary: "#B0B3C6", brandPrimary: "#00E5FF", onBrandPrimary: "#001317", brandSecondary: "#FF2BD6", onBrandSecondary: "#FFFFFF", muted: "#7B819C" }) },
  { id: "obsidian", name: "Обсидиан", scheme: "dark", colors: build("dark", { surface: "#0B0B0B", onSurface: "#FFFFFF", surfaceSecondary: "#171717", onSurfaceSecondary: "#D4D4D4", surfaceTertiary: "#262626", onSurfaceTertiary: "#A3A3A3", brandPrimary: "#E8C04A", onBrandPrimary: "#140F00", brandSecondary: "#C0262D", onBrandSecondary: "#FFFFFF", muted: "#7A7A7A" }) },
  { id: "samurai", name: "Самурай", scheme: "dark", colors: build("dark", { surface: "#170F0E", onSurface: "#FFF5F0", surfaceSecondary: "#271A18", onSurfaceSecondary: "#E6D5D0", surfaceTertiary: "#3D2926", onSurfaceTertiary: "#C2B2AD", brandPrimary: "#FF3B4A", onBrandPrimary: "#FFFFFF", brandSecondary: "#F5DEB3", onBrandSecondary: "#2B1C1A", muted: "#8F7C77" }) },
  { id: "sapphire", name: "Сапфир", scheme: "dark", colors: build("dark", { surface: "#050B14", onSurface: "#F0F4FA", surfaceSecondary: "#0B1729", onSurfaceSecondary: "#D0DEF0", surfaceTertiary: "#13263F", onSurfaceTertiary: "#A1B9D6", brandPrimary: "#4C8DFF", onBrandPrimary: "#FFFFFF", brandSecondary: "#00C985", onBrandSecondary: "#001A10", muted: "#6F86A6" }) },
  { id: "synthwave", name: "Синтвейв", scheme: "dark", colors: build("dark", { surface: "#120626", onSurface: "#FFFFFF", surfaceSecondary: "#200B45", onSurfaceSecondary: "#E5D4FF", surfaceTertiary: "#34126A", onSurfaceTertiary: "#B89CED", brandPrimary: "#FF2E93", onBrandPrimary: "#FFFFFF", brandSecondary: "#FFA20A", onBrandSecondary: "#1A0E00", muted: "#8E75BF" }) },
  { id: "matcha", name: "Лесной Дзен", scheme: "dark", colors: build("dark", { surface: "#111813", onSurface: "#F1F8F3", surfaceSecondary: "#1C2820", onSurfaceSecondary: "#D3E2D7", surfaceTertiary: "#2B3C31", onSurfaceTertiary: "#A8BFAE", brandPrimary: "#5FD068", onBrandPrimary: "#04140A", brandSecondary: "#C5E063", onBrandSecondary: "#141A00", muted: "#7A917F" }) },
  { id: "light", name: "Чистый Свет", scheme: "light", colors: build("light", { surface: "#FFFFFF", onSurface: "#111111", surfaceSecondary: "#F4F4F5", onSurfaceSecondary: "#27272A", surfaceTertiary: "#E6E6E9", onSurfaceTertiary: "#52525B", brandPrimary: "#FF4D2E", onBrandPrimary: "#FFFFFF", brandSecondary: "#111111", onBrandSecondary: "#FFFFFF", muted: "#71717A" }) },
  { id: "paper", name: "Тёплая Бумага", scheme: "light", colors: build("light", { surface: "#FDF6E3", onSurface: "#3E342B", surfaceSecondary: "#F4E8D1", onSurfaceSecondary: "#4F4339", surfaceTertiary: "#E8D5B5", onSurfaceTertiary: "#6E5D4F", brandPrimary: "#C9620E", onBrandPrimary: "#FFFFFF", brandSecondary: "#8A3B1E", onBrandSecondary: "#FFFFFF", muted: "#8A7868" }) },
  { id: "mint", name: "Мятный Бриз", scheme: "light", colors: build("light", { surface: "#F0FFF6", onSurface: "#123A2A", surfaceSecondary: "#DDF5E7", onSurfaceSecondary: "#1F5A40", surfaceTertiary: "#C2EBD3", onSurfaceTertiary: "#2F7A55", brandPrimary: "#0E9F94", onBrandPrimary: "#FFFFFF", brandSecondary: "#FF7A59", onBrandSecondary: "#FFFFFF", muted: "#5C8A74" }) },
  { id: "sky", name: "Небесный Пастель", scheme: "light", colors: build("light", { surface: "#F1F8FF", onSurface: "#14304F", surfaceSecondary: "#DFEEFD", onSurfaceSecondary: "#22426A", surfaceTertiary: "#C4DEF7", onSurfaceTertiary: "#2C5F96", brandPrimary: "#1C8FE3", onBrandPrimary: "#FFFFFF", brandSecondary: "#FF8FB1", onBrandSecondary: "#3A0F1E", muted: "#5F7FA3" }) },
  { id: "lavender", name: "Лавандовый Туман", scheme: "light", colors: build("light", { surface: "#F6EEFF", onSurface: "#2D2152", surfaceSecondary: "#ECDDFD", onSurfaceSecondary: "#40306F", surfaceTertiary: "#DCC6FA", onSurfaceTertiary: "#553C9A", brandPrimary: "#7B4AE8", onBrandPrimary: "#FFFFFF", brandSecondary: "#FF6FB5", onBrandSecondary: "#FFFFFF", muted: "#7E6BA8" }) },
  { id: "sand", name: "Песочный Минимал", scheme: "light", colors: build("light", { surface: "#F6F3E6", onSurface: "#36302A", surfaceSecondary: "#ECE6D2", onSurfaceSecondary: "#4E463C", surfaceTertiary: "#DDD5BD", onSurfaceTertiary: "#6E6455", brandPrimary: "#8B6A42", onBrandPrimary: "#FFFFFF", brandSecondary: "#3F6E5A", onBrandSecondary: "#FFFFFF", muted: "#8A8070" }) },
];

// Item accent palette: fixed across themes on purpose (each task/reward keeps its identity color).
export const ACCENTS: Record<string, string> = {
  emerald: "#10D18A", cyan: "#14C8E8", indigo: "#6C7BFF", orange: "#FF8A1F", amber: "#FFB21A",
  red: "#FF3D5E", purple: "#B05CFF", blue: "#3B8BFF", pink: "#FF4FB0", lime: "#9AD61A",
};
export const accent = (key: string) => ACCENTS[key] || ACCENTS.emerald;

let currentId = "cyber";
const listeners = new Set<() => void>();
export function setThemeId(id: string) {
  if (!THEME_LIST.some((t) => t.id === id) || id === currentId) return;
  currentId = id;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const getId = () => currentId;

export const colors = THEME_LIST[0].colors;

export function useTheme(): { scheme: ColorScheme; colors: ThemeColors; id: string } {
  const id = useSyncExternalStore(subscribe, getId, getId);
  const theme = THEME_LIST.find((t) => t.id === id) || THEME_LIST[0];
  return { scheme: theme.scheme, colors: theme.colors, id };
}

type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };
export function makeStyles<T extends NamedStyles<T>>(
  factory: (colors: ThemeColors) => T & NamedStyles<any>,
): () => T {
  return function useStyles(): T {
    const { colors: c } = useTheme();
    return useMemo(() => StyleSheet.create(factory(c) as any) as T, [c]);
  };
}

export const fonts = {
  display: "Unbounded-ExtraBold",
  displaySemi: "Unbounded-SemiBold",
  regular: "Onest-Regular",
  medium: "Onest-Medium",
  semibold: "Onest-SemiBold",
  bold: "Onest-Bold",
};
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 };
export const radius = { sm: 6, md: 12, lg: 20, pill: 999 };

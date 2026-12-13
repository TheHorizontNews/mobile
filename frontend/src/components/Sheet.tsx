import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fonts, radius, spacing, useTheme } from "@/src/theme";

import { Icon } from "./Icon";

export function Sheet({ visible, title, eyebrow, onClose, children, footer, testID, dismissable = true }: {
  visible: boolean; title: string; eyebrow?: string; onClose: () => void; children: ReactNode; footer?: ReactNode; testID?: string; dismissable?: boolean;
}) {
  const close = dismissable ? onClose : () => undefined;
  const { colors: c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={close}>
      <View style={[styles.root, { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.lg }]}>
        <Animated.View entering={FadeIn.duration(180)} style={[StyleSheet.absoluteFill, { backgroundColor: c.backdrop }]}>
          <Pressable testID="sheet-backdrop" style={StyleSheet.absoluteFill} onPress={close} />
        </Animated.View>
        <Animated.View
          testID={testID}
          entering={FadeInDown.springify().damping(18).stiffness(200)}
          style={[styles.sheet, { backgroundColor: c.surface, borderColor: c.surfaceTertiary }]}
        >
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              {eyebrow ? <Text style={[styles.eyebrow, { color: c.brandPrimary }]}>{eyebrow}</Text> : null}
              <Text style={[styles.title, { color: c.onSurface }]} numberOfLines={2}>{title}</Text>
            </View>
            {dismissable ? (
              <Pressable testID="sheet-close-button" accessibilityLabel="Закрыть" onPress={onClose} style={[styles.close, { backgroundColor: c.surfaceSecondary }]}>
                <Icon name="close" size={20} color={c.onSurface} />
              </Pressable>
            ) : null}
          </View>
          <KeyboardAwareScrollView
            bottomOffset={footer ? 96 : 24}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.lg }}
            style={{ flexGrow: 0 }}
          >
            {children}
          </KeyboardAwareScrollView>
          {footer ? <View style={[styles.footer, { paddingBottom: spacing.lg, borderTopColor: c.surfaceSecondary }]}>{footer}</View> : null}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "center", paddingHorizontal: spacing.lg },
  sheet: { borderRadius: 28, borderWidth: 1, maxHeight: "100%", width: "100%", maxWidth: 560, alignSelf: "center", overflow: "hidden" },
  header: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md },
  eyebrow: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 2, marginBottom: 2 },
  title: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26 },
  close: { width: 40, height: 40, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, borderTopWidth: 1, gap: spacing.sm },
});

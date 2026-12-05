import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import Animated, { FadeIn, SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fonts, radius, spacing, useTheme } from "@/src/theme";

import { Icon } from "./Icon";

export function Sheet({ visible, title, eyebrow, onClose, children, footer, testID }: {
  visible: boolean; title: string; eyebrow?: string; onClose: () => void; children: ReactNode; footer?: ReactNode; testID?: string;
}) {
  const { colors: c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.root}>
        <Animated.View entering={FadeIn.duration(180)} style={[StyleSheet.absoluteFill, { backgroundColor: c.backdrop }]}>
          <Pressable testID="sheet-backdrop" style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>
        <Animated.View
          testID={testID}
          entering={SlideInDown.springify().damping(20).stiffness(180)}
          style={[styles.sheet, { backgroundColor: c.surface, borderColor: c.surfaceTertiary, marginTop: insets.top + spacing.xl }]}
        >
          <View style={[styles.handle, { backgroundColor: c.surfaceTertiary }]} />
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              {eyebrow ? <Text style={[styles.eyebrow, { color: c.brandPrimary }]}>{eyebrow}</Text> : null}
              <Text style={[styles.title, { color: c.onSurface }]} numberOfLines={2}>{title}</Text>
            </View>
            <Pressable testID="sheet-close-button" accessibilityLabel="Закрыть" onPress={onClose} style={[styles.close, { backgroundColor: c.surfaceSecondary }]}>
              <Icon name="close" size={20} color={c.onSurface} />
            </Pressable>
          </View>
          <KeyboardAwareScrollView
            bottomOffset={footer ? 96 : 24}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: footer ? spacing.lg : insets.bottom + spacing.lg }}
            style={{ flexGrow: 0 }}
          >
            {children}
          </KeyboardAwareScrollView>
          {footer ? <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md, borderTopColor: c.surfaceSecondary }]}>{footer}</View> : null}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderBottomWidth: 0, maxHeight: "92%", overflow: "hidden" },
  handle: { width: 44, height: 5, borderRadius: 3, alignSelf: "center", marginTop: spacing.sm },
  header: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.md },
  eyebrow: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 2, marginBottom: 2 },
  title: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26 },
  close: { width: 40, height: 40, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, borderTopWidth: 1, gap: spacing.sm },
});

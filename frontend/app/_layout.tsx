import { MaterialDesignIcons } from "@react-native-vector-icons/material-design-icons";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, LogBox, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/src/components/error-boundary";
import { MenuHost, TutorialHost } from "@/src/components/NavOverlays";
import { DayWatcher, GameOver, SheetHost, TimerWatcher, ToastHost } from "@/src/components/Overlays";
import { loadApp, useUi } from "@/src/core/store";
import { useTheme } from "@/src/theme";

LogBox.ignoreAllLogs(true);
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    "Unbounded-ExtraBold": require("../assets/fonts/Unbounded-ExtraBold.ttf"),
    "Unbounded-SemiBold": require("../assets/fonts/Unbounded-SemiBold.ttf"),
    "Onest-Regular": require("../assets/fonts/Onest-Regular.ttf"),
    "Onest-Medium": require("../assets/fonts/Onest-Medium.ttf"),
    "Onest-SemiBold": require("../assets/fonts/Onest-SemiBold.ttf"),
    "Onest-Bold": require("../assets/fonts/Onest-Bold.ttf"),
    // Prewarm the icon font so icons render immediately (Expo Go Android).
    MaterialDesignIcons: require("@react-native-vector-icons/material-design-icons/fonts/MaterialDesignIcons.ttf"),
  });
  const loaded = useUi((u) => u.loaded);
  const { colors: c, scheme } = useTheme();

  useEffect(() => { void loadApp(); }, []);
  const ready = (fontsLoaded || Boolean(fontError)) && loaded;
  useEffect(() => { if (ready) void SplashScreen.hideAsync().catch(() => undefined); }, [ready]);
  void MaterialDesignIcons;

  return (
    <GestureHandlerRootView style={[styles.root, { backgroundColor: c.surface }]}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <KeyboardProvider>
            <StatusBar style={scheme === "dark" ? "light" : "dark"} />
            {ready ? (
              <>
                <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.surface } }}>
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen name="calendar" options={{ animation: "slide_from_right" }} />
                </Stack>
                <TimerWatcher />
                <DayWatcher />
                <MenuHost />
                <TutorialHost />
                <SheetHost />
                <GameOver />
                <ToastHost />
              </>
            ) : (
              <View style={[styles.boot, { backgroundColor: c.surface }]} testID="boot-loading">
                <ActivityIndicator color={c.brandPrimary} size="large" />
              </View>
            )}
          </KeyboardProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  boot: { flex: 1, alignItems: "center", justifyContent: "center" },
});

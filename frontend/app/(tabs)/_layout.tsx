import { MaterialDesignIcons } from "@react-native-vector-icons/material-design-icons";
import { Tabs } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { Platform } from "react-native";

import { useApp } from "@/src/core/store";
import { usesNativeTabs } from "@/src/navigation";
import { fonts, useTheme } from "@/src/theme";

export default function TabsLayout() {
  const { colors: c } = useTheme();
  const unviewed = useApp((s) => s.unviewedAchievements);

  if (usesNativeTabs) {
    return (
      <NativeTabs tintColor={c.brandPrimary}>
        <NativeTabs.Trigger name="index">
          <NativeTabs.Trigger.Icon sf="checklist" />
          <NativeTabs.Trigger.Label>Квесты</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="shop">
          <NativeTabs.Trigger.Icon sf="bag.fill" />
          <NativeTabs.Trigger.Label>Лавка</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="goals">
          <NativeTabs.Trigger.Icon sf="trophy.fill" />
          <NativeTabs.Trigger.Label>Цели</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="settings">
          <NativeTabs.Trigger.Icon sf="gearshape.fill" />
          <NativeTabs.Trigger.Label>Система</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    );
  }

  type G = React.ComponentProps<typeof MaterialDesignIcons>["name"];
  const icon = (on: G, off: G) =>
    function TabIcon({ color, focused }: { color: any; focused: boolean }) {
      return <MaterialDesignIcons name={focused ? on : off} size={24} color={color} />;
    };

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.brandPrimary,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.surfaceSecondary, ...(Platform.OS === "web" ? { height: 64 } : {}) },
        tabBarItemStyle: { alignSelf: "center" },
        tabBarLabelStyle: { fontFamily: fonts.bold, fontSize: 11 },
        sceneStyle: { backgroundColor: c.surface },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Квесты", tabBarButtonTestID: "tab-quests", tabBarIcon: icon("sword-cross", "sword") }} />
      <Tabs.Screen name="shop" options={{ title: "Лавка", tabBarButtonTestID: "tab-shop", tabBarIcon: icon("shopping", "shopping-outline") }} />
      <Tabs.Screen name="goals" options={{ title: "Цели", tabBarButtonTestID: "tab-goals", tabBarIcon: icon("trophy", "trophy-outline"), tabBarBadge: unviewed > 0 ? unviewed : undefined, tabBarBadgeStyle: { backgroundColor: c.brandSecondary, color: c.onBrandSecondary } }} />
      <Tabs.Screen name="settings" options={{ title: "Система", tabBarButtonTestID: "tab-settings", tabBarIcon: icon("cog", "cog-outline") }} />
    </Tabs>
  );
}

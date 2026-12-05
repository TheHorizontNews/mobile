import * as Notifications from "expo-notifications";
import { Linking, Platform } from "react-native";

export type NotifyPermission = "granted" | "undetermined" | "denied" | "blocked" | "unsupported";

const supported = Platform.OS !== "web";
let configured = false;

function configure() {
  if (configured || !supported) return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
  });
  if (Platform.OS === "android") {
    void Notifications.setNotificationChannelAsync("focus-timer", {
      name: "Таймер фокуса",
      importance: Notifications.AndroidImportance.HIGH,
      sound: "default",
      vibrationPattern: [0, 300, 200, 300],
    }).catch(() => undefined);
  }
}

export async function getNotifyPermission(): Promise<NotifyPermission> {
  if (!supported) return "unsupported";
  try {
    configure();
    const res = await Notifications.getPermissionsAsync();
    if (res.granted) return "granted";
    if (res.status === "undetermined") return "undetermined";
    return res.canAskAgain ? "denied" : "blocked";
  } catch {
    return "unsupported";
  }
}

export async function requestNotifyPermission(): Promise<NotifyPermission> {
  if (!supported) return "unsupported";
  try {
    configure();
    const res = await Notifications.requestPermissionsAsync();
    if (res.granted) return "granted";
    return res.canAskAgain ? "denied" : "blocked";
  } catch {
    return "unsupported";
  }
}

export async function scheduleTimerEnd(seconds: number, title: string): Promise<string | null> {
  if (!supported || seconds < 1) return null;
  try {
    configure();
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return null;
    return await Notifications.scheduleNotificationAsync({
      content: { title: "Фокус завершён", body: `«${title}» — время вышло. Отметьте честный результат.`, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.round(seconds), channelId: "focus-timer" },
    });
  } catch {
    return null;
  }
}

export async function cancelScheduled(id?: string | null) {
  if (!supported || !id) return;
  try { await Notifications.cancelScheduledNotificationAsync(id); } catch { /* ignore */ }
}

export const openAppSettings = () => { void Linking.openSettings(); };

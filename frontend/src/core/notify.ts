import * as Notifications from "expo-notifications";
import { Linking, Platform } from "react-native";

import type { AlertType } from "./types";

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
    const base = { lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC };
    void Notifications.setNotificationChannelAsync("cw-alarm", {
      ...base, name: "Будильник фокуса", importance: Notifications.AndroidImportance.MAX, sound: "default", bypassDnd: true,
      enableVibrate: true, vibrationPattern: [0, 800, 400, 800, 400, 800],
      audioAttributes: { usage: Notifications.AndroidAudioUsage.ALARM, contentType: Notifications.AndroidAudioContentType.SONIFICATION },
    }).catch(() => undefined);
    void Notifications.setNotificationChannelAsync("cw-vibrate", {
      ...base, name: "Таймер: вибрация", importance: Notifications.AndroidImportance.HIGH, sound: null, enableVibrate: true, vibrationPattern: [0, 500, 300, 500],
    }).catch(() => undefined);
    void Notifications.setNotificationChannelAsync("cw-silent", {
      ...base, name: "Таймер: тихо", importance: Notifications.AndroidImportance.DEFAULT, sound: null, enableVibrate: false,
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

export async function scheduleTimerEnd(seconds: number, title: string, type: AlertType, repeat: boolean): Promise<string[]> {
  if (!supported || seconds < 1) return [];
  try {
    configure();
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return [];
    const offsets = type === "alarm" && repeat ? [0, 60, 120] : [0];
    const ids: string[] = [];
    for (const [i, off] of offsets.entries()) {
      ids.push(await Notifications.scheduleNotificationAsync({
        content: {
          title: i === 0 ? "Фокус завершён" : "Напоминание: фокус завершён",
          body: `«${title}» — время вышло. Откройте Corewager и оцените результат.`,
          sound: type === "alarm" ? "default" : false,
          priority: type === "silent" ? Notifications.AndroidNotificationPriority.DEFAULT : Notifications.AndroidNotificationPriority.MAX,
          interruptionLevel: type === "silent" ? "passive" : "timeSensitive",
          vibrate: type === "silent" ? undefined : [0, 800, 400, 800],
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.round(seconds + off), channelId: `cw-${type}` },
      }));
    }
    return ids;
  } catch {
    return [];
  }
}

export async function cancelScheduled(ids?: string[] | null) {
  if (!supported || !ids?.length) return;
  for (const id of ids) { try { await Notifications.cancelScheduledNotificationAsync(id); } catch { /* ignore */ } }
}

export const openAppSettings = () => { void Linking.openSettings(); };

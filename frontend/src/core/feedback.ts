import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

const SOURCES = {
  bowl: require("../../assets/sounds/bowl.wav"),
  chime: require("../../assets/sounds/chime.wav"),
  birds: require("../../assets/sounds/birds.wav"),
  arcade: require("../../assets/sounds/arcade.wav"),
  complete: require("../../assets/sounds/complete.wav"),
  buy: require("../../assets/sounds/buy.wav"),
  penalty: require("../../assets/sounds/penalty.wav"),
  achievement: require("../../assets/sounds/achievement.wav"),
};
export type SoundId = keyof typeof SOURCES;

const players: Partial<Record<SoundId, AudioPlayer>> = {};
let modeSet = false;
let prefs = { soundOn: true, hapticsOn: true, volume: 80 };

export function setFeedbackPrefs(next: { soundOn: boolean; hapticsOn: boolean; volume: number }) {
  prefs = next;
}

export function playSound(id: SoundId, force = false) {
  if (!prefs.soundOn && !force) return;
  try {
    if (!modeSet) { modeSet = true; void setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined); }
    let player = players[id];
    if (!player) { player = createAudioPlayer(SOURCES[id]); players[id] = player; }
    player.volume = Math.max(0, Math.min(1, prefs.volume / 100));
    void player.seekTo(0);
    player.play();
  } catch {
    // Sound is optional.
  }
}

type HapticKind = "light" | "medium" | "success" | "warning" | "error" | "select";
export function haptic(kind: HapticKind = "light") {
  if (!prefs.hapticsOn || Platform.OS === "web") return;
  try {
    if (kind === "light") void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    else if (kind === "medium") void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    else if (kind === "select") void Haptics.selectionAsync();
    else if (kind === "success") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (kind === "warning") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    else void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } catch {
    // Haptics are optional.
  }
}

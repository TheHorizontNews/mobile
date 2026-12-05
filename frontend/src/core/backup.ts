import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";

import type { AppState } from "./types";

export async function exportBackup(state: AppState): Promise<string> {
  const json = JSON.stringify({ ...state, undoStack: [], redoStack: [] }, null, 2);
  const name = `respect-backup-${new Date().toISOString().slice(0, 10)}.json`;
  if (Platform.OS === "web") {
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
    return "Файл резервной копии скачан";
  }
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(json);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: "application/json", dialogTitle: "Резервная копия Системы Респекта" });
    return "Резервная копия готова";
  }
  return "Обмен файлами недоступен на этом устройстве";
}

export async function pickBackup(): Promise<unknown | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ["application/json", "text/plain", "*/*"], copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.[0]) return null;
  const asset = res.assets[0];
  const text = Platform.OS === "web" ? await (await fetch(asset.uri)).text() : await new File(asset.uri).text();
  return JSON.parse(text);
}

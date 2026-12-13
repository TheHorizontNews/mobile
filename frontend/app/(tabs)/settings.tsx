import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/src/components/Icon";
import { RpgHeader } from "@/src/components/RpgHeader";
import { Button, SectionTitle, Segmented, Toggle } from "@/src/components/ui";
import { exportBackup, pickBackup } from "@/src/core/backup";
import { ALERT_TYPES, MELODIES } from "@/src/core/data";
import { playSound, type SoundId } from "@/src/core/feedback";
import { getNotifyPermission, openAppSettings, requestNotifyPermission, type NotifyPermission } from "@/src/core/notify";
import { getState, importState, setAlarmSettings, setDifficulty, setTheme, showToast, startTutorial, useApp, useUi } from "@/src/core/store";
import type { AlertType } from "@/src/core/types";
import { router } from "expo-router";
import { usesNativeTabs } from "@/src/navigation";
import { fonts, makeStyles, radius, spacing, THEME_LIST, useTheme } from "@/src/theme";

export default function SettingsScreen() {
  const st = useStyles();
  const { colors: c, id: themeId } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;
  const saveStatus = useUi((u) => u.saveStatus);
  const difficulty = useApp((s) => s.difficulty);
  const alarm = useApp((s) => s.alarmSettings);
  const [perm, setPerm] = useState<NotifyPermission>("undetermined");
  useFocusEffect(useCallback(() => { void getNotifyPermission().then(setPerm); }, []));

  const saveText = { saved: "Прогресс сохранён", saving: "Сохраняю изменения", error: "Ошибка сохранения", loading: "Загрузка" }[saveStatus];
  const saveColor = { saved: c.success, saving: c.warning, error: c.error, loading: c.muted }[saveStatus];

  const doImport = async () => {
    try {
      const data = await pickBackup();
      if (data) importState(data);
    } catch { showToast("Файл резервной копии повреждён", "bad"); }
  };
  const doExport = async () => {
    try { showToast(await exportBackup(getState()), "good"); } catch { showToast("Не удалось создать файл", "bad"); }
  };

  return (
    <View style={st.screen} testID="settings-screen">
      <RpgHeader />
      <ScrollView contentContainerStyle={[st.content, { paddingBottom: bottomChrome + spacing.xl }]} showsVerticalScrollIndicator={false}>
        <SectionTitle eyebrow="СИСТЕМА" title="Настройки" />

        <View style={st.card} testID="save-status">
          <View style={[st.dot, { backgroundColor: saveColor }]} />
          <View style={{ flex: 1 }}>
            <Text style={st.cardTitle} testID="save-status-text">{saveText}</Text>
            <Text style={st.cardText}>Два независимых слоя хранения на устройстве · автосохранение при каждом изменении</Text>
          </View>
          <Icon name="cloud" size={22} color={saveColor} />
        </View>

        <Text style={st.h}>Режим сердец</Text>
        <Segmented testID="difficulty-segment" value={difficulty} onChange={setDifficulty} options={[{ id: "resilience", label: "Устойчивость" }, { id: "hardcore", label: "Хардкор" }]} />
        <Text style={st.note}>{difficulty === "hardcore" ? "При потере всех сердец — Game Over: очки, уровень и инвентарь сгорают, монументы остаются." : "При потере всех сердец вы поднимаетесь с одним, долг списывается, серия сбрасывается."} Каждые 3 успешных дня подряд возвращают сердце.</Text>

        <Text style={st.h}>Тема</Text>
        <View style={st.themes}>
          {THEME_LIST.map((t) => {
            const active = t.id === themeId;
            return (
              <View key={t.id} style={st.themeCell}>
                <Pressable testID={`theme-${t.id}`} onPress={() => setTheme(t.id)} style={[st.theme, { backgroundColor: t.colors.surface, borderColor: active ? c.brandPrimary : t.colors.surfaceTertiary, borderWidth: active ? 2.5 : 1 }]}>
                  <View style={st.swatches}>
                    <View style={[st.sw, { backgroundColor: t.colors.brandPrimary }]} />
                    <View style={[st.sw, { backgroundColor: t.colors.brandSecondary }]} />
                    <View style={[st.sw, { backgroundColor: t.colors.surfaceTertiary }]} />
                  </View>
                  <Text style={[st.themeName, { color: t.colors.onSurface }]} numberOfLines={1}>{t.name}</Text>
                  {active ? <View style={[st.themeCheck, { backgroundColor: c.brandPrimary }]}><Icon name="check" size={12} color={c.onBrandPrimary} /></View> : null}
                </Pressable>
              </View>
            );
          })}
        </View>

        <Text style={st.h}>Будильник таймера</Text>
        {MELODIES.map((m) => {
          const active = alarm.melodyId === m.id;
          return (
            <Pressable key={m.id} testID={`melody-${m.id}`} onPress={() => { setAlarmSettings({ melodyId: m.id }); playSound(m.id as SoundId, true); }} style={[st.melody, active && { borderColor: c.brandPrimary, backgroundColor: c.brandTertiary }]}>
              <Icon name="music" size={20} color={active ? c.brandPrimary : c.muted} />
              <View style={{ flex: 1 }}>
                <Text style={st.cardTitle}>{m.name}</Text>
                <Text style={st.cardText}>{m.desc}</Text>
              </View>
              <Icon name={active ? "check" : "play"} size={18} color={active ? c.brandPrimary : c.muted} />
            </Pressable>
          );
        })}
        <Text style={st.h}>Тип сигнала</Text>
        {ALERT_TYPES.map((a) => {
          const active = alarm.alertType === a.id;
          return (
            <Pressable key={a.id} testID={`alert-type-${a.id}`} onPress={() => setAlarmSettings({ alertType: a.id as AlertType })} style={[st.melody, active && { borderColor: c.brandPrimary, backgroundColor: c.brandTertiary }]}>
              <Icon name={a.icon} size={20} color={active ? c.brandPrimary : c.muted} />
              <View style={{ flex: 1 }}>
                <Text style={st.cardTitle}>{a.name}</Text>
                <Text style={st.cardText}>{a.desc}</Text>
              </View>
              {active ? <Icon name="check" size={18} color={c.brandPrimary} /> : null}
            </Pressable>
          );
        })}
        {alarm.alertType === "alarm" ? <Toggle testID="repeat-alarm-toggle" label="Повторять сигнал" hint="Ещё 2 напоминания с интервалом в минуту" value={alarm.repeatAlarm} onChange={(v) => setAlarmSettings({ repeatAlarm: v })} /> : null}
        <Text style={st.note}>Будильник использует отдельный канал уведомлений с приоритетом «будильник» и работает на заблокированном экране. В режиме «Не беспокоить» разрешите Corewager в настройках телефона.</Text>
        <View style={{ height: spacing.md }} />
        <View style={st.volume}>
          <Icon name="volume" size={20} color={c.onSurfaceSecondary} />
          <Text style={[st.cardTitle, { flex: 1 }]}>Громкость</Text>
          {[40, 60, 80, 100].map((v) => (
            <Pressable key={v} testID={`volume-${v}`} onPress={() => setAlarmSettings({ volume: v })} style={[st.volBtn, alarm.volume === v && { backgroundColor: c.brandPrimary }]}>
              <Text style={[st.volText, alarm.volume === v && { color: c.onBrandPrimary }]}>{v}</Text>
            </Pressable>
          ))}
        </View>
        <View style={st.notify} testID="notify-permission">
          <Icon name="bell" size={20} color={perm === "granted" ? c.success : c.warning} />
          <Text style={[st.cardText, { flex: 1 }]}>
            {perm === "granted" ? "Уведомления включены: вы узнаете о конце фокуса, даже если приложение свёрнуто." : perm === "unsupported" ? "Системные уведомления доступны в мобильном приложении." : "Разрешите уведомления, чтобы получать сигнал о конце фокуса в фоне."}
          </Text>
          {perm === "undetermined" || perm === "denied" ? <Button testID="notify-allow-button" small variant="soft" label="Разрешить" onPress={() => void requestNotifyPermission().then(setPerm)} /> : null}
          {perm === "blocked" ? <Button testID="notify-settings-button" small variant="soft" label="Настройки" onPress={openAppSettings} /> : null}
        </View>

        <Text style={st.h}>Отклик</Text>
        <Toggle testID="sound-toggle" label="Звуки действий" hint="Выполнение, покупка, штраф, монумент" value={alarm.soundOn} onChange={(v) => setAlarmSettings({ soundOn: v })} />
        <Toggle testID="haptics-toggle" label="Вибрация" hint="Тактильный отклик на нажатия" value={alarm.hapticsOn} onChange={(v) => setAlarmSettings({ hapticsOn: v })} />

        <Text style={st.h}>Обучение</Text>
        <Button testID="restart-tutorial-button" variant="ghost" icon="school" label="Пройти обучение заново" onPress={() => { router.navigate("/"); setTimeout(startTutorial, 350); }} full />

        <Text style={st.h}>Данные</Text>
        <View style={{ gap: spacing.sm }}>
          <Button testID="export-backup-button" variant="ghost" icon="export" label="Сохранить резервную копию" onPress={() => void doExport()} full />
          <Button testID="import-backup-button" variant="ghost" icon="import" label="Загрузить из JSON" onPress={() => void doImport()} full />
        </View>
        <Text style={st.note}>Совместимо с файлами из веб-версии (ключ respect_system_v3_rpg).</Text>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.surface },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  card: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.surfaceTertiary },
  dot: { width: 12, height: 12, borderRadius: 6 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 15, color: c.onSurface },
  cardText: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: c.muted, marginTop: 2 },
  h: { fontFamily: fonts.displaySemi, fontSize: 15, color: c.onSurface, marginTop: spacing.xl, marginBottom: spacing.md },
  note: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: c.muted, marginTop: spacing.sm },
  themes: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -spacing.xs },
  themeCell: { width: "50%", padding: spacing.xs },
  theme: { height: 76, borderRadius: radius.md, padding: spacing.md, justifyContent: "space-between" },
  swatches: { flexDirection: "row", gap: 6 },
  sw: { width: 18, height: 18, borderRadius: 9 },
  themeName: { fontFamily: fonts.semibold, fontSize: 13 },
  themeCheck: { position: "absolute", right: 8, top: 8, width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  melody: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.md, borderWidth: 1.5, borderColor: c.surfaceTertiary, backgroundColor: c.surfaceSecondary, marginBottom: spacing.sm },
  volume: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: c.surfaceSecondary, marginBottom: spacing.sm },
  volBtn: { width: 44, height: 36, borderRadius: radius.pill, backgroundColor: c.surfaceTertiary, alignItems: "center", justifyContent: "center" },
  volText: { fontFamily: fonts.bold, fontSize: 12, color: c.onSurfaceSecondary },
  notify: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: c.surfaceSecondary },
}));

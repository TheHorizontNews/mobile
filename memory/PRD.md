# Система Респекта — Mobile (Expo)

## Original problem
"вот наша первая версия мобильного приложения нам нужно её улучшить и сделать реально мобилным приложением. сохраняя логику и интент" — port of the React/Vite PWA (v5 alpha) to a native Expo app.

## User choices
- Progress only on the phone (no login, no backend); JSON backup export/import
- When the focus timer ends: a system notification with sound
- All 12 themes
- Added: haptics + action sounds, drag-to-reorder tasks, Game Over screen for Hardcore, creating your own rewards and piggy goals
- A brighter, more modern and more distinctive UI

## Architecture
- Expo Router with 4 tabs: Квесты / Лавка (Магазин+Инвентарь) / Цели (Копилка+Монументы) / Система. NativeTabs on iOS 26+, classic Tabs everywhere else
- `src/core/store.ts`: one external store (useSyncExternalStore) holding all game logic (it ports the original reducer). It also has undo/redo and debounced autosave to 2 storage keys, flushed when the app goes to the background
- `src/core/notify.ts` (expo-notifications local scheduling), `feedback.ts` (expo-audio + expo-haptics), `backup.ts` (expo-file-system/sharing/document-picker)
- `src/theme.ts`: the 12 themes, switched at runtime. Fonts: Unbounded (display) and Onest (text), both with Cyrillic. Icons: MaterialDesignIcons
- Sheets are RN Modals with KeyboardAwareScrollView

## Implemented (Dec 2026)
- Tasks and penalties, tiers, mandatory minimum, boss tasks, steps, filters, drag reorder, editor with delete
- Honest timer: real elapsed time, exact pause/resume, the timer survives an app restart, auto-finish, a local notification, 4 alarm melodies, 2-minute scout
- Hearts and hearts modes: Устойчивость lets you get back up with 1 heart. Хардкор ends in Game Over and a restart. A freeze item, and a heart restored every 3 days in a row
- Day summary sheet, a journal with undo/redo, and a base-camp notice after 48h away
- Shop (create/edit/delete rewards), inventory, piggy goals (create/edit/delete, refund on delete)
- 11 achievements (3 hidden); settings for theme, mode, melody, volume, sound, haptics and notification permission; backup

- Dec 2026 fixes: visible «Новая задача» button on Quests; sheets now centered dialogs (no hidden buttons under Android nav bar); readable task cards (full title/desc, bottom action row)
- Dec 2026 v2 (Corewager): rename + logo/icon/splash; powerups removed; quality review popup (100%/half/0 + comment) after every completion; alarm-type notifications (alarm/vibrate/silent + repeat, Android alarm channel); hourly timer resumes from accumulated minutes; penalties section always below tasks; editable penalty cost; random shop gift on level up; first-open tutorial with spotlight; burger menu; calendar + date strip + dated tasks; automatic day close at local midnight (calendar record, no -5), missed-tasks popup next open; heart lost only at midnight if balance < 0 (per day); timer cancel; presets 30 min

## Backlog
- P1: category constructor; vows (обеты) and bestiary from the legacy v4
- P2: home-screen widget for the timer; weekly statistics charts

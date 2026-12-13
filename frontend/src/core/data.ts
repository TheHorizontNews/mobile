import type { Achievement, AppState } from "./types";

export const EARN_TIERS: Record<string, { name: string; points: number; xp: number; hourly?: boolean; boss?: boolean }> = {
  tier_1: { name: "Бытовая / мелкая", points: 1, xp: 15 },
  tier_2: { name: "Базовая / средняя", points: 2, xp: 30 },
  tier_3: { name: "Фокус 60 минут", points: 3, xp: 50, hourly: true },
  tier_4: { name: "Тяжёлая", points: 4, xp: 70 },
  tier_5: { name: "Экстра-сложная", points: 5, xp: 85 },
  tier_boss: { name: "Босс-задача", points: 8, xp: 140, boss: true },
};

export const PENALTY_TIERS: Record<string, { name: string; points: number; xp: number }> = {
  pen_1: { name: "Мелкий срыв", points: 1, xp: 10 },
  pen_2: { name: "Импульсивный срыв", points: 2, xp: 25 },
  pen_3: { name: "Серьёзный срыв", points: 3, xp: 40 },
  pen_5: { name: "Долг без ресурса", points: 5, xp: 70 },
  pen_8: { name: "Крупный провал", points: 8, xp: 110 },
};

export const MELODIES = [
  { id: "bowl", name: "Поющая чаша", desc: "Мягкий долгий резонанс" },
  { id: "chime", name: "Колокольчики", desc: "Три светлые ноты" },
  { id: "birds", name: "Утренние птицы", desc: "Трели на рассвете" },
  { id: "arcade", name: "Аркада", desc: "Победный 8-бит арпеджио" },
];

export const ICON_OPTIONS = [
  "bolt", "briefcase", "brain", "sword", "dumbbell", "home", "book", "run", "water", "meditation",
  "music", "bike", "flower", "gamepad", "screen", "coffee", "ticket", "gift", "headphones", "trophy",
  "piggy", "target", "fire", "alert", "snow", "airplane",
];
export const COLOR_OPTIONS = ["emerald", "cyan", "indigo", "orange", "amber", "red", "purple", "blue", "pink", "lime"];

export const ACHIEVEMENTS: Omit<Achievement, "unlocked" | "unlockedAt">[] = [
  { id: "ach_first", title: "Первый шаг", desc: "Выполнить первую задачу", icon: "sparkles" },
  { id: "ach_focus60", title: "Час чистого фокуса", desc: "Завершить 60 минут фокуса", icon: "clock" },
  { id: "ach_lvl3", title: "Адепт дисциплины", desc: "Достичь 3 уровня", icon: "bolt" },
  { id: "ach_piggy", title: "Мастер копилки", desc: "Собрать цель на 100%", icon: "piggy" },
  { id: "ach_streak3", title: "Три дня подряд", desc: "Серия из 3 успешных дней", icon: "fire" },
  { id: "ach_boss", title: "Победитель босса", desc: "Закрыть босс-задачу", icon: "sword" },
  { id: "ach_rest", title: "Честный отдых", desc: "Использовать купленную награду", icon: "coffee" },
  { id: "ach_creator", title: "Архитектор", desc: "Создать свою задачу, награду или цель", icon: "target" },
  { id: "ach_return", title: "Возвращение", desc: "Вернуться после долгой паузы", icon: "shield", hidden: true },
  { id: "ach_scout", title: "Первый контакт", desc: "Завершить разведку задачи", icon: "compass", hidden: true },
  { id: "ach_survivor", title: "На последнем сердце", desc: "Выжить с одним сердцем", icon: "heart", hidden: true },
];

export function createDefaultState(): AppState {
  return {
    version: 5,
    points: 0,
    level: 1,
    xp: 0,
    hearts: 3,
    maxHearts: 3,
    streak: 0,
    bestStreak: 0,
    dayCount: 1,
    theme: "cyber",
    difficulty: "resilience",
    gameOver: false,
    lastActiveTimestamp: Date.now(),
    unviewedAchievements: 0,
    activeTimer: null,
    currentDate: dateKey(),
    timezone: currentTimezone(),
    days: {},
    tutorialSeen: false,
    pendingDayReport: null,
    alarmSettings: { melodyId: "bowl", volume: 80, defaultTimerOn: false, defaultAlarmOn: true, soundOn: true, hapticsOn: true, alertType: "alarm", repeatAlarm: true },
    stats: {
      totalEarnedPoints: 0, totalTasksCompleted: 0, timers60Completed: 0,
      conscienceChecksDone: 0, piggyGoalsCompleted: 0, bossTasksCompleted: 0,
      invHoursSpent: 0, customItemsCreated: 0, survivedAt1Heart: false,
      recoveredFrom1Heart: false, gameOvers: 0,
    },
    categories: [
      { id: "cat_work", name: "Работа и обучение" },
      { id: "cat_sport", name: "Спорт и здоровье" },
      { id: "cat_routine", name: "Быт и проекты" },
      { id: "cat_penalty", name: "Штрафы и срывы" },
    ],
    tasks: [
      { id: "t_work", categoryId: "cat_work", kind: "earn", tierId: "tier_3", title: "Глубокая работа / Карьера", desc: "Один блок сфокусированной работы", points: 3, xp: 50, hourly: true, mandatory: true, doneToday: false, accumulatedMins: 0, subtasks: [{ id: "s1", text: "Убрать отвлечения", done: false }, { id: "s2", text: "Сформулировать результат сессии", done: false }], icon: "briefcase", color: "emerald" },
      { id: "t_study", categoryId: "cat_work", kind: "earn", tierId: "tier_3", title: "Обучение и развитие навыка", desc: "Учёба, книга или практика", points: 3, xp: 50, hourly: true, mandatory: true, doneToday: false, accumulatedMins: 0, subtasks: [], icon: "brain", color: "cyan" },
      { id: "t_hard", categoryId: "cat_work", kind: "earn", tierId: "tier_5", title: "Сложный проект / Тяжёлый вызов", desc: "Закрыть самую трудную задачу дня", points: 5, xp: 85, mandatory: false, doneToday: false, accumulatedMins: 0, subtasks: [], icon: "sword", color: "indigo" },
      { id: "t_gym", categoryId: "cat_sport", kind: "earn", tierId: "tier_3", title: "Силовая тренировка / Спорт", desc: "Полноценная тренировка", points: 3, xp: 50, doneToday: false, subtasks: [], icon: "dumbbell", color: "emerald" },
      { id: "t_cardio", categoryId: "cat_sport", kind: "earn", tierId: "tier_2", title: "Кардио / Активная прогулка", desc: "Движение от 40 минут", points: 2, xp: 30, mandatory: true, doneToday: false, subtasks: [], icon: "bolt", color: "orange" },
      { id: "t_home", categoryId: "cat_routine", kind: "earn", tierId: "tier_1", title: "Бытовой порядок и дом", desc: "Одно завершённое домашнее дело", points: 1, xp: 15, doneToday: false, subtasks: [], icon: "home", color: "amber" },
      { id: "p_scroll", categoryId: "cat_penalty", kind: "penalty", tierId: "pen_2", title: "Импульсивный запуск соцсетей", desc: "Лента без купленного часа отдыха", points: 2, xp: 25, subtasks: [], icon: "alert", color: "red" },
      { id: "p_game", categoryId: "cat_penalty", kind: "penalty", tierId: "pen_5", title: "Час игр без билета", desc: "Игра в долг без заработанного ресурса", points: 5, xp: 70, subtasks: [], icon: "gamepad", color: "red" },
    ],
    inventory: [
      { id: "inv_game", kind: "inv_hourly", title: "Час видеоигр", desc: "Оплаченный час отдыха", cost: 5, count: 0, unit: "ч.", icon: "gamepad", color: "purple" },
      { id: "inv_media", kind: "inv_hourly", title: "Час контента", desc: "YouTube, соцсети или сериал", cost: 3, count: 0, unit: "ч.", icon: "screen", color: "cyan" },
      { id: "inv_chill", kind: "inv_hourly", title: "Час хобби", desc: "Отдых без чувства вины", cost: 2, count: 0, unit: "ч.", icon: "coffee", color: "emerald" },
      { id: "inv_cinema", kind: "inv_ticket", title: "Вечер кино", desc: "Разовый билет на фильм", cost: 6, count: 0, unit: "билет", icon: "ticket", color: "amber" },
      { id: "inv_freeze", kind: "inv_ticket", isFreeze: true, title: "Заморозка дня", desc: "Защищает серию и сердца при провале дня", cost: 12, count: 0, unit: "шт.", icon: "snow", color: "blue" },
    ],
    piggyBank: [
      { id: "pig_dayoff", title: "Полный день отдыха", desc: "Выходной без обязательных задач", targetCost: 20, savedPoints: 0, icon: "coffee", color: "amber" },
      { id: "pig_wish", title: "Крупная покупка", desc: "Награда за большую цель", targetCost: 35, savedPoints: 0, icon: "trophy", color: "purple" },
    ],
    achievements: ACHIEVEMENTS.map((a) => ({ ...a, unlocked: false, unlockedAt: null })),
    history: [], undoStack: [], redoStack: [],
  };
}

export const ALERT_TYPES = [
  { id: "alarm", name: "Будильник", desc: "Громкий сигнал и вибрация, даже на заблокированном экране и в режиме сна", icon: "bell" },
  { id: "vibrate", name: "Только вибрация", desc: "Без звука, телефон вибрирует", icon: "vibrate" },
  { id: "silent", name: "Тихое уведомление", desc: "Просто сообщение в шторке", icon: "bellOff" },
] as const;

export const QUALITY = [
  { id: "full", label: "Да, на 100%", desc: "Все очки и XP", factor: 1, icon: "check" },
  { id: "partial", label: "Частично", desc: "Половина очков", factor: 0.5, icon: "half" },
  { id: "none", label: "Не сделано", desc: "Без начисления", factor: 0, icon: "close" },
] as const;

const pad = (n: number) => String(n).padStart(2, "0");
export const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseKey = (k: string) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
export const addDays = (k: string, n: number) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dateKey(d); };
export function currentTimezone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "local"; } catch { return "local"; } }
const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
export const MONTHS_NOM = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
export const WEEKDAYS = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
export const humanDate = (k: string) => { const d = parseKey(k); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
export const tasksForDate = <T extends { date?: string }>(tasks: T[], key: string) => tasks.filter((t) => !t.date || t.date === key);

export const requiredXp = (level: number) => Math.round(100 * Math.pow(level, 1.35));

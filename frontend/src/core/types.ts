export type TaskKind = "earn" | "penalty";
export type SaveStatus = "loading" | "saving" | "saved" | "error";

export interface Subtask { id: string; text: string; done: boolean }
export interface Category { id: string; name: string }
export interface Task {
  id: string;
  categoryId: string;
  kind: TaskKind;
  tierId: string;
  title: string;
  desc: string;
  points: number;
  xp: number;
  hourly?: boolean;
  boss?: boolean;
  mandatory?: boolean;
  doneToday?: boolean;
  bossDoneToday?: boolean;
  accumulatedMins?: number;
  pausedRemSec?: number;
  pausedElapsedSec?: number;
  subtasks: Subtask[];
  icon: string;
  color: string;
}

export interface InventoryItem {
  id: string;
  kind: "inv_hourly" | "inv_ticket";
  title: string;
  desc: string;
  cost: number;
  count: number;
  unit: string;
  icon: string;
  color: string;
  isFreeze?: boolean;
  fromPiggyId?: string;
  hiddenInShop?: boolean;
}

export interface PiggyGoal {
  id: string;
  title: string;
  desc: string;
  targetCost: number;
  savedPoints: number;
  lastDeposit?: number;
  icon: string;
  color: string;
}

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  icon: string;
  hidden?: boolean;
  unlocked: boolean;
  unlockedAt: string | null;
}

export interface HistoryEntry { id: string; text: string; deltaPts: number; deltaXp: number; at: string }

export interface Stats {
  totalEarnedPoints: number;
  totalTasksCompleted: number;
  timers60Completed: number;
  conscienceChecksDone: number;
  piggyGoalsCompleted: number;
  bossTasksCompleted: number;
  invHoursSpent: number;
  customItemsCreated: number;
  survivedAt1Heart: boolean;
  recoveredFrom1Heart: boolean;
  gameOvers?: number;
}

export interface TimerSession {
  taskId: string;
  title: string;
  running: boolean;
  startedAt: number | null;
  totalSec: number;
  elapsedSec: number;
  alarmEnabled: boolean;
  scout: boolean;
  notificationId?: string | null;
}

type SnapshotKeys = "bestStreak" | "dayCount" | "points" | "level" | "xp" | "hearts" | "streak" | "tasks" | "inventory" | "piggyBank" | "stats" | "history" | "gameOver";
export interface Snapshot { label: string; state: Pick<AppState, SnapshotKeys> }

export interface AppState {
  version: 5;
  points: number;
  level: number;
  xp: number;
  hearts: number;
  maxHearts: number;
  streak: number;
  bestStreak: number;
  dayCount: number;
  theme: string;
  difficulty: "resilience" | "hardcore";
  gameOver: boolean;
  lastActiveTimestamp: number;
  unviewedAchievements: number;
  categories: Category[];
  tasks: Task[];
  inventory: InventoryItem[];
  piggyBank: PiggyGoal[];
  achievements: Achievement[];
  stats: Stats;
  history: HistoryEntry[];
  undoStack: Snapshot[];
  redoStack: Snapshot[];
  activeTimer: TimerSession | null;
  alarmSettings: { melodyId: string; volume: number; defaultTimerOn: boolean; defaultAlarmOn: boolean; soundOn: boolean; hapticsOn: boolean };
}

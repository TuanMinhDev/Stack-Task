import type { UserSummary } from './dto';

export interface WorkloadRow {
  user: UserSummary;
  openTasks: number;
  overdueTasks: number;
  estimateMinutes: number;
  completedTasks: number;
}

export interface WorkspaceReport {
  days: { date: string; completed: number; created: number }[];
  completed: number;
  onTimeRate: number | null;
  overdue: number;
  open: number;
  workload: WorkloadRow[];
}

export interface PersonalReport {
  days: { date: string; completed: number; focusSeconds: number }[];
  streak: number;
  bestStreak: number;
  onTimeRate: number | null;
  focusSeconds: number;
  estimates: { taskId: string; title: string; estimateMinutes: number; actualMinutes: number }[];
  estimateRatio: number | null;
}

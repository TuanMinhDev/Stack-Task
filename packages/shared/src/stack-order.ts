import { daysBetween } from './dates';
import type { Priority, StatusCategory } from './enums';

export interface StackCandidate {
  id: string;
  priority: Priority;
  dueDate: string | null;
  dueTime: string | null;
  statusCategory: StatusCategory;
  blockedBy: { isDone: boolean }[];
  blocks: { isDone: boolean }[];
}

export type StackReason =
  'OVERDUE' | 'DUE_TODAY' | 'BLOCKING' | 'PRIORITY' | 'DUE_SOON' | 'BLOCKED';

const PRIORITY_SCORE: Record<Priority, number> = { URGENT: 40, HIGH: 24, NORMAL: 10, LOW: 0 };

export function isBlocked(task: Pick<StackCandidate, 'blockedBy'>): boolean {
  return task.blockedBy.some((blocker) => !blocker.isDone);
}

function waitingCount(task: StackCandidate): number {
  return task.blocks.filter((blocked) => !blocked.isDone).length;
}

function dueScore(dueDate: string | null, today: string): number {
  if (!dueDate) return 0;
  const days = daysBetween(today, dueDate);
  if (days < 0) return 60 + Math.min(-days, 14);
  if (days === 0) return 50;
  return Math.max(0, 30 - days * 4);
}

export function stackScore(task: StackCandidate, today: string): number {
  const waiting = Math.min(waitingCount(task), 3) * 12;
  const started = task.statusCategory === 'IN_PROGRESS' ? 8 : 0;
  const blocked = isBlocked(task) ? -200 : 0;
  return (
    dueScore(task.dueDate, today) + PRIORITY_SCORE[task.priority] + waiting + started + blocked
  );
}

export function stackReason(task: StackCandidate, today: string): StackReason | null {
  if (isBlocked(task)) return 'BLOCKED';
  if (task.dueDate && task.dueDate < today) return 'OVERDUE';
  if (task.dueDate === today) return 'DUE_TODAY';
  if (waitingCount(task) > 0) return 'BLOCKING';
  if (task.priority === 'URGENT' || task.priority === 'HIGH') return 'PRIORITY';
  if (task.dueDate && daysBetween(today, task.dueDate) <= 3) return 'DUE_SOON';
  return null;
}

export function suggestStackOrder<T extends StackCandidate>(tasks: T[], today: string): T[] {
  return [...tasks].sort(
    (a, b) =>
      stackScore(b, today) - stackScore(a, today) ||
      (a.dueTime ?? '99').localeCompare(b.dueTime ?? '99') ||
      a.id.localeCompare(b.id),
  );
}

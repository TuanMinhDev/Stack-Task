import { type Task, addDays, localToInstant } from '@stack-task/shared';
import { deviceTimezone, todayDate } from '@/lib/format';

const MAX_REMINDERS = 40;

export interface ReminderOptions {
  isEnabled: boolean;
  minutesBefore: number;
  allDayTime: string;
}

function reminderAt(task: Task, options: ReminderOptions): Date | null {
  if (!task.dueDate || task.completedAt) return null;
  if (!task.dueTime) return localToInstant(task.dueDate, options.allDayTime, deviceTimezone);
  const due = localToInstant(task.dueDate, task.dueTime, deviceTimezone);
  return new Date(due.getTime() - options.minutesBefore * 60_000);
}

export const reminderBody = (task: Task) =>
  task.dueTime ? `Hạn lúc ${task.dueTime}` : 'Hạn hôm nay';

export function upcomingReminders(tasks: Task[], options: ReminderOptions) {
  const horizon = addDays(todayDate(), 30);
  return tasks
    .map((task) => ({ task, date: reminderAt(task, options) }))
    .filter((item): item is { task: Task; date: Date } => {
      const isSoon = item.task.dueDate !== null && item.task.dueDate <= horizon;
      return isSoon && item.date !== null && item.date.getTime() > Date.now();
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, MAX_REMINDERS);
}

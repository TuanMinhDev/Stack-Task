import {
  type Recurrence,
  type Task,
  addDays,
  daysBetween,
  toLocalDate,
  toLocalTime,
  weekdayOf,
} from '@stack-task/shared';

export const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const WEEKDAY_NAMES = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

export const deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
export const todayDate = () => toLocalDate(new Date(), deviceTimezone);
export const currentTime = () => toLocalTime(new Date(), deviceTimezone);

export function dayAndMonth(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const suffix = String(year) === todayDate().slice(0, 4) ? '' : `/${year}`;
  return `${day}/${month}${suffix}`;
}

export function formatDay(date: string, today = todayDate()): string {
  const distance = daysBetween(today, date);
  if (distance === 0) return 'Hôm nay';
  if (distance === 1) return 'Ngày mai';
  if (distance === -1) return 'Hôm qua';
  return `${WEEKDAYS[weekdayOf(date)]}, ${dayAndMonth(date)}`;
}

export function formatLongDay(date: string): string {
  return `${WEEKDAY_NAMES[weekdayOf(date)]}, ${dayAndMonth(date)}`;
}

export function formatDue({ dueDate, dueTime }: Pick<Task, 'dueDate' | 'dueTime'>): string | null {
  if (!dueDate) return null;
  return dueTime ? `${formatDay(dueDate)}, ${dueTime}` : formatDay(dueDate);
}

export function isOverdue(task: Pick<Task, 'dueDate' | 'dueTime' | 'completedAt'>): boolean {
  if (!task.dueDate || task.completedAt) return false;
  const today = todayDate();
  if (task.dueDate !== today) return task.dueDate < today;
  return Boolean(task.dueTime && task.dueTime < currentTime());
}

export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} phút`;
  const rest = minutes % 60;
  const hours = Math.floor(minutes / 60);
  return rest === 0 ? `${hours} giờ` : `${hours} giờ ${rest} phút`;
}

export const formatSeconds = (seconds: number) =>
  seconds > 0 && seconds < 60 ? 'dưới 1 phút' : formatMinutes(Math.round(seconds / 60));

export function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(safe / 60))}:${pad(safe % 60)}`;
}

export function formatAgo(instant: string): string {
  const minutes = Math.floor((Date.now() - new Date(instant).getTime()) / 60_000);
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} giờ trước`;
  const date = toLocalDate(new Date(instant), deviceTimezone);
  if (date === addDays(todayDate(), -1)) return 'Hôm qua';
  return dayAndMonth(date);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}

const UNITS = { DAILY: 'ngày', WEEKLY: 'tuần', MONTHLY: 'tháng' } as const;

export function formatRecurrence({ frequency, interval, weekdays }: Recurrence): string {
  if (frequency === 'WEEKLY' && weekdays.length > 0) {
    const ordered = [...weekdays].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
    const names = ordered.map((day) => WEEKDAYS[day]).join(', ');
    return interval === 1 ? `Mỗi ${names}` : `${names}, cách ${interval} tuần`;
  }
  return interval === 1 ? `Mỗi ${UNITS[frequency]}` : `Mỗi ${interval} ${UNITS[frequency]}`;
}

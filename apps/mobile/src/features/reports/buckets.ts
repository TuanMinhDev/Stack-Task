import { WEEKDAYS, dayAndMonth, formatLongDay } from '@/lib/format';
import { weekdayOf } from '@stack-task/shared';

const WEEKLY_FROM = 60;

export interface Bucket {
  key: string;
  label: string;
  title: string;
  values: number[];
}

export function toBuckets<T extends { date: string }>(
  days: T[],
  read: (day: T) => number[],
): Bucket[] {
  if (days.length < WEEKLY_FROM) {
    return days.map((day) => ({
      key: day.date,
      label: days.length <= 7 ? WEEKDAYS[weekdayOf(day.date)]! : dayAndMonth(day.date),
      title: formatLongDay(day.date),
      values: read(day),
    }));
  }
  const buckets: Bucket[] = [];
  for (let end = days.length; end > 0; end -= 7) {
    const week = days.slice(Math.max(0, end - 7), end);
    const first = week[0]!;
    const totals = week.map(read);
    buckets.unshift({
      key: first.date,
      label: dayAndMonth(first.date),
      title: `${dayAndMonth(first.date)} đến ${dayAndMonth(week.at(-1)!.date)}`,
      values: totals[0]!.map((_, index) => totals.reduce((sum, row) => sum + row[index]!, 0)),
    });
  }
  return buckets;
}

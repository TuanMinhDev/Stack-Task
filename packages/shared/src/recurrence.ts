import { addDays, addMonths, weekdayOf } from './dates';
import type { Recurrence } from './dto';

function nextWeekly(date: string, { interval, weekdays }: Recurrence): string {
  if (weekdays.length === 0) return addDays(date, 7 * interval);
  const mondayIndex = (weekdayOf(date) + 6) % 7;
  const indexes = weekdays.map((day) => (day + 6) % 7).sort((a, b) => a - b);
  const later = indexes.find((index) => index > mondayIndex);
  if (later !== undefined) return addDays(date, later - mondayIndex);
  return addDays(date, 7 * interval - mondayIndex + indexes[0]!);
}

function step(date: string, rule: Recurrence): string {
  if (rule.frequency === 'DAILY') return addDays(date, rule.interval);
  if (rule.frequency === 'WEEKLY') return nextWeekly(date, rule);
  return addMonths(date, rule.interval);
}

export function nextOccurrence(
  dueDate: string | null,
  today: string,
  rule: Recurrence,
): string | null {
  let next = step(dueDate ?? today, rule);
  while (next < today) next = step(next, rule);
  return rule.until && next > rule.until ? null : next;
}

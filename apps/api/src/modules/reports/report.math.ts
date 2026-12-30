import { addDays } from '@stack-task/shared';

export function lastDays(today: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => addDays(today, index - count + 1));
}

export function percentOnTime(flags: (boolean | null)[]): number | null {
  const known = flags.filter((flag) => flag !== null);
  if (known.length === 0) return null;
  return Math.round((known.filter(Boolean).length / known.length) * 100);
}

export function streaksOf(dates: Set<string>, today: string): { streak: number; best: number } {
  let cursor = dates.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (dates.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  let best = 0;
  for (const date of dates) {
    if (dates.has(addDays(date, -1))) continue;
    let length = 1;
    while (dates.has(addDays(date, length))) length += 1;
    best = Math.max(best, length);
  }
  return { streak, best };
}

export function countBy(values: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
}

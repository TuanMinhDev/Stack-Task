import { addDays, weekdayOf } from './dates';
import type { Recurrence } from './dto';
import type { Priority } from './enums';
import {
  type Matched,
  WEEKDAY_SOURCE,
  matchDate,
  matchTimes,
  readWeekday,
  wordPattern,
} from './quick-add-dates';
import { foldText } from './text';

export interface QuickAddResult {
  title: string;
  dueDate: string | null;
  dueTime: string | null;
  priority: Priority | null;
  estimateMinutes: number | null;
  recurrence: Recurrence | null;
  labels: string[];
  mention: string | null;
}

const PRIORITY_WORDS: [RegExp, Priority][] = [
  [/(?<!\S)!(?:khan cap|khan|gap|1)(?!\S)/, 'URGENT'],
  [/(?<!\S)!(?:cao|2)(?!\S)/, 'HIGH'],
  [/(?<!\S)!(?:thuong|vua|3)(?!\S)/, 'NORMAL'],
  [/(?<!\S)!(?:thap|4)(?!\S)/, 'LOW'],
];
const ESTIMATE_PATTERN =
  /(?<!\S)~(?:(\d{1,2})(?:h|g|gio|tieng)(\d{1,2})?|(\d{1,3})\s?(?:p|ph|phut|m))(?!\S)/;
const EVERY = '(?:moi|hang)';
const EVERY_WEEKDAYS = wordPattern(
  `${EVERY} (?:(?:${WEEKDAY_SOURCE})(?:\\s?,\\s?|\\s| va )?)+(?<=\\S)`,
);
const EVERY_UNIT = wordPattern(`${EVERY} (?:(\\d{1,2}) )?(ngay|tuan|thang)`);
const FREQUENCIES = { ngay: 'DAILY', tuan: 'WEEKLY', thang: 'MONTHLY' } as const;

class Draft {
  constructor(
    public original: string,
    public folded = foldText(original),
  ) {}

  remove(...ranges: { start: number; end: number }[]): void {
    for (const { start, end } of [...ranges].sort((a, b) => b.start - a.start)) {
      const cut = (text: string) =>
        `${text.slice(0, start)}${' '.repeat(end - start)}${text.slice(end)}`;
      this.original = cut(this.original);
      this.folded = cut(this.folded);
    }
  }

  take(pattern: RegExp): RegExpExecArray | null {
    const match = pattern.exec(this.folded);
    if (match) this.remove({ start: match.index, end: match.index + match[0].length });
    return match;
  }
}

function takeTags(draft: Draft, symbol: '#' | '@'): string[] {
  const values: string[] = [];
  const pattern = new RegExp(`(?<!\\S)${symbol}([\\p{L}\\p{N}_-]+)`, 'u');
  for (let match = pattern.exec(draft.original); match; match = pattern.exec(draft.original)) {
    values.push(match[1]!.replaceAll('_', ' '));
    draft.remove({ start: match.index, end: match.index + match[0].length });
  }
  return values;
}

function takePriority(draft: Draft): Priority | null {
  return PRIORITY_WORDS.find(([pattern]) => draft.take(pattern))?.[1] ?? null;
}

function takeEstimate(draft: Draft): number | null {
  const match = draft.take(ESTIMATE_PATTERN);
  if (!match) return null;
  return match[3] ? Number(match[3]) : Number(match[1]) * 60 + Number(match[2] ?? 0);
}

function takeRecurrence(draft: Draft): Recurrence | null {
  const days = draft.take(EVERY_WEEKDAYS);
  if (days) {
    const finder = new RegExp(wordPattern(WEEKDAY_SOURCE).source, 'gu');
    const weekdays = [...days[0].matchAll(finder)].map((match) => readWeekday(match));
    return { frequency: 'WEEKLY', interval: 1, weekdays: [...new Set(weekdays)], until: null };
  }
  const unit = draft.take(EVERY_UNIT);
  if (!unit) return null;
  const frequency = FREQUENCIES[unit[2] as keyof typeof FREQUENCIES];
  return { frequency, interval: Math.max(1, Number(unit[1] ?? 1)), weekdays: [], until: null };
}

function firstOccurrence(rule: Recurrence, today: string): string {
  for (let offset = 0; offset < 7 && rule.weekdays.length > 0; offset += 1) {
    const date = addDays(today, offset);
    if (rule.weekdays.includes(weekdayOf(date))) return date;
  }
  return today;
}

export function parseQuickAdd(input: string, today: string, currentTime: string): QuickAddResult {
  const draft = new Draft(input.normalize('NFC'));
  const labels = takeTags(draft, '#');
  const mention = takeTags(draft, '@')[0] ?? null;
  const priority = takePriority(draft);
  const estimateMinutes = takeEstimate(draft);
  const recurrence = takeRecurrence(draft);
  const times: Matched<string>[] = matchTimes(draft.folded);
  const date = matchDate(draft.original, draft.folded, today);
  draft.remove(...times, ...(date ? [date] : []));

  const dueTime = times[0]?.value ?? null;
  let dueDate = date?.value ?? null;
  if (!dueDate && recurrence) dueDate = firstOccurrence(recurrence, today);
  if (!dueDate && dueTime) dueDate = dueTime > currentTime ? today : addDays(today, 1);

  const title = draft.original
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s+(?:vào|lúc|trước|hạn)$/u, '');
  return { title, dueDate, dueTime, priority, estimateMinutes, recurrence, labels, mention };
}

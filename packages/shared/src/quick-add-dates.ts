import { addDays, formatDate, isValidDate, parseDate, weekdayOf } from './dates';

export interface Matched<T> {
  value: T;
  start: number;
  end: number;
}

const WORD_START = '(?<![\\p{L}\\p{N}])';
const WORD_END = '(?![\\p{L}\\p{N}])';

export function wordPattern(source: string): RegExp {
  return new RegExp(`${WORD_START}(?:${source})${WORD_END}`, 'u');
}

export const WEEKDAY_SOURCE = '(?:thu|t)\\s?([2-7])|thu (hai|ba|tu|nam|sau|bay)|(chu nhat|cn)';

const WEEKDAY_WORDS: Record<string, number> = { hai: 1, ba: 2, tu: 3, nam: 4, sau: 5, bay: 6 };

export function readWeekday(match: RegExpExecArray, offset = 1): number {
  const digit = match[offset];
  const word = match[offset + 1];
  if (digit) return Number(digit) - 1;
  if (word) return WEEKDAY_WORDS[word]!;
  return 0;
}

function upcomingWeekday(today: string, weekday: number, nextWeek: boolean): string {
  const mondayIndex = (day: number) => (day + 6) % 7;
  const current = mondayIndex(weekdayOf(today));
  const target = mondayIndex(weekday);
  if (nextWeek) return addDays(today, 7 - current + target);
  return addDays(today, (target - current + 7) % 7 || 7);
}

function endOfMonth(today: string): string {
  const date = parseDate(today);
  return formatDate(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)));
}

function dayAndMonth(today: string, match: RegExpExecArray): string | null {
  const pad = (value: string) => value.padStart(2, '0');
  const suffix = `${pad(match[2]!)}-${pad(match[1]!)}`;
  if (match[3]) {
    const year = match[3].length === 2 ? `20${match[3]}` : match[3];
    return isValidDate(`${year}-${suffix}`) ? `${year}-${suffix}` : null;
  }
  const year = Number(today.slice(0, 4));
  const candidates = [`${year}-${suffix}`, `${year + 1}-${suffix}`].filter(isValidDate);
  return candidates.find((date) => date >= today) ?? null;
}

type DateRule = [RegExp, (match: RegExpExecArray, today: string) => string | null];

const FOLDED_RULES: DateRule[] = [
  [
    wordPattern('(?:ngay )?(\\d{1,2})[/-](\\d{1,2})(?:[/-](\\d{4}|\\d{2}))?'),
    (m, t) => dayAndMonth(t, m),
  ],
  [wordPattern('(\\d{1,2}) ngay nua'), (m, t) => addDays(t, Number(m[1]))],
  [wordPattern('(\\d{1,2}) tuan nua'), (m, t) => addDays(t, Number(m[1]) * 7)],
  [
    wordPattern(`(?:${WEEKDAY_SOURCE}) tuan (?:sau|toi)`),
    (m, t) => upcomingWeekday(t, readWeekday(m), true),
  ],
  [wordPattern(WEEKDAY_SOURCE), (m, t) => upcomingWeekday(t, readWeekday(m), false)],
  [wordPattern('hom nay'), (_, t) => t],
  [wordPattern('ngay mai'), (_, t) => addDays(t, 1)],
  [wordPattern('ngay kia'), (_, t) => addDays(t, 2)],
  [wordPattern('cuoi tuan'), (_, t) => upcomingWeekday(addDays(t, -1), 6, false)],
  [wordPattern('cuoi thang'), (_, t) => endOfMonth(t)],
  [wordPattern('tuan (?:sau|toi)'), (_, t) => addDays(t, 7)],
];

const EXACT_RULES: DateRule[] = [
  [wordPattern('mai'), (_, t) => addDays(t, 1)],
  [wordPattern('mốt'), (_, t) => addDays(t, 2)],
  [wordPattern('(?<=(?:sáng|trưa|chiều|tối|sang|trua|chieu|toi) )nay'), (_, t) => t],
];

export function matchDate(original: string, folded: string, today: string): Matched<string> | null {
  const attempts: [DateRule[], string][] = [
    [FOLDED_RULES, folded],
    [EXACT_RULES, original],
  ];
  for (const [rules, source] of attempts) {
    for (const [pattern, resolve] of rules) {
      const match = pattern.exec(source);
      const value = match && resolve(match, today);
      if (match && value) return { value, start: match.index, end: match.index + match[0].length };
    }
  }
  return null;
}

const PERIOD = '(sang|trua|chieu|toi|dem)';
const CLOCK = '(\\d{1,2})(?:\\s?(?:h|gio)\\s?(\\d{2}|ruoi)?|:(\\d{2}))';
const TIME_PATTERN = wordPattern(`(?:luc )?${CLOCK}(?: ${PERIOD})?`);
const PERIOD_PATTERN = wordPattern(`${PERIOD}(?= (?:nay|mai)(?![\\p{L}\\p{N}]))`);
const PERIOD_DEFAULTS: Record<string, string> = {
  sang: '08:00',
  trua: '12:00',
  chieu: '14:00',
  toi: '20:00',
  dem: '22:00',
};

function toClock(match: RegExpExecArray, fallbackPeriod?: string): string | null {
  let hour = Number(match[1]);
  const minuteText = match[2] ?? match[3] ?? '0';
  const minute = minuteText === 'ruoi' ? 30 : Number(minuteText);
  const period = match[4] ?? fallbackPeriod;
  const isAfternoon = period === 'chieu' || period === 'toi' || period === 'dem';
  if (hour < 12 && (isAfternoon || (period === 'trua' && hour < 10))) hour += 12;
  if (hour > 23 || minute > 59) return null;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function matchTimes(folded: string): Matched<string>[] {
  const period = PERIOD_PATTERN.exec(folded);
  const clock = TIME_PATTERN.exec(folded);
  const time = clock && toClock(clock, period?.[1]);
  const matches: Matched<string>[] = [];
  if (clock && time) {
    matches.push({ value: time, start: clock.index, end: clock.index + clock[0].length });
  }
  if (period) {
    matches.push({
      value: PERIOD_DEFAULTS[period[1]!]!,
      start: period.index,
      end: period.index + period[0].length,
    });
  }
  return matches;
}

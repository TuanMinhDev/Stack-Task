import { describe, expect, it } from 'vitest';
import {
  type Recurrence,
  type StackCandidate,
  addMonths,
  canManageMember,
  canReviewTask,
  findConflicts,
  initialsOf,
  localToInstant,
  nextOccurrence,
  stackReason,
  suggestStackOrder,
  toLocalDate,
} from '../src';

const rule = (partial: Partial<Recurrence>): Recurrence => ({
  frequency: 'DAILY',
  interval: 1,
  weekdays: [],
  until: null,
  ...partial,
});
const task = (id: string, partial: Partial<StackCandidate> = {}): StackCandidate => ({
  id,
  priority: 'NORMAL',
  dueDate: null,
  dueTime: null,
  statusCategory: 'TODO',
  blockedBy: [],
  blocks: [],
  ...partial,
});
const TODAY = '2026-12-30';

describe('dates', () => {
  it('clamps months and respects the timezone', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(toLocalDate(new Date('2026-12-30T18:00:00Z'), 'Asia/Ho_Chi_Minh')).toBe('2026-12-31');
    expect(localToInstant(TODAY, '09:00', 'Asia/Ho_Chi_Minh').toISOString()).toBe(
      '2026-12-30T02:00:00.000Z',
    );
  });
});

describe('nextOccurrence', () => {
  it('moves by day, week and month', () => {
    expect(nextOccurrence(TODAY, TODAY, rule({ interval: 3 }))).toBe('2027-01-02');
    expect(nextOccurrence(TODAY, TODAY, rule({ frequency: 'MONTHLY' }))).toBe('2027-01-30');
    const weekly = rule({ frequency: 'WEEKLY', weekdays: [1, 5] });
    expect(nextOccurrence(TODAY, TODAY, weekly)).toBe('2027-01-01');
    expect(nextOccurrence('2027-01-01', TODAY, weekly)).toBe('2027-01-04');
  });

  it('skips missed dates and stops at the end date', () => {
    expect(nextOccurrence('2026-12-01', TODAY, rule({}))).toBe(TODAY);
    expect(nextOccurrence(TODAY, TODAY, rule({ until: TODAY }))).toBeNull();
  });
});

describe('suggestStackOrder', () => {
  it('puts overdue first and blocked last', () => {
    const tasks = [
      task('blocked', { dueDate: '2026-12-01', blockedBy: [{ isDone: false }] }),
      task('plain'),
      task('urgent', { priority: 'URGENT' }),
      task('blocking', { blocks: [{ isDone: false }, { isDone: false }] }),
      task('overdue', { dueDate: '2026-12-28' }),
      task('today', { dueDate: TODAY }),
    ];
    expect(suggestStackOrder(tasks, TODAY).map(({ id }) => id)).toEqual([
      'overdue',
      'today',
      'urgent',
      'blocking',
      'plain',
      'blocked',
    ]);
    expect(stackReason(tasks[0]!, TODAY)).toBe('BLOCKED');
    expect(stackReason(tasks[3]!, TODAY)).toBe('BLOCKING');
  });
});

describe('findConflicts', () => {
  it('reports only fields changed on both sides to different values', () => {
    const base = { title: 'A', priority: 'LOW', dueDate: null };
    const current = { title: 'B', priority: 'LOW', dueDate: TODAY };
    expect(findConflicts({ title: 'C', priority: 'HIGH' }, base, current)).toEqual(['title']);
    expect(findConflicts({ dueDate: TODAY }, base, current)).toEqual([]);
  });
});

describe('permissions and names', () => {
  it('follows the role order', () => {
    expect(canManageMember('ADMIN', 'ADMIN')).toBe(false);
    expect(canManageMember('OWNER', 'ADMIN')).toBe(true);
    expect(canReviewTask('MEMBER', 'a', 'a')).toBe(true);
    expect(canReviewTask('MEMBER', 'a', 'b')).toBe(false);
    expect(initialsOf('Hồ Tuấn Minh')).toBe('HM');
  });
});

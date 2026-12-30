import { type DayPlan, type DaySummary, addDays, localToInstant } from '@stack-task/shared';
import { localNow } from '../../lib/clock';
import { prisma } from '../../lib/prisma';
import { findTasks } from '../tasks/task.query';
import { getStack, replaceStack } from './stack.service';

async function getPlan(userId: string, date: string): Promise<DayPlan> {
  const row = await prisma.dayPlan.findUnique({ where: { userId_date: { userId, date } } });
  return {
    date,
    plannedMinutes: row?.plannedMinutes ?? 0,
    plannedCount: row?.plannedCount ?? 0,
    plannedAt: row?.plannedAt?.toISOString() ?? null,
    reviewedAt: row?.reviewedAt?.toISOString() ?? null,
    reflection: row?.reflection ?? '',
  };
}

export async function getDay(userId: string, date: string): Promise<DaySummary> {
  const { timezone } = await localNow(userId);
  const start = localToInstant(date, '00:00', timezone);
  const end = localToInstant(addDays(date, 1), '00:00', timezone);
  const [plan, completed, remaining, focus] = await Promise.all([
    getPlan(userId, date),
    findTasks({ completedById: userId, completedAt: { gte: start, lt: end }, deletedAt: null }, [
      { completedAt: 'asc' },
    ]),
    getStack(userId),
    prisma.timeEntry.aggregate({
      where: { userId, startedAt: { gte: start, lt: end } },
      _sum: { seconds: true },
    }),
  ]);
  return { plan, completed, remaining, focusSeconds: focus._sum.seconds ?? 0 };
}

export async function planDay(
  userId: string,
  date: string,
  taskIds: string[],
): Promise<DaySummary> {
  const stack = await replaceStack(userId, taskIds);
  const planned = {
    plannedCount: stack.length,
    plannedMinutes: stack.reduce((total, { estimateMinutes }) => total + (estimateMinutes ?? 0), 0),
    plannedAt: new Date(),
  };
  await prisma.dayPlan.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date, ...planned },
    update: planned,
  });
  return getDay(userId, date);
}

export async function reviewDay(userId: string, date: string, reflection: string) {
  const review = { reflection, reviewedAt: new Date() };
  await prisma.dayPlan.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date, ...review },
    update: review,
  });
  return getDay(userId, date);
}

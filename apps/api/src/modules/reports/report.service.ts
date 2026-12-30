import {
  type PersonalReport,
  type WorkspaceReport,
  localToInstant,
  toLocalDate,
} from '@stack-task/shared';
import { requireMember } from '../../lib/access';
import { localNow } from '../../lib/clock';
import { prisma } from '../../lib/prisma';
import { toUserSummary, userSelect } from '../../lib/user-summary';
import { countBy, lastDays, percentOnTime, streaksOf } from './report.math';

export async function getWorkspaceReport(
  userId: string,
  workspaceId: string,
  dayCount: number,
): Promise<WorkspaceReport> {
  await requireMember(userId, workspaceId);
  const { today, timezone } = await localNow(userId);
  const dates = lastDays(today, dayCount);
  const since = localToInstant(dates[0]!, '00:00', timezone);
  const inWorkspace = { project: { workspaceId }, deletedAt: null };
  const [completed, created, open, members] = await Promise.all([
    prisma.task.findMany({
      where: { ...inWorkspace, completedAt: { gte: since } },
      select: { completedAt: true, completedOnTime: true, completedById: true },
    }),
    prisma.task.findMany({
      where: { ...inWorkspace, createdAt: { gte: since } },
      select: { createdAt: true },
    }),
    prisma.task.findMany({
      where: { ...inWorkspace, completedAt: null, project: { workspaceId, archivedAt: null } },
      select: { assigneeId: true, dueDate: true, estimateMinutes: true },
    }),
    prisma.workspaceMember.findMany({
      where: { workspaceId, role: { not: 'VIEWER' } },
      include: { user: { select: userSelect } },
    }),
  ]);
  const isOverdue = ({ dueDate }: { dueDate: string | null }) =>
    dueDate !== null && dueDate < today;
  const completedByDay = countBy(completed.map((t) => toLocalDate(t.completedAt!, timezone)));
  const createdByDay = countBy(created.map((t) => toLocalDate(t.createdAt, timezone)));
  return {
    days: dates.map((date) => ({
      date,
      completed: completedByDay.get(date) ?? 0,
      created: createdByDay.get(date) ?? 0,
    })),
    completed: completed.length,
    onTimeRate: percentOnTime(completed.map(({ completedOnTime }) => completedOnTime)),
    overdue: open.filter(isOverdue).length,
    open: open.length,
    workload: members
      .map(({ user }) => {
        const mine = open.filter(({ assigneeId }) => assigneeId === user.id);
        return {
          user: toUserSummary(user),
          openTasks: mine.length,
          overdueTasks: mine.filter(isOverdue).length,
          estimateMinutes: mine.reduce((sum, task) => sum + (task.estimateMinutes ?? 0), 0),
          completedTasks: completed.filter(({ completedById }) => completedById === user.id).length,
        };
      })
      .sort((a, b) => b.openTasks - a.openTasks),
  };
}

async function getEstimates(userId: string) {
  const tasks = await prisma.task.findMany({
    where: {
      completedById: userId,
      completedAt: { not: null },
      deletedAt: null,
      estimateMinutes: { not: null },
      timeEntries: { some: { userId } },
    },
    include: { timeEntries: { where: { userId }, select: { seconds: true } } },
    orderBy: { completedAt: 'desc' },
    take: 20,
  });
  const estimates = tasks.map((task) => ({
    taskId: task.id,
    title: task.title,
    estimateMinutes: task.estimateMinutes!,
    actualMinutes: Math.max(
      1,
      Math.round(task.timeEntries.reduce((sum, { seconds }) => sum + seconds, 0) / 60),
    ),
  }));
  const planned = estimates.reduce((sum, row) => sum + row.estimateMinutes, 0);
  const actual = estimates.reduce((sum, row) => sum + row.actualMinutes, 0);
  return {
    estimates,
    estimateRatio: planned > 0 ? Math.round((actual / planned) * 100) / 100 : null,
  };
}

export async function getPersonalReport(userId: string, dayCount: number): Promise<PersonalReport> {
  const { today, timezone } = await localNow(userId);
  const dates = lastDays(today, dayCount);
  const since = localToInstant(dates[0]!, '00:00', timezone);
  const [completed, entries, estimates] = await Promise.all([
    prisma.task.findMany({
      where: { completedById: userId, completedAt: { not: null }, deletedAt: null },
      select: { completedAt: true, completedOnTime: true },
    }),
    prisma.timeEntry.findMany({ where: { userId, startedAt: { gte: since } } }),
    getEstimates(userId),
  ]);
  const completedByDay = countBy(completed.map((t) => toLocalDate(t.completedAt!, timezone)));
  const { streak, best } = streaksOf(new Set(completedByDay.keys()), today);
  const focusOn = (date: string) =>
    entries
      .filter(({ startedAt }) => toLocalDate(startedAt, timezone) === date)
      .reduce((sum, { seconds }) => sum + seconds, 0);
  const days = dates.map((date) => ({
    date,
    completed: completedByDay.get(date) ?? 0,
    focusSeconds: focusOn(date),
  }));
  const recent = completed.filter(({ completedAt }) => completedAt! >= since);
  return {
    days,
    streak,
    bestStreak: best,
    onTimeRate: percentOnTime(recent.map(({ completedOnTime }) => completedOnTime)),
    focusSeconds: days.reduce((sum, { focusSeconds }) => sum + focusSeconds, 0),
    ...estimates,
  };
}

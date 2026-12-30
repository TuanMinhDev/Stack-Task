import { type Task, suggestStackOrder } from '@stack-task/shared';
import type { Prisma } from '../../generated/prisma/client';
import { localNow } from '../../lib/clock';
import { prisma } from '../../lib/prisma';
import { taskInclude, toTask } from '../tasks/task.mapper';
import { findTasks } from '../tasks/task.query';

const MAX_SUGGESTIONS = 30;

const openTaskOf = (userId: string): Prisma.TaskWhereInput => ({
  completedAt: null,
  deletedAt: null,
  project: { archivedAt: null, workspace: { members: { some: { userId } } } },
});

export async function getStack(userId: string): Promise<Task[]> {
  const items = await prisma.stackItem.findMany({
    where: { userId, task: openTaskOf(userId) },
    include: { task: { include: taskInclude } },
    orderBy: { position: 'asc' },
  });
  return items.map(({ task }) => toTask(task));
}

export async function replaceStack(userId: string, ids: string[]): Promise<Task[]> {
  const allowed = await prisma.task.findMany({
    where: { ...openTaskOf(userId), id: { in: ids } },
    select: { id: true },
  });
  const allowedIds = new Set(allowed.map(({ id }) => id));
  const ordered = [...new Set(ids)].filter((id) => allowedIds.has(id));
  await prisma.$transaction([
    prisma.stackItem.deleteMany({ where: { userId } }),
    prisma.stackItem.createMany({
      data: ordered.map((taskId, position) => ({ userId, taskId, position })),
    }),
  ]);
  return getStack(userId);
}

export async function suggestTasks(userId: string): Promise<Task[]> {
  const { today } = await localNow(userId);
  const candidates = await findTasks({
    ...openTaskOf(userId),
    assigneeId: userId,
    reviewState: { not: 'PENDING' },
    stackItems: { none: { userId } },
  });
  return suggestStackOrder(candidates, today).slice(0, MAX_SUGGESTIONS);
}

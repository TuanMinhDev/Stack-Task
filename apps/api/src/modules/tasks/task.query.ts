import type { Task } from '@stack-task/shared';
import type { Prisma } from '../../generated/prisma/client';
import { requireProject, requireTask } from '../../lib/access';
import { badRequest } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { taskInclude, toTask } from './task.mapper';
import type { TaskListQuery } from './task.schema';

const RECENT_DONE_MS = 48 * 60 * 60 * 1000;
const MAX_ROWS = 1000;

export async function findTasks(
  where: Prisma.TaskWhereInput,
  orderBy: Prisma.TaskOrderByWithRelationInput[] = [{ position: 'asc' }],
): Promise<Task[]> {
  const rows = await prisma.task.findMany({ where, include: taskInclude, orderBy, take: MAX_ROWS });
  return rows.map(toTask);
}

export async function getTask(userId: string, id: string): Promise<Task> {
  await requireTask(userId, id);
  return loadTask(id);
}

export async function loadTask(id: string): Promise<Task> {
  return toTask(await prisma.task.findUniqueOrThrow({ where: { id }, include: taskInclude }));
}

export async function listTasks(userId: string, query: TaskListQuery): Promise<Task[]> {
  if (query.scope === 'mine') {
    return findTasks(
      {
        assigneeId: userId,
        deletedAt: null,
        project: { archivedAt: null },
        OR: [{ completedAt: null }, { completedAt: { gt: new Date(Date.now() - RECENT_DONE_MS) } }],
      },
      [{ dueDate: 'asc' }, { position: 'asc' }],
    );
  }
  if (query.scope === 'project') {
    if (!query.projectId) throw badRequest('VALIDATION', 'Thiếu dự án');
    await requireProject(userId, query.projectId);
    return findTasks({ projectId: query.projectId, deletedAt: null });
  }
  return findTasks(
    {
      deletedAt: { not: null },
      project: {
        workspaceId: query.workspaceId,
        workspace: { members: { some: { userId, role: { not: 'VIEWER' } } } },
      },
    },
    [{ deletedAt: 'desc' }],
  );
}

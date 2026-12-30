import type { Task } from '@stack-task/shared';
import { requireTask } from '../../lib/access';
import { badRequest, conflict } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { loadTask } from './task.query';
import { announceTask } from './task.service';

async function isWaitingFor(startId: string, targetId: string): Promise<boolean> {
  const seen = new Set<string>();
  let frontier = [startId];
  while (frontier.length > 0) {
    if (frontier.includes(targetId)) return true;
    for (const id of frontier) seen.add(id);
    const links = await prisma.taskDependency.findMany({ where: { taskId: { in: frontier } } });
    frontier = [...new Set(links.map(({ blockedById }) => blockedById))].filter(
      (id) => !seen.has(id),
    );
  }
  return false;
}

export async function addDependency(
  userId: string,
  taskId: string,
  blockedById: string,
): Promise<Task> {
  const { task } = await requireTask(userId, taskId, 'MEMBER');
  const { task: blocker } = await requireTask(userId, blockedById, 'MEMBER');
  if (blocker.project.workspaceId !== task.project.workspaceId) {
    throw badRequest('OTHER_WORKSPACE', 'Hai việc phải ở cùng một nhóm');
  }
  if (await isWaitingFor(blockedById, taskId)) {
    throw conflict('DEPENDENCY_CYCLE', 'Hai việc sẽ chờ lẫn nhau, không thể thêm');
  }
  await prisma.taskDependency.createMany({
    data: [{ taskId, blockedById }],
    skipDuplicates: true,
  });
  announceTask(userId, task);
  return loadTask(taskId);
}

export async function removeDependency(userId: string, taskId: string, blockedById: string) {
  const { task } = await requireTask(userId, taskId, 'MEMBER');
  await prisma.taskDependency.deleteMany({ where: { taskId, blockedById } });
  announceTask(userId, task);
  return loadTask(taskId);
}

import type { Task } from '@stack-task/shared';
import { requireTask } from '../../lib/access';
import { conflict, notFound } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { loadTask } from './task.query';
import { announceTask } from './task.service';

const MAX_SUBTASKS = 100;

export async function addSubtask(
  userId: string,
  taskId: string,
  input: { id?: string; title: string },
): Promise<Task> {
  const { task } = await requireTask(userId, taskId, 'MEMBER');
  const existing = await prisma.subtask.findMany({ where: { taskId } });
  if (existing.length >= MAX_SUBTASKS) {
    throw conflict('TOO_MANY_SUBTASKS', `Mỗi việc có tối đa ${MAX_SUBTASKS} việc con`);
  }
  if (!existing.some(({ id }) => id === input.id)) {
    const position = Math.max(-1, ...existing.map((subtask) => subtask.position)) + 1;
    await prisma.subtask.create({ data: { ...input, taskId, position } });
  }
  announceTask(userId, task);
  return loadTask(taskId);
}

async function requireSubtask(taskId: string, id: string): Promise<void> {
  const subtask = await prisma.subtask.findFirst({ where: { id, taskId } });
  if (!subtask) throw notFound('Không tìm thấy việc con');
}

export async function updateSubtask(
  userId: string,
  taskId: string,
  id: string,
  data: { title?: string; isDone?: boolean },
): Promise<Task> {
  const { task } = await requireTask(userId, taskId, 'MEMBER');
  await requireSubtask(taskId, id);
  await prisma.subtask.update({ where: { id }, data });
  announceTask(userId, task);
  return loadTask(taskId);
}

export async function removeSubtask(userId: string, taskId: string, id: string): Promise<Task> {
  const { task } = await requireTask(userId, taskId, 'MEMBER');
  await prisma.subtask.deleteMany({ where: { id, taskId } });
  announceTask(userId, task);
  return loadTask(taskId);
}

export async function reorderSubtasks(userId: string, taskId: string, ids: string[]) {
  const { task } = await requireTask(userId, taskId, 'MEMBER');
  await prisma.$transaction(
    ids.map((id, position) =>
      prisma.subtask.updateMany({ where: { id, taskId }, data: { position } }),
    ),
  );
  announceTask(userId, task);
  return loadTask(taskId);
}

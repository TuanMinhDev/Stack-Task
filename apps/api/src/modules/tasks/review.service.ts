import { type StatusCategory, type Task, canReviewTask } from '@stack-task/shared';
import { requireTask } from '../../lib/access';
import { conflict, forbidden } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { loadTask } from './task.query';
import { announceTask, commitTask } from './task.service';
import { announceTransition, planTransition } from './task.transition';

async function transitionTo(
  userId: string,
  taskId: string,
  categories: StatusCategory[],
  { isReviewing, rejectNote }: { isReviewing: boolean; rejectNote?: string },
): Promise<Task> {
  const { task, role } = await requireTask(userId, taskId, 'MEMBER');
  if (isReviewing) {
    if (!canReviewTask(role, userId, task.createdById)) {
      throw forbidden('Chỉ người giao việc hoặc quản trị được duyệt');
    }
    if (task.reviewState !== 'PENDING') throw conflict('NOT_PENDING', 'Việc này không chờ duyệt');
  }
  const target = categories
    .map((category) => task.project.statuses.find((status) => status.category === category))
    .find(Boolean);
  if (!target) throw conflict('NO_REVIEW', 'Dự án này chưa bật duyệt việc');
  const transition = { task, role, actorId: userId, target, rejectNote };
  await prisma.$transaction(async (tx) => {
    await commitTask(tx, task, await planTransition(tx, transition));
  });
  await announceTransition(transition);
  announceTask(userId, task);
  return loadTask(taskId);
}

export const submitForReview = (userId: string, taskId: string) =>
  transitionTo(userId, taskId, ['REVIEW'], { isReviewing: false });

export const approveTask = (userId: string, taskId: string) =>
  transitionTo(userId, taskId, ['DONE'], { isReviewing: true });

export const rejectTask = (userId: string, taskId: string, rejectNote: string) =>
  transitionTo(userId, taskId, ['IN_PROGRESS', 'TODO'], { isReviewing: true, rejectNote });

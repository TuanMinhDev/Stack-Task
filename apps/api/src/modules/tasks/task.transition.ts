import { type Role, canReviewTask } from '@stack-task/shared';
import type { Prisma, ProjectStatus } from '../../generated/prisma/client';
import type { AccessibleTask } from '../../lib/access';
import { localNow } from '../../lib/clock';
import { conflict } from '../../lib/http-error';
import { type Transaction, prisma } from '../../lib/prisma';
import { notify } from '../notifications/notify';
import { recordActivity } from './activity';
import { retractNextTask, spawnNextTask } from './task.recurrence';

export interface TransitionInput {
  task: AccessibleTask;
  role: Role;
  actorId: string;
  target: ProjectStatus;
  rejectNote?: string;
}

type TransitionData = Prisma.TaskUncheckedUpdateManyInput;

async function assertCanFinish(tx: Transaction, { task, role, actorId }: TransitionInput) {
  const blockers = await tx.taskDependency.findMany({
    where: { taskId: task.id, blocker: { completedAt: null, deletedAt: null } },
    include: { blocker: { select: { id: true, title: true } } },
  });
  if (blockers.length > 0) {
    const titles = blockers.map(({ blocker }) => blocker.title);
    throw conflict('TASK_BLOCKED', `Phải xong trước: ${titles.join(', ')}`, { titles });
  }
  if (task.project.requiresReview && !canReviewTask(role, actorId, task.createdById)) {
    throw conflict('REVIEW_REQUIRED', 'Việc này cần gửi duyệt trước khi hoàn thành');
  }
}

async function finish(tx: Transaction, input: TransitionInput): Promise<TransitionData> {
  const { task, actorId } = input;
  await assertCanFinish(tx, input);
  const ownerId = task.assigneeId ?? actorId;
  const { now, today, time } = await localNow(ownerId, tx);
  await spawnNextTask(tx, task, actorId, today);
  await recordActivity(tx, task.id, actorId, 'COMPLETED');
  const deadline = `${task.dueDate} ${task.dueTime ?? '23:59'}`;
  return {
    completedAt: now,
    completedById: ownerId,
    completedOnTime: task.dueDate ? `${today} ${time}` <= deadline : null,
    reviewState: task.project.requiresReview ? 'APPROVED' : 'NONE',
    reviewNote: null,
  };
}

async function reopen(
  tx: Transaction,
  { task, actorId }: TransitionInput,
): Promise<TransitionData> {
  await retractNextTask(tx, task.id);
  await recordActivity(tx, task.id, actorId, 'REOPENED');
  return { completedAt: null, completedById: null, completedOnTime: null, reviewState: 'NONE' };
}

export async function planTransition(
  tx: Transaction,
  input: TransitionInput,
): Promise<TransitionData> {
  const { task, target, actorId, rejectNote } = input;
  const from = task.status.category;
  const data: TransitionData = { statusId: target.id };
  if (from === target.category) {
    if (task.statusId !== target.id) await recordStatusChange(tx, input);
    return data;
  }
  if (target.category === 'DONE') return { ...data, ...(await finish(tx, input)) };
  if (from === 'DONE') Object.assign(data, await reopen(tx, input));
  if (target.category === 'REVIEW') {
    await recordActivity(tx, task.id, actorId, 'REVIEW_REQUESTED');
    return { ...data, reviewState: 'PENDING', reviewNote: null };
  }
  if (rejectNote) {
    await recordActivity(tx, task.id, actorId, 'REVIEW_REJECTED', { note: rejectNote });
    return { ...data, reviewState: 'REJECTED', reviewNote: rejectNote };
  }
  if (from !== 'DONE') await recordStatusChange(tx, input);
  return from === 'REVIEW' ? { ...data, reviewState: 'NONE' } : data;
}

function recordStatusChange(tx: Transaction, { task, target, actorId }: TransitionInput) {
  return recordActivity(tx, task.id, actorId, 'STATUS_CHANGED', {
    from: task.status.name,
    to: target.name,
  });
}

async function reviewersOf({ task, actorId }: TransitionInput): Promise<string[]> {
  const managers = await prisma.workspaceMember.findMany({
    where: { workspaceId: task.project.workspaceId, role: { in: ['OWNER', 'ADMIN'] } },
  });
  const isCreatorReviewing = task.createdById !== actorId;
  return isCreatorReviewing ? [task.createdById] : managers.map(({ userId }) => userId);
}

export async function announceTransition(input: TransitionInput): Promise<void> {
  const { task, target, actorId, rejectNote } = input;
  const from = task.status.category;
  if (from === target.category) return;
  const base = { actorId, taskId: task.id };
  if (target.category === 'REVIEW') {
    await notify(await reviewersOf(input), { ...base, type: 'REVIEW_REQUESTED' });
  }
  if (rejectNote) {
    await notify([task.assigneeId], { ...base, type: 'REVIEW_REJECTED', detail: rejectNote });
  }
  if (target.category !== 'DONE') return;
  if (from === 'REVIEW') await notify([task.assigneeId], { ...base, type: 'REVIEW_APPROVED' });
  const waiting = await prisma.task.findMany({
    where: { blockedBy: { some: { blockedById: task.id } }, completedAt: null, deletedAt: null },
    include: { blockedBy: { include: { blocker: true } } },
  });
  for (const { id, assigneeId, blockedBy } of waiting) {
    const isFree = blockedBy.every(({ blocker }) => blocker.completedAt || blocker.deletedAt);
    if (isFree)
      await notify([assigneeId], { actorId, taskId: id, type: 'UNBLOCKED', detail: task.title });
  }
}

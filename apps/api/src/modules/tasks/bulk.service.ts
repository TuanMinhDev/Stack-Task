import type { BulkResult } from '@stack-task/shared';
import type { Prisma } from '../../generated/prisma/client';
import { type AccessibleTask, requireTask } from '../../lib/access';
import { badRequest, notFound } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { removeFiles } from '../../lib/storage';
import { recordActivity } from './activity';
import { retractNextTask } from './task.recurrence';
import type { BulkAction, BulkInput } from './task.schema';
import { announceTask, assertLabels, commitTask, updateTask } from './task.service';

export const UNDO_TTL_MS = 10 * 60 * 1000;

const RESTORED_FIELDS = [
  'statusId',
  'priority',
  'dueDate',
  'dueTime',
  'assigneeId',
  'completedAt',
  'completedById',
  'completedOnTime',
  'reviewState',
  'reviewNote',
  'deletedAt',
] as const;

interface UndoEntry {
  id: string;
  versionAfter: number;
  fields: Prisma.TaskUncheckedUpdateManyInput;
  labelIds: string[];
}

export async function trashTask(userId: string, task: AccessibleTask): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await commitTask(tx, task, { deletedAt: new Date() });
    await recordActivity(tx, task.id, userId, 'DELETED');
  });
  announceTask(userId, task);
}

async function applyAction(userId: string, task: AccessibleTask, action: BulkAction) {
  if (action.type === 'DELETE') return trashTask(userId, task);
  if (action.type === 'COMPLETE') {
    if (task.completedAt) return;
    const target = task.project.statuses.find(({ category }) => category === 'DONE')!;
    await updateTask(userId, task.id, { statusId: target.id });
    return;
  }
  const { addLabelId, ...changes } = action.changes;
  if (addLabelId) await assertLabels(task.project.workspaceId, [addLabelId]);
  if (Object.keys(changes).length > 0) await updateTask(userId, task.id, changes);
  if (addLabelId) {
    const label = { taskId: task.id, labelId: addLabelId };
    await prisma.taskLabel.createMany({ data: [label], skipDuplicates: true });
    announceTask(userId, task);
  }
}

export async function runBulk(userId: string, { taskIds, action }: BulkInput): Promise<BulkResult> {
  const entries: UndoEntry[] = [];
  const failed: BulkResult['failed'] = [];
  for (const id of new Set(taskIds)) {
    try {
      const { task } = await requireTask(userId, id, 'MEMBER');
      const labels = await prisma.taskLabel.findMany({ where: { taskId: id } });
      await applyAction(userId, task, action);
      const { version } = await prisma.task.findUniqueOrThrow({ where: { id } });
      const fields = Object.fromEntries(RESTORED_FIELDS.map((field) => [field, task[field]]));
      entries.push({
        id,
        versionAfter: version,
        fields,
        labelIds: labels.map(({ labelId }) => labelId),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Có lỗi xảy ra';
      failed.push({ taskId: id, message });
      if (taskIds.length === 1) throw error;
    }
  }
  if (entries.length === 0) return { undoId: null, taskIds: [], failed };
  const snapshot = JSON.parse(JSON.stringify(entries)) as Prisma.InputJsonValue;
  const { id: undoId } = await prisma.undoBatch.create({ data: { userId, snapshot } });
  return { undoId, taskIds: entries.map(({ id }) => id), failed };
}

export async function undoBulk(userId: string, undoId: string): Promise<{ restored: number }> {
  const batch = await prisma.undoBatch.findFirst({
    where: { id: undoId, userId, createdAt: { gt: new Date(Date.now() - UNDO_TTL_MS) } },
  });
  if (!batch) throw notFound('Đã quá thời gian hoàn tác');
  let restored = 0;
  for (const entry of batch.snapshot as unknown as UndoEntry[]) {
    const access = await requireTask(userId, entry.id, 'MEMBER', { includeDeleted: true }).catch(
      () => null,
    );
    if (!access || access.task.version !== entry.versionAfter) continue;
    await prisma.$transaction(async (tx) => {
      if (access.task.completedAt && !entry.fields.completedAt) await retractNextTask(tx, entry.id);
      await commitTask(tx, access.task, entry.fields);
      await tx.taskLabel.deleteMany({
        where: { taskId: entry.id, labelId: { notIn: entry.labelIds } },
      });
      await recordActivity(tx, entry.id, userId, 'RESTORED');
    });
    announceTask(userId, access.task);
    restored += 1;
  }
  await prisma.undoBatch.delete({ where: { id: undoId } });
  return { restored };
}

export async function restoreTask(userId: string, id: string): Promise<void> {
  const { task } = await requireTask(userId, id, 'MEMBER', { includeDeleted: true });
  if (!task.deletedAt) return;
  await prisma.$transaction(async (tx) => {
    await commitTask(tx, task, { deletedAt: null });
    await recordActivity(tx, id, userId, 'RESTORED');
  });
  announceTask(userId, task);
}

export async function purgeTasks(where: Prisma.TaskWhereInput): Promise<number> {
  const files = await prisma.attachment.findMany({ where: { task: where } });
  const { count } = await prisma.task.deleteMany({ where });
  await removeFiles(files.map(({ storageKey }) => storageKey));
  return count;
}

export async function purgeTask(userId: string, id: string): Promise<void> {
  const { task } = await requireTask(userId, id, 'MEMBER', { includeDeleted: true });
  if (!task.deletedAt) throw badRequest('NOT_IN_TRASH', 'Hãy chuyển việc vào thùng rác trước');
  await purgeTasks({ id });
}

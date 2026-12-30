import { type Recurrence, nextOccurrence } from '@stack-task/shared';
import type { AccessibleTask } from '../../lib/access';
import type { Transaction } from '../../lib/prisma';
import { recordActivity } from './activity';
import { nextPosition } from './task.position';

export async function spawnNextTask(
  tx: Transaction,
  task: AccessibleTask,
  actorId: string,
  today: string,
): Promise<void> {
  const rule = task.recurrence as Recurrence | null;
  const dueDate = rule && nextOccurrence(task.dueDate, today, rule);
  const status = task.project.statuses.find(({ category }) => category === 'TODO');
  if (!rule || !dueDate || !status) return;
  const alreadySpawned = await tx.task.count({ where: { recurrenceSourceId: task.id } });
  if (alreadySpawned > 0) return;
  const [labels, subtasks] = await Promise.all([
    tx.taskLabel.findMany({ where: { taskId: task.id } }),
    tx.subtask.findMany({ where: { taskId: task.id } }),
  ]);
  const next = await tx.task.create({
    data: {
      projectId: task.projectId,
      statusId: status.id,
      title: task.title,
      description: task.description,
      priority: task.priority,
      dueDate,
      dueTime: task.dueTime,
      estimateMinutes: task.estimateMinutes,
      assigneeId: task.assigneeId,
      createdById: task.createdById,
      recurrence: { ...rule },
      recurrenceSourceId: task.id,
      position: await nextPosition(tx, status.id),
      labels: { create: labels.map(({ labelId }) => ({ labelId })) },
      subtasks: { create: subtasks.map(({ title, position }) => ({ title, position })) },
    },
  });
  await recordActivity(tx, next.id, actorId, 'CREATED');
}

export async function retractNextTask(tx: Transaction, taskId: string): Promise<void> {
  await tx.task.deleteMany({
    where: { recurrenceSourceId: taskId, version: 1, completedAt: null },
  });
}

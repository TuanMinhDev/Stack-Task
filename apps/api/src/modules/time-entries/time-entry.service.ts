import type { TimeEntry } from '@stack-task/shared';
import type { Prisma } from '../../generated/prisma/client';
import { requireTask } from '../../lib/access';
import { notFound } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { announceTask } from '../tasks/task.service';
import type { CreateTimeEntryInput } from './time-entry.schema';

const include = { task: { select: { title: true } } } satisfies Prisma.TimeEntryInclude;

type TimeEntryRow = Prisma.TimeEntryGetPayload<{ include: typeof include }>;

const toTimeEntry = (row: TimeEntryRow): TimeEntry => ({
  id: row.id,
  taskId: row.taskId,
  taskTitle: row.task.title,
  kind: row.kind,
  startedAt: row.startedAt.toISOString(),
  seconds: row.seconds,
});

export async function listTimeEntries(userId: string, taskId: string): Promise<TimeEntry[]> {
  await requireTask(userId, taskId);
  const rows = await prisma.timeEntry.findMany({
    where: { taskId, userId },
    include,
    orderBy: { startedAt: 'desc' },
    take: 100,
  });
  return rows.map(toTimeEntry);
}

export async function createTimeEntry(userId: string, input: CreateTimeEntryInput) {
  const { task } = await requireTask(userId, input.taskId, 'MEMBER');
  const existing = input.id
    ? await prisma.timeEntry.findFirst({ where: { id: input.id, userId }, include })
    : null;
  if (existing) return toTimeEntry(existing);
  const row = await prisma.timeEntry.create({
    data: { ...input, startedAt: new Date(input.startedAt), userId },
    include,
  });
  announceTask(userId, task);
  return toTimeEntry(row);
}

export async function deleteTimeEntry(userId: string, id: string): Promise<void> {
  const { count } = await prisma.timeEntry.deleteMany({ where: { id, userId } });
  if (count === 0) throw notFound('Không tìm thấy lượt ghi giờ');
}

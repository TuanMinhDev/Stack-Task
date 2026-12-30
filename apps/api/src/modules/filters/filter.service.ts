import { type SavedFilter, type Task, type TaskFilterCriteria, addDays } from '@stack-task/shared';
import type { Prisma } from '../../generated/prisma/client';
import { requireMember } from '../../lib/access';
import { localNow } from '../../lib/clock';
import { notFound } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { findTasks } from '../tasks/task.query';
import type { CreateFilterInput, RunFilterInput } from './filter.schema';

function dueCondition(due: TaskFilterCriteria['due'], today: string): Prisma.TaskWhereInput {
  if (due === 'OVERDUE') return { dueDate: { lt: today }, completedAt: null };
  if (due === 'TODAY') return { dueDate: today };
  if (due === 'WEEK') return { dueDate: { gte: today, lte: addDays(today, 7) } };
  return due === 'NONE' ? { dueDate: null } : {};
}

const anyOf = <T>(values: T[] | undefined) => (values?.length ? { in: values } : undefined);

export async function runFilter(userId: string, input: RunFilterInput): Promise<Task[]> {
  const { workspaceId, criteria } = input;
  await requireMember(userId, workspaceId);
  const { today } = await localNow(userId);
  return findTasks(
    {
      deletedAt: null,
      project: { workspaceId, archivedAt: null },
      projectId: anyOf(criteria.projectIds),
      assigneeId: anyOf(criteria.assigneeIds),
      priority: anyOf(criteria.priorities),
      status: { category: anyOf(criteria.categories) },
      ...(criteria.labelIds?.length
        ? { labels: { some: { labelId: { in: criteria.labelIds } } } }
        : {}),
      ...(criteria.text ? { title: { contains: criteria.text } } : {}),
      ...dueCondition(criteria.due, today),
    },
    [{ dueDate: 'asc' }, { createdAt: 'desc' }],
  );
}

function toSavedFilter(row: Prisma.SavedFilterGetPayload<object>): SavedFilter {
  const { id, workspaceId, name } = row;
  return { id, workspaceId, name, criteria: row.criteria as TaskFilterCriteria };
}

export async function listFilters(userId: string, workspaceId: string): Promise<SavedFilter[]> {
  await requireMember(userId, workspaceId);
  const rows = await prisma.savedFilter.findMany({
    where: { userId, workspaceId },
    orderBy: { createdAt: 'asc' },
  });
  return rows.map(toSavedFilter);
}

export async function createFilter(userId: string, input: CreateFilterInput): Promise<SavedFilter> {
  await requireMember(userId, input.workspaceId);
  return toSavedFilter(await prisma.savedFilter.create({ data: { ...input, userId } }));
}

export async function deleteFilter(userId: string, id: string): Promise<void> {
  const { count } = await prisma.savedFilter.deleteMany({ where: { id, userId } });
  if (count === 0) throw notFound('Không tìm thấy bộ lọc');
}

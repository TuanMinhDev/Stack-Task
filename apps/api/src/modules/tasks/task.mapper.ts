import type { Recurrence, Task } from '@stack-task/shared';
import type { Prisma } from '../../generated/prisma/client';
import { toUserSummary, userSelect } from '../../lib/user-summary';

const referenceSelect = { id: true, title: true, completedAt: true, deletedAt: true } as const;

export const taskInclude = {
  project: { select: { workspaceId: true, name: true, color: true } },
  status: { select: { category: true } },
  assignee: { select: userSelect },
  createdBy: { select: userSelect },
  labels: { include: { label: true } },
  subtasks: { orderBy: { position: 'asc' } },
  blockedBy: { include: { blocker: { select: referenceSelect } } },
  blocks: { include: { task: { select: referenceSelect } } },
  timeEntries: { select: { seconds: true } },
  _count: { select: { comments: true, attachments: true } },
} satisfies Prisma.TaskInclude;

export type TaskRow = Prisma.TaskGetPayload<{ include: typeof taskInclude }>;

interface Reference {
  id: string;
  title: string;
  completedAt: Date | null;
  deletedAt: Date | null;
}

function toReferences(rows: Reference[]) {
  return rows
    .filter(({ deletedAt }) => !deletedAt)
    .map(({ id, title, completedAt }) => ({ id, title, isDone: completedAt !== null }));
}

export function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    workspaceId: row.project.workspaceId,
    projectId: row.projectId,
    projectName: row.project.name,
    projectColor: row.project.color,
    statusId: row.statusId,
    statusCategory: row.status.category,
    title: row.title,
    description: row.description,
    priority: row.priority,
    dueDate: row.dueDate,
    dueTime: row.dueTime,
    estimateMinutes: row.estimateMinutes,
    trackedSeconds: row.timeEntries.reduce((total, { seconds }) => total + seconds, 0),
    position: row.position,
    assignee: row.assignee && toUserSummary(row.assignee),
    createdBy: toUserSummary(row.createdBy),
    completedAt: row.completedAt?.toISOString() ?? null,
    reviewState: row.reviewState,
    reviewNote: row.reviewNote,
    recurrence: row.recurrence as Recurrence | null,
    labels: row.labels.map(({ label }) => label),
    subtasks: row.subtasks.map(({ id, title, isDone, position }) => ({
      id,
      title,
      isDone,
      position,
    })),
    blockedBy: toReferences(row.blockedBy.map(({ blocker }) => blocker)),
    blocks: toReferences(row.blocks.map(({ task }) => task)),
    commentCount: row._count.comments,
    attachmentCount: row._count.attachments,
    version: row.version,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    deletedAt: row.deletedAt?.toISOString() ?? null,
  };
}

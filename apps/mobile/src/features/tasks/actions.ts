import type {
  BulkResult,
  Label,
  Priority,
  Project,
  ProjectStatus,
  Recurrence,
  Subtask,
  Task,
  UserSummary,
} from '@stack-task/shared';
import { createId } from '@/lib/id';
import { ConflictError, editableFields, sendOrQueue } from '@/features/sync/outbox';
import { ApiError, api, messageOf } from '@/lib/api-client';
import { useOutbox } from '@/stores/outbox-store';
import { useSession } from '@/stores/session-store';
import { showToast } from '@/stores/toast-store';
import { addTask, dropTasks, findCachedTask, patchTask, patchTasks, refreshTasks } from './cache';

export interface TaskEdit {
  title?: string;
  description?: string;
  priority?: Priority;
  dueDate?: string | null;
  dueTime?: string | null;
  estimateMinutes?: number | null;
  recurrence?: Recurrence | null;
  assignee?: UserSummary | null;
  labels?: Label[];
  status?: ProjectStatus;
  project?: Project;
}

export interface NewTask extends Omit<TaskEdit, 'project'> {
  title: string;
  project: Project;
  subtasks?: string[];
}

function offerReview(error: unknown): boolean {
  if (!(error instanceof ApiError) || error.code !== 'REVIEW_REQUIRED' || !error.taskId)
    return false;
  const { taskId } = error;
  showToast(error.message, {
    tone: 'error',
    action: { label: 'Gửi duyệt', onPress: () => void callTask(`/tasks/${taskId}/review`) },
  });
  return true;
}

export function reportError(error: unknown): void {
  if (offerReview(error)) return refreshTasks();
  const isConflict = error instanceof ConflictError;
  showToast(isConflict ? 'Có người vừa sửa việc này, hãy chọn bản giữ lại' : messageOf(error), {
    tone: 'error',
  });
  refreshTasks();
}

async function settle<T>(work: Promise<T | null>, onSuccess?: (result: T) => void) {
  try {
    const result = await work;
    if (result !== null) onSuccess?.(result);
    if (result !== null) refreshTasks();
    return result;
  } catch (error) {
    reportError(error);
    return null;
  }
}

function toRequest(edit: TaskEdit): Record<string, unknown> {
  const { assignee, labels, status, project, ...fields } = edit;
  return {
    ...fields,
    ...(assignee === undefined ? {} : { assigneeId: assignee?.id ?? null }),
    ...(labels === undefined ? {} : { labelIds: labels.map(({ id }) => id) }),
    ...(status === undefined ? {} : { statusId: status.id }),
    ...(project === undefined ? {} : { projectId: project.id }),
  };
}

export function statusPatch(status: ProjectStatus, task: Pick<Task, 'completedAt'>): Partial<Task> {
  const isDone = status.category === 'DONE';
  return {
    statusId: status.id,
    statusCategory: status.category,
    completedAt: isDone ? (task.completedAt ?? new Date().toISOString()) : null,
    reviewState: status.category === 'REVIEW' ? 'PENDING' : 'NONE',
  };
}

function toPatch(edit: TaskEdit, task: Task): Partial<Task> {
  const { status, project, ...fields } = edit;
  const moved = project && {
    projectId: project.id,
    projectName: project.name,
    projectColor: project.color,
    workspaceId: project.workspaceId,
  };
  const time = edit.dueDate === null ? { dueTime: null } : {};
  return { ...fields, ...time, ...(status ? statusPatch(status, task) : {}), ...moved };
}

export async function editTask(task: Task, edit: TaskEdit): Promise<void> {
  const latest = findCachedTask(task.id) ?? task;
  const changes = toRequest(edit);
  const base = editableFields(latest);
  patchTask(task.id, toPatch(edit, latest));
  await settle(
    sendOrQueue<Task>({
      label: 'Sửa việc',
      title: latest.title,
      method: 'PATCH',
      path: `/tasks/${task.id}`,
      edit: { taskId: task.id, changes, base, baseVersion: latest.version },
    }),
    (saved) => patchTask(saved.id, saved),
  );
}

export function buildTask(input: NewTask): Task {
  const user = useSession.getState().user!;
  const { project, status, subtasks = [] } = input;
  const target = status ?? project.statuses.find(({ category }) => category === 'TODO')!;
  const now = new Date().toISOString();
  return {
    id: createId(),
    workspaceId: project.workspaceId,
    projectId: project.id,
    projectName: project.name,
    projectColor: project.color,
    statusId: target.id,
    statusCategory: target.category,
    title: input.title,
    description: input.description ?? '',
    priority: input.priority ?? 'NORMAL',
    dueDate: input.dueDate ?? null,
    dueTime: input.dueDate ? (input.dueTime ?? null) : null,
    estimateMinutes: input.estimateMinutes ?? null,
    trackedSeconds: 0,
    position: Date.now(),
    assignee: input.assignee ?? null,
    createdBy: { id: user.id, name: user.name, avatarVersion: user.avatarVersion },
    completedAt: null,
    reviewState: 'NONE',
    reviewNote: null,
    recurrence: input.recurrence ?? null,
    labels: input.labels ?? [],
    subtasks: subtasks.map((title, position) => ({
      id: createId(),
      title,
      isDone: false,
      position,
    })),
    blockedBy: [],
    blocks: [],
    commentCount: 0,
    attachmentCount: 0,
    version: 1,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}

export async function createTask(input: NewTask): Promise<Task> {
  const task = buildTask(input);
  addTask(task, useSession.getState().user!.id);
  const { title, description, priority, dueDate, dueTime, estimateMinutes, recurrence } = task;
  await settle(
    sendOrQueue<Task>({
      label: 'Thêm việc',
      title,
      method: 'POST',
      path: '/tasks',
      body: {
        id: task.id,
        projectId: task.projectId,
        statusId: task.statusId,
        assigneeId: task.assignee?.id ?? null,
        labelIds: task.labels.map(({ id }) => id),
        subtasks: task.subtasks.map((subtask) => subtask.title),
        ...{ title, description, priority, dueDate, dueTime, estimateMinutes, recurrence },
      },
    }),
    (saved) => patchTask(saved.id, saved),
  );
  return task;
}

type BulkAction =
  | { type: 'COMPLETE' }
  | { type: 'DELETE' }
  | {
      type: 'UPDATE';
      changes: {
        priority?: Priority;
        dueDate?: string | null;
        assigneeId?: string | null;
        addLabelId?: string;
      };
    };

async function undo(undoId: string): Promise<void> {
  try {
    await api.post(`/tasks/undo/${undoId}`);
    showToast('Đã hoàn tác');
  } catch (error) {
    showToast(messageOf(error), { tone: 'error' });
  }
  refreshTasks();
}

export async function runBulk(tasks: Task[], action: BulkAction, message: string): Promise<void> {
  const ids = tasks.map(({ id }) => id);
  const completedAt = new Date().toISOString();
  if (action.type === 'DELETE') dropTasks(ids);
  if (action.type === 'COMPLETE') {
    patchTasks(ids, () => ({ completedAt, statusCategory: 'DONE' }));
  }
  if (action.type === 'UPDATE') {
    const { priority, dueDate } = action.changes;
    patchTasks(ids, (task) => ({
      priority: priority ?? task.priority,
      ...(dueDate === undefined ? {} : { dueDate }),
    }));
  }
  const reviewTaskId = tasks.length === 1 ? tasks[0]!.id : undefined;
  const wasQueued = useOutbox.getState().items.length;
  const result = await settle(
    sendOrQueue<BulkResult>({
      label: message,
      title: tasks.length === 1 ? tasks[0]!.title : `${tasks.length} việc`,
      method: 'POST',
      path: '/tasks/bulk',
      body: { taskIds: ids, action },
    }).catch((error: unknown) => {
      if (error instanceof ApiError) error.taskId = reviewTaskId;
      throw error;
    }),
  );
  if (!result) {
    if (useOutbox.getState().items.length > wasQueued) showToast(`${message}, sẽ gửi khi có mạng`);
    return;
  }
  const { undoId, failed } = result;
  const suffix = failed.length > 0 ? `, ${failed.length} việc không làm được` : '';
  showToast(`${message}${suffix}`, {
    action: undoId ? { label: 'Hoàn tác', onPress: () => void undo(undoId) } : undefined,
  });
}

export const completeTask = (task: Task) =>
  runBulk([task], { type: 'COMPLETE' }, 'Đã xong một việc');

export const postponeTask = (task: Task, dueDate: string) =>
  runBulk([task], { type: 'UPDATE', changes: { dueDate } }, 'Đã dời hạn');

export const deleteTasks = (tasks: Task[]) =>
  runBulk(tasks, { type: 'DELETE' }, 'Đã chuyển vào thùng rác');

export async function moveTask(task: Task, status: ProjectStatus, afterId: string | null) {
  await settle(
    sendOrQueue<Task>({
      label: 'Chuyển cột',
      title: task.title,
      method: 'POST',
      path: `/tasks/${task.id}/move`,
      body: { statusId: status.id, afterId },
    }),
  );
}

export async function changeSubtasks(
  task: Task,
  subtasks: Subtask[],
  request: { method: 'POST' | 'PATCH' | 'DELETE' | 'PUT'; path: string; body?: unknown },
): Promise<void> {
  patchTask(task.id, { subtasks });
  await settle(
    sendOrQueue<Task>({
      label: 'Sửa việc con',
      title: task.title,
      method: request.method,
      path: `/tasks/${task.id}/subtasks${request.path}`,
      body: request.body,
    }),
    (saved) => patchTask(saved.id, saved),
  );
}

export async function callTask(path: string, body?: unknown, method: 'POST' | 'DELETE' = 'POST') {
  return settle(
    method === 'POST' ? api.post<Task>(path, body) : api.delete<Task>(path),
    (saved) => saved && patchTask(saved.id, saved),
  );
}

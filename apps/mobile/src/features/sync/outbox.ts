import { type FieldValues, type Task, findConflicts } from '@stack-task/shared';
import { createId } from '@/lib/id';
import { ApiError, NetworkError, request } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';
import { getTokens } from '@/lib/tokens';
import { type OutboxItem, useOutbox } from '@/stores/outbox-store';

export type OutboxRequest = Omit<OutboxItem, 'id' | 'status'>;

export class ConflictError extends Error {
  constructor(readonly current: Task) {
    super('Việc này vừa được người khác sửa');
  }
}

export function editableFields(task: Task): FieldValues {
  return {
    title: task.title,
    description: task.description,
    priority: task.priority,
    dueDate: task.dueDate,
    dueTime: task.dueTime,
    estimateMinutes: task.estimateMinutes,
    assigneeId: task.assignee?.id ?? null,
    statusId: task.statusId,
    projectId: task.projectId,
    recurrence: task.recurrence,
    labelIds: task.labels.map(({ id }) => id),
  };
}

function conflictOf(error: unknown): Task | null {
  if (!(error instanceof ApiError) || error.code !== 'VERSION_CONFLICT') return null;
  return (error.details as { task?: Task } | undefined)?.task ?? null;
}

async function sendEdit(path: string, edit: NonNullable<OutboxItem['edit']>): Promise<Task> {
  const { changes, base } = edit;
  let { baseVersion } = edit;
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await request<Task>('PATCH', path, { changes, baseVersion });
    } catch (error) {
      const current = conflictOf(error);
      if (!current || attempt === 3) throw error;
      if (findConflicts(changes, base, editableFields(current)).length > 0) {
        throw new ConflictError(current);
      }
      baseVersion = current.version;
    }
  }
}

function send<T>({ method, path, body, edit }: OutboxRequest): Promise<T> {
  return edit ? (sendEdit(path, edit) as Promise<T>) : request<T>(method, path, body);
}

function conflictState(item: OutboxRequest, current: Task): Partial<OutboxItem> {
  const { changes, base } = item.edit!;
  const fields = findConflicts(changes, base, editableFields(current));
  return { status: 'conflict', conflict: { fields, current } };
}

export async function sendOrQueue<T>(item: OutboxRequest): Promise<T | null> {
  const { items, enqueue } = useOutbox.getState();
  const queued: OutboxItem = { ...item, id: createId(), status: 'pending' };
  if (items.some(({ status }) => status === 'pending')) {
    enqueue(queued);
    void flushOutbox();
    return null;
  }
  try {
    return await send<T>(item);
  } catch (error) {
    if (error instanceof NetworkError) {
      enqueue(queued);
      return null;
    }
    if (error instanceof ConflictError) {
      enqueue({ ...queued, ...conflictState(item, error.current) });
    }
    throw error;
  }
}

export async function flushOutbox(): Promise<void> {
  const { isFlushing } = useOutbox.getState();
  const nextPending = () => useOutbox.getState().items.find(({ status }) => status === 'pending');
  if (isFlushing || !nextPending() || !getTokens()) return;
  useOutbox.setState({ isFlushing: true });
  let sent = 0;
  try {
    for (let item = nextPending(); item; item = nextPending()) {
      const { update, remove } = useOutbox.getState();
      try {
        await send(item);
        remove(item.id);
        sent += 1;
      } catch (error) {
        if (error instanceof NetworkError) break;
        if (error instanceof ApiError && error.status === 401) break;
        if (error instanceof ConflictError) update(item.id, conflictState(item, error.current));
        else update(item.id, { status: 'failed', message: (error as Error).message });
      }
    }
  } finally {
    useOutbox.setState({ isFlushing: false });
  }
  if (sent > 0 || !nextPending()) await queryClient.invalidateQueries();
}

export function keepMine(item: OutboxItem): void {
  if (!item.edit || !item.conflict) return;
  const { current } = item.conflict;
  const edit = { ...item.edit, base: editableFields(current), baseVersion: current.version };
  useOutbox.getState().update(item.id, { edit, conflict: undefined, status: 'pending' });
  void flushOutbox();
}

export function discard(item: OutboxItem): void {
  useOutbox.getState().remove(item.id);
  void queryClient.invalidateQueries();
}

export function retry(item: OutboxItem): void {
  useOutbox.getState().update(item.id, { status: 'pending', message: undefined });
  void flushOutbox();
}

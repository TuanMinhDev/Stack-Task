import type { Task } from '@stack-task/shared';
import { queryClient } from '@/lib/query-client';

const isTask = (value: unknown): value is Task =>
  typeof value === 'object' && value !== null && 'statusCategory' in value;

export const taskKeys = {
  mine: ['tasks', 'mine'] as const,
  project: (id: string) => ['tasks', 'project', id] as const,
  detail: (id: string) => ['tasks', 'detail', id] as const,
  stack: ['tasks', 'stack'] as const,
  suggestions: ['tasks', 'suggestions'] as const,
  trash: ['tasks', 'trash'] as const,
};

function mapCaches(transform: (tasks: Task[]) => Task[]): void {
  for (const [key, data] of queryClient.getQueriesData<Task | Task[]>({ queryKey: ['tasks'] })) {
    if (Array.isArray(data)) queryClient.setQueryData(key, transform(data));
    else if (isTask(data)) queryClient.setQueryData(key, transform([data])[0] ?? data);
  }
}

export function patchTask(id: string, patch: Partial<Task>): void {
  mapCaches((tasks) => tasks.map((task) => (task.id === id ? { ...task, ...patch } : task)));
}

export function patchTasks(ids: string[], change: (task: Task) => Partial<Task>): void {
  mapCaches((tasks) =>
    tasks.map((task) => (ids.includes(task.id) ? { ...task, ...change(task) } : task)),
  );
}

export function dropTasks(ids: string[]): void {
  for (const [key, data] of queryClient.getQueriesData<Task | Task[]>({ queryKey: ['tasks'] })) {
    if (!Array.isArray(data)) continue;
    queryClient.setQueryData(
      key,
      data.filter(({ id }) => !ids.includes(id)),
    );
  }
}

export function addTask(task: Task, userId: string): void {
  const append = (tasks: Task[] | undefined) =>
    tasks && !tasks.some(({ id }) => id === task.id) ? [...tasks, task] : tasks;
  queryClient.setQueryData(taskKeys.project(task.projectId), append);
  if (task.assignee?.id === userId) queryClient.setQueryData(taskKeys.mine, append);
  queryClient.setQueryData(taskKeys.detail(task.id), task);
}

export function findCachedTask(id: string): Task | undefined {
  for (const [, data] of queryClient.getQueriesData<Task | Task[]>({ queryKey: ['tasks'] })) {
    const found = Array.isArray(data)
      ? data.find((task) => task.id === id)
      : isTask(data) && data.id === id
        ? data
        : undefined;
    if (found) return found;
  }
  return undefined;
}

export function refreshTasks(): void {
  for (const key of ['tasks', 'projects', 'days', 'activities', 'reports']) {
    void queryClient.invalidateQueries({ queryKey: [key] });
  }
}

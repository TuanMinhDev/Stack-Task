import type { DaySummary, Task } from '@stack-task/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { sendOrQueue } from '@/features/sync/outbox';
import { reportError } from '@/features/tasks/actions';
import { taskKeys } from '@/features/tasks/cache';
import { api } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';

const isOpen = ({ completedAt, deletedAt }: Task) => !completedAt && !deletedAt;

export function useStack() {
  const query = useQuery({
    queryKey: taskKeys.stack,
    queryFn: () => api.get<Task[]>('/stack'),
  });
  return { ...query, stack: (query.data ?? []).filter(isOpen) };
}

export function useSuggestions() {
  return useQuery({
    queryKey: taskKeys.suggestions,
    queryFn: () => api.get<Task[]>('/stack/suggestions'),
  });
}

export async function saveStack(tasks: Task[]): Promise<void> {
  queryClient.setQueryData(taskKeys.stack, tasks);
  const ids = tasks.map(({ id }) => id);
  try {
    const saved = await sendOrQueue<Task[]>({
      label: 'Sắp xếp chồng việc',
      title: `${tasks.length} việc`,
      method: 'PUT',
      path: '/stack',
      body: { ids },
      replaceKey: 'stack',
    });
    if (saved) await queryClient.invalidateQueries({ queryKey: taskKeys.suggestions });
  } catch (error) {
    reportError(error);
  }
}

export async function toggleInStack(task: Task): Promise<boolean> {
  const current =
    queryClient.getQueryData<Task[]>(taskKeys.stack) ?? (await api.get<Task[]>('/stack'));
  const isInside = current.some(({ id }) => id === task.id);
  await saveStack(isInside ? current.filter(({ id }) => id !== task.id) : [...current, task]);
  return !isInside;
}

export function useDay(date: string) {
  return useQuery({
    queryKey: ['days', date],
    queryFn: () => api.get<DaySummary>(`/days/${date}`),
  });
}

export function useDayActions(date: string) {
  const onSuccess = async (summary: DaySummary) => {
    queryClient.setQueryData(['days', date], summary);
    await queryClient.invalidateQueries({ queryKey: ['tasks'] });
  };
  return {
    plan: useMutation({
      mutationFn: (taskIds: string[]) => api.put<DaySummary>(`/days/${date}/plan`, { taskIds }),
      onSuccess,
    }),
    review: useMutation({
      mutationFn: (reflection: string) =>
        api.put<DaySummary>(`/days/${date}/review`, { reflection }),
      onSuccess,
    }),
  };
}

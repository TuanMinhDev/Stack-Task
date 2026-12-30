import type { SavedFilter, Task, TaskFilterCriteria } from '@stack-task/shared';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';

export function useSavedFilters(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ['filters', workspaceId],
    queryFn: () => api.get<SavedFilter[]>(`/filters?workspaceId=${workspaceId}`),
    enabled: Boolean(workspaceId),
  });
}

export function useFilteredTasks(workspaceId: string | undefined, criteria: TaskFilterCriteria) {
  return useQuery({
    queryKey: ['tasks', 'filter', workspaceId, criteria],
    queryFn: () => api.post<Task[]>('/filters/run', { workspaceId, criteria }),
    enabled: Boolean(workspaceId),
    placeholderData: keepPreviousData,
  });
}

export function useFilterActions() {
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ['filters'] });
  return {
    save: useMutation({
      mutationFn: (input: Omit<SavedFilter, 'id'>) => api.post<SavedFilter>('/filters', input),
      onSuccess,
    }),
    remove: useMutation({
      mutationFn: (id: string) => api.delete<void>(`/filters/${id}`),
      onSuccess,
    }),
  };
}

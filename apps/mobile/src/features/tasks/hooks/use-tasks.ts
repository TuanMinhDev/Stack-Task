import type { Activity, Task, TimeEntry } from '@stack-task/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { findCachedTask, taskKeys } from '../cache';

export function useMyTasks() {
  return useQuery({
    queryKey: taskKeys.mine,
    queryFn: () => api.get<Task[]>('/tasks?scope=mine'),
  });
}

export function useProjectTasks(projectId: string) {
  return useQuery({
    queryKey: taskKeys.project(projectId),
    queryFn: () => api.get<Task[]>(`/tasks?scope=project&projectId=${projectId}`),
  });
}

export function useTask(id: string) {
  return useQuery({
    queryKey: taskKeys.detail(id),
    queryFn: () => api.get<Task>(`/tasks/${id}`),
    placeholderData: () => findCachedTask(id),
  });
}

export function useTrash() {
  return useQuery({
    queryKey: taskKeys.trash,
    queryFn: () => api.get<Task[]>('/tasks?scope=trash'),
  });
}

export function useActivities(taskId: string, isEnabled: boolean) {
  return useQuery({
    queryKey: ['activities', taskId],
    queryFn: () => api.get<Activity[]>(`/tasks/${taskId}/activities`),
    enabled: isEnabled,
  });
}

export function useTimeEntries(taskId: string) {
  return useQuery({
    queryKey: ['time-entries', taskId],
    queryFn: () => api.get<TimeEntry[]>(`/time-entries?taskId=${taskId}`),
  });
}

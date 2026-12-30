import type { PersonalReport, WorkspaceReport } from '@stack-task/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';

export function usePersonalReport(days: number, isEnabled: boolean) {
  return useQuery({
    queryKey: ['reports', 'me', days],
    queryFn: () => api.get<PersonalReport>(`/reports/me?days=${days}`),
    placeholderData: keepPreviousData,
    enabled: isEnabled,
  });
}

export function useWorkspaceReport(workspaceId: string | undefined, days: number) {
  return useQuery({
    queryKey: ['reports', workspaceId, days],
    queryFn: () => api.get<WorkspaceReport>(`/reports/workspaces/${workspaceId}?days=${days}`),
    placeholderData: keepPreviousData,
    enabled: Boolean(workspaceId),
  });
}

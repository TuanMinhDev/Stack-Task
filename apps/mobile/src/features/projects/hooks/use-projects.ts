import type { Project, StatusCategory } from '@stack-task/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';

export interface ProjectInput {
  name: string;
  description: string;
  color: string;
  icon: string;
  requiresReview: boolean;
}

export interface StatusDraft {
  id?: string;
  name: string;
  color: string;
  category: StatusCategory;
}

export function useProjects({ archived = false } = {}) {
  return useQuery({
    queryKey: ['projects', 'list', { archived }],
    queryFn: () => api.get<Project[]>(`/projects?archived=${archived}`),
  });
}

export function useProject(id: string | undefined) {
  const { data: projects } = useProjects();
  return useQuery({
    queryKey: ['projects', 'detail', id],
    queryFn: () => api.get<Project>(`/projects/${id}`),
    enabled: Boolean(id),
    placeholderData: () => projects?.find((project) => project.id === id),
  });
}

const onSuccess = async () => {
  await queryClient.invalidateQueries({ queryKey: ['projects'] });
  await queryClient.invalidateQueries({ queryKey: ['tasks'] });
};

export function useCreateProject() {
  return useMutation({
    mutationFn: (input: ProjectInput & { workspaceId: string }) =>
      api.post<Project>('/projects', input),
    onSuccess,
  });
}

export function useProjectActions(id: string) {
  return {
    update: useMutation({
      mutationFn: (input: Partial<ProjectInput> & { isArchived?: boolean }) =>
        api.patch<Project>(`/projects/${id}`, input),
      onSuccess,
    }),
    remove: useMutation({ mutationFn: () => api.delete<void>(`/projects/${id}`), onSuccess }),
    saveStatuses: useMutation({
      mutationFn: (statuses: StatusDraft[]) =>
        api.put<Project>(`/projects/${id}/statuses`, { statuses }),
      onSuccess,
    }),
  };
}

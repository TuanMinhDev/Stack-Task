import type { Project, Task, Template, TemplateKind } from '@stack-task/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';

export function useTemplates(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ['templates', workspaceId],
    queryFn: () => api.get<Template[]>(`/templates?workspaceId=${workspaceId}`),
    enabled: Boolean(workspaceId),
  });
}

const refresh = (...keys: string[]) =>
  Promise.all(keys.map((key) => queryClient.invalidateQueries({ queryKey: [key] })));

interface ApplyProjectInput {
  templateId: string;
  workspaceId: string;
  name: string;
  startDate: string;
}

export function useApplyProjectTemplate() {
  return useMutation({
    mutationFn: ({ templateId, ...input }: ApplyProjectInput) =>
      api.post<Project>(`/templates/${templateId}/projects`, input),
    onSuccess: () => refresh('projects', 'tasks'),
  });
}

export function useApplyTaskTemplate() {
  return useMutation({
    mutationFn: ({
      templateId,
      ...input
    }: Record<'templateId' | 'projectId' | 'startDate', string>) =>
      api.post<Task>(`/templates/${templateId}/tasks`, input),
    onSuccess: () => refresh('projects', 'tasks'),
  });
}

export function useSaveTemplate() {
  return useMutation({
    mutationFn: (input: {
      kind: TemplateKind;
      sourceId: string;
      name: string;
      description: string;
    }) => api.post<Template>('/templates', input),
    onSuccess: () => refresh('templates'),
  });
}

export function useDeleteTemplate() {
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/templates/${id}`),
    onSuccess: () => refresh('templates'),
  });
}

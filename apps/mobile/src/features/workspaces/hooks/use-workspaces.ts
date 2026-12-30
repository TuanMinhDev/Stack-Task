import { type Label, type Member, type Role, type Workspace, hasRole } from '@stack-task/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';
import { useWorkspaceStore } from '@/stores/workspace-store';

const refresh = (...keys: string[]) =>
  Promise.all(keys.map((key) => queryClient.invalidateQueries({ queryKey: [key] })));

export function useWorkspaces() {
  return useQuery({
    queryKey: ['workspaces'],
    queryFn: () => api.get<Workspace[]>('/workspaces'),
  });
}

export function useWorkspace(id: string | null | undefined): Workspace | undefined {
  const { data } = useWorkspaces();
  return data?.find((workspace) => workspace.id === id);
}

export function useCurrentWorkspace(): Workspace | undefined {
  const { data } = useWorkspaces();
  const workspaceId = useWorkspaceStore((state) => state.workspaceId);
  return data?.find(({ id }) => id === workspaceId) ?? data?.[0];
}

export function useCan(workspaceId: string | undefined, minimum: Role): boolean {
  const role = useWorkspace(workspaceId)?.role;
  return role !== undefined && hasRole(role, minimum);
}

export function useMembers(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ['members', workspaceId],
    queryFn: () => api.get<Member[]>(`/workspaces/${workspaceId}/members`),
    enabled: Boolean(workspaceId),
  });
}

export function useLabels(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ['labels', workspaceId],
    queryFn: () => api.get<Label[]>(`/labels?workspaceId=${workspaceId}`),
    enabled: Boolean(workspaceId),
  });
}

export function useCreateWorkspace() {
  return useMutation({
    mutationFn: (input: { name: string; color: string }) =>
      api.post<Workspace>('/workspaces', input),
    onSuccess: ({ id }) => {
      useWorkspaceStore.getState().setWorkspace(id);
      return refresh('workspaces');
    },
  });
}

export function useJoinWorkspace() {
  return useMutation({
    mutationFn: (code: string) => api.post<Workspace>('/workspaces/join', { code }),
    onSuccess: ({ id }) => {
      useWorkspaceStore.getState().setWorkspace(id);
      return refresh('workspaces', 'projects');
    },
  });
}

export function useWorkspaceActions(workspaceId: string) {
  const url = `/workspaces/${workspaceId}`;
  const onSuccess = () => refresh('workspaces', 'members', 'projects', 'tasks');
  return {
    update: useMutation({
      mutationFn: (input: { name?: string; color?: string }) => api.patch<Workspace>(url, input),
      onSuccess,
    }),
    remove: useMutation({ mutationFn: () => api.delete<void>(url), onSuccess }),
    resetCode: useMutation({
      mutationFn: () => api.post<Workspace>(`${url}/invite-code`),
      onSuccess,
    }),
    setRole: useMutation({
      mutationFn: ({ userId, role }: { userId: string; role: Role }) =>
        api.patch<void>(`${url}/members/${userId}`, { role }),
      onSuccess,
    }),
    removeMember: useMutation({
      mutationFn: (userId: string) => api.delete<void>(`${url}/members/${userId}`),
      onSuccess,
    }),
    transfer: useMutation({
      mutationFn: (userId: string) => api.post<void>(`${url}/transfer`, { userId }),
      onSuccess,
    }),
  };
}

export function useLabelActions(workspaceId: string) {
  const onSuccess = () => refresh('labels', 'tasks');
  return {
    create: useMutation({
      mutationFn: (input: { name: string; color: string }) =>
        api.post<Label>('/labels', { ...input, workspaceId }),
      onSuccess,
    }),
    update: useMutation({
      mutationFn: ({ id, ...input }: { id: string; name: string; color: string }) =>
        api.patch<Label>(`/labels/${id}`, input),
      onSuccess,
    }),
    remove: useMutation({
      mutationFn: (id: string) => api.delete<void>(`/labels/${id}`),
      onSuccess,
    }),
  };
}

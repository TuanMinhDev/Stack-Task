import type { CurrentUser, SessionInfo } from '@stack-task/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toFormData } from '@/features/attachments/files';
import type { LocalFile } from '@/features/attachments/pick-file';
import { closeSession } from '@/features/auth/session';
import { api } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';
import { useSession } from '@/stores/session-store';

interface ProfileInput {
  name?: string;
  dailyCapacityMinutes?: number;
}

export function useAccountActions() {
  const onSuccess = (user: CurrentUser) => {
    useSession.getState().setUser(user);
    queryClient.setQueryData(['me'], user);
    void queryClient.invalidateQueries();
  };
  return {
    update: useMutation({
      mutationFn: (input: ProfileInput) => api.patch<CurrentUser>('/users/me', input),
      onSuccess,
    }),
    setAvatar: useMutation({
      mutationFn: (file: LocalFile) => api.put<CurrentUser>('/users/me/avatar', toFormData(file)),
      onSuccess,
    }),
    removeAvatar: useMutation({
      mutationFn: () => api.delete<CurrentUser>('/users/me/avatar'),
      onSuccess,
    }),
    changePassword: useMutation({
      mutationFn: (input: { currentPassword: string; newPassword: string }) =>
        api.put<void>('/users/me/password', input),
    }),
    remove: useMutation({
      mutationFn: (password: string) => api.delete<void>('/users/me', { password }),
      onSuccess: closeSession,
    }),
  };
}

export function useSessions() {
  return useQuery({
    queryKey: ['sessions'],
    queryFn: () => api.get<SessionInfo[]>('/auth/sessions'),
  });
}

export function useRevokeSession() {
  return useMutation({
    mutationFn: (id?: string) => api.delete<void>(id ? `/auth/sessions/${id}` : '/auth/sessions'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sessions'] }),
  });
}

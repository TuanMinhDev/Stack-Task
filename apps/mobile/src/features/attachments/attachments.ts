import type { Attachment } from '@stack-task/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { reportError } from '@/features/tasks/actions';
import { api } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';
import { openFile, toFormData } from './files';
import type { LocalFile } from './pick-file';

export function useAttachments(taskId: string) {
  return useQuery({
    queryKey: ['attachments', taskId],
    queryFn: () => api.get<Attachment[]>(`/tasks/${taskId}/attachments`),
  });
}

export function useAttachmentActions(taskId: string) {
  const url = `/tasks/${taskId}/attachments`;
  const options = {
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['attachments', taskId] });
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
    onError: reportError,
  };
  return {
    upload: useMutation({
      mutationFn: (file: LocalFile) => api.post<Attachment>(url, toFormData(file)),
      ...options,
    }),
    remove: useMutation({
      mutationFn: (id: string) => api.delete<void>(`${url}/${id}`),
      ...options,
    }),
  };
}

export async function openAttachment(attachment: Attachment): Promise<void> {
  try {
    await openFile(attachment);
  } catch (error) {
    reportError(error);
  }
}

import type { TaskComment } from '@stack-task/shared';
import { useQuery } from '@tanstack/react-query';
import { createId } from '@/lib/id';
import { sendOrQueue } from '@/features/sync/outbox';
import { reportError } from '@/features/tasks/actions';
import { api } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';
import { useSession } from '@/stores/session-store';

const keyOf = (taskId: string) => ['comments', taskId];

export function useComments(taskId: string) {
  return useQuery({
    queryKey: keyOf(taskId),
    queryFn: () => api.get<TaskComment[]>(`/tasks/${taskId}/comments`),
  });
}

const refresh = (taskId: string) => {
  void queryClient.invalidateQueries({ queryKey: keyOf(taskId) });
  void queryClient.invalidateQueries({ queryKey: ['tasks'] });
};

export async function addComment(
  task: { id: string; title: string },
  body: string,
  mentionIds: string[],
): Promise<void> {
  const { id: userId, name, avatarVersion } = useSession.getState().user!;
  const comment: TaskComment = {
    id: createId(),
    taskId: task.id,
    author: { id: userId, name, avatarVersion },
    body,
    mentionIds,
    createdAt: new Date().toISOString(),
    editedAt: null,
  };
  queryClient.setQueryData<TaskComment[]>(keyOf(task.id), (old = []) => [...old, comment]);
  try {
    const saved = await sendOrQueue({
      label: 'Bình luận',
      title: task.title,
      method: 'POST',
      path: `/tasks/${task.id}/comments`,
      body: { id: comment.id, body, mentionIds },
    });
    if (saved) refresh(task.id);
  } catch (error) {
    reportError(error);
    refresh(task.id);
  }
}

export async function changeComment(
  taskId: string,
  id: string,
  change: { body: string; mentionIds: string[] } | null,
): Promise<void> {
  const url = `/tasks/${taskId}/comments/${id}`;
  try {
    if (change) await api.patch(url, change);
    else await api.delete(url);
  } catch (error) {
    reportError(error);
  }
  refresh(taskId);
}

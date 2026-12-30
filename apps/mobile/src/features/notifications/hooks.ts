import type { NotificationPage } from '@stack-task/shared';
import { useInfiniteQuery, useMutation } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useMyTasks } from '@/features/tasks/hooks/use-tasks';
import { api } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';
import { usePreferences } from '@/stores/preferences-store';
import { scheduleReminders } from './reminders';

export function useNotifications() {
  return useInfiniteQuery({
    queryKey: ['notifications'],
    queryFn: ({ pageParam }) =>
      api.get<NotificationPage>(`/notifications${pageParam ? `?cursor=${pageParam}` : ''}`),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
  });
}

export function useUnreadCount(): number {
  return useNotifications().data?.pages[0]?.unreadCount ?? 0;
}

export function useMarkRead() {
  return useMutation({
    mutationFn: (id?: string) =>
      api.post<void>(id ? `/notifications/${id}/read` : '/notifications/read'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

export function useReminderSync(): void {
  const { data: tasks } = useMyTasks();
  const { remindersEnabled, reminderMinutes, allDayReminderTime } = usePreferences();
  useEffect(() => {
    if (!tasks) return;
    const timer = setTimeout(() => {
      scheduleReminders(tasks, {
        isEnabled: remindersEnabled,
        minutesBefore: reminderMinutes,
        allDayTime: allDayReminderTime,
      }).catch(() => undefined);
    }, 1500);
    return () => clearTimeout(timer);
  }, [tasks, remindersEnabled, reminderMinutes, allDayReminderTime]);
}

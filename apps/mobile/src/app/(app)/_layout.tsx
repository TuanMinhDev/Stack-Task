import type { CurrentUser } from '@stack-task/shared';
import { useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { useReminderSync } from '@/features/notifications/hooks';
import { useNotificationTaps } from '@/features/notifications/notification-taps';
import { usePendingInvite } from '@/features/workspaces/use-pending-invite';
import { useSync } from '@/features/sync/use-sync';
import { useFocusTicker } from '@/features/focus/use-focus';
import { api } from '@/lib/api-client';
import { useSession } from '@/stores/session-store';
import { useColors } from '@/theme';

function useProfileSync() {
  const { data } = useQuery({
    queryKey: ['me'],
    queryFn: () => api.get<CurrentUser>('/users/me'),
  });
  useEffect(() => {
    if (data) useSession.getState().setUser(data);
  }, [data]);
}

export default function AppLayout() {
  const colors = useColors();
  useSync();
  useProfileSync();
  useReminderSync();
  useNotificationTaps();
  useFocusTicker();
  usePendingInvite();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="task/new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="project/new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="workspace/new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="workspace/join" options={{ presentation: 'modal' }} />
      <Stack.Screen name="focus" options={{ presentation: 'fullScreenModal' }} />
    </Stack>
  );
}

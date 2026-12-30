import type { AuthResult } from '@stack-task/shared';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cancelAllReminders } from '@/features/notifications/reminders';
import { api } from '@/lib/api-client';
import { deviceName } from '@/lib/device-name';
import { queryClient } from '@/lib/query-client';
import { saveTokens } from '@/lib/tokens';
import { useFocusStore } from '@/stores/focus-store';
import { useOutbox } from '@/stores/outbox-store';
import { useSession } from '@/stores/session-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

export interface Credentials {
  email: string;
  password: string;
}

async function openSession(result: AuthResult): Promise<void> {
  await clearLocalData();
  await saveTokens(result);
  useSession.getState().setUser(result.user);
}

export async function signIn(credentials: Credentials): Promise<void> {
  const body = { ...credentials, deviceName: deviceName() };
  await openSession(await api.post<AuthResult>('/auth/login', body));
}

export async function signUp(input: Credentials & { name: string }): Promise<void> {
  const body = { ...input, deviceName: deviceName() };
  await openSession(await api.post<AuthResult>('/auth/register', body));
}

async function clearLocalData(): Promise<void> {
  useOutbox.getState().clear();
  useFocusStore.getState().reset();
  useWorkspaceStore.setState({ workspaceId: null, lastProjectId: null });
  queryClient.clear();
  await AsyncStorage.removeItem('stacktask.cache');
  await cancelAllReminders();
}

export async function closeSession(): Promise<void> {
  await saveTokens(null);
  useSession.getState().setUser(null);
  await clearLocalData();
}

export async function signOut(): Promise<void> {
  await api.post('/auth/logout').catch(() => undefined);
  await closeSession();
}

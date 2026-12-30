import NetInfo from '@react-native-community/netinfo';
import type { RealtimeEvent } from '@stack-task/shared';
import { focusManager, onlineManager } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { io } from 'socket.io-client';
import { refreshTokens } from '@/lib/api-client';
import { SERVER_URL } from '@/lib/config';
import { queryClient } from '@/lib/query-client';
import { getTokens } from '@/lib/tokens';
import { useOutbox } from '@/stores/outbox-store';
import { flushOutbox } from './outbox';

const RETRY_MS = 15_000;
const BATCH_MS = 250;

const KEYS_BY_SCOPE: Record<RealtimeEvent['scope'], string[]> = {
  tasks: ['tasks', 'projects', 'days', 'reports', 'activities', 'attachments', 'time-entries'],
  projects: ['projects', 'tasks'],
  members: ['members', 'workspaces', 'tasks'],
  comments: ['comments', 'tasks'],
  labels: ['labels', 'tasks'],
  workspace: ['workspaces', 'projects', 'tasks'],
};

function useNetworkSync() {
  useEffect(() => {
    const stopNetwork = NetInfo.addEventListener(({ isConnected }) => {
      const isOnline = isConnected !== false;
      if (!isOnline) return onlineManager.setOnline(false);
      void flushOutbox().finally(() => onlineManager.setOnline(true));
    });
    const appState = AppState.addEventListener('change', (state) => {
      focusManager.setFocused(state === 'active');
      if (state === 'active') void flushOutbox();
    });
    const timer = setInterval(() => {
      const hasPending = useOutbox.getState().items.some(({ status }) => status === 'pending');
      if (hasPending && AppState.currentState === 'active') void flushOutbox();
    }, RETRY_MS);
    return () => {
      stopNetwork();
      appState.remove();
      clearInterval(timer);
    };
  }, []);
}

function useRealtime() {
  useEffect(() => {
    const pending = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const invalidate = (keys: string[]) => {
      keys.forEach((key) => pending.add(key));
      timer ??= setTimeout(() => {
        timer = undefined;
        for (const key of pending) void queryClient.invalidateQueries({ queryKey: [key] });
        pending.clear();
      }, BATCH_MS);
    };
    const socket = io(SERVER_URL, {
      transports: ['websocket'],
      auth: (done) => done({ token: getTokens()?.accessToken }),
    });
    let hasConnected = false;
    socket.on('connect', () => {
      if (hasConnected) void queryClient.invalidateQueries();
      hasConnected = true;
      void flushOutbox();
    });
    socket.on('connect_error', (error) => {
      if (error.message !== 'UNAUTHORIZED') return;
      refreshTokens()
        .then((isSignedIn) => isSignedIn && setTimeout(() => socket.connect(), 1000))
        .catch(() => undefined);
    });
    socket.on('change', (event: RealtimeEvent) => invalidate(KEYS_BY_SCOPE[event.scope]));
    socket.on('notification', () => invalidate(['notifications']));
    return () => {
      clearTimeout(timer);
      socket.disconnect();
    };
  }, []);
}

export function useSync() {
  useNetworkSync();
  useRealtime();
}

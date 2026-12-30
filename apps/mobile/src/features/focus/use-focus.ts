import type { Task, TimeEntry } from '@stack-task/shared';
import * as Haptics from 'expo-haptics';
import { createId } from '@/lib/id';
import { useEffect, useState } from 'react';
import {
  cancelFocusEnd,
  requestPermission,
  scheduleFocusEnd,
} from '@/features/notifications/reminders';
import { sendOrQueue } from '@/features/sync/outbox';
import { reportError } from '@/features/tasks/actions';
import { refreshTasks } from '@/features/tasks/cache';
import { queryClient } from '@/lib/query-client';
import { type FocusPhase, useFocusStore } from '@/stores/focus-store';
import { usePreferences } from '@/stores/preferences-store';
import { showToast } from '@/stores/toast-store';

const MIN_SAVED_SECONDS = 60;

export async function saveTime(
  task: { id: string; title: string },
  entry: { kind: 'FOCUS' | 'MANUAL'; startedAt: number; seconds: number },
): Promise<void> {
  try {
    const saved = await sendOrQueue<TimeEntry>({
      label: 'Ghi thời gian',
      title: task.title,
      method: 'POST',
      path: '/time-entries',
      body: {
        id: createId(),
        taskId: task.id,
        kind: entry.kind,
        startedAt: new Date(entry.startedAt).toISOString(),
        seconds: Math.round(entry.seconds),
      },
    });
    if (saved) {
      refreshTasks();
      void queryClient.invalidateQueries({ queryKey: ['time-entries'] });
    }
  } catch (error) {
    reportError(error);
  }
}

const minutesOf = (phase: FocusPhase) => {
  const { focusMinutes, breakMinutes } = usePreferences.getState();
  return phase === 'FOCUS' ? focusMinutes : breakMinutes;
};

function begin(phase: FocusPhase, seconds: number): void {
  const now = Date.now();
  const endsAt = now + seconds * 1000;
  useFocusStore.getState().patch({ phase, startedAt: now, endsAt, pausedSeconds: null });
  const { taskTitle } = useFocusStore.getState();
  const [title, body] =
    phase === 'FOCUS'
      ? ['Hết giờ tập trung', taskTitle]
      : ['Hết giờ nghỉ', 'Quay lại làm tiếp nhé'];
  void scheduleFocusEnd(new Date(endsAt), title!, body!);
}

function saveRunning(): void {
  const { taskId, taskTitle, phase, startedAt, endsAt } = useFocusStore.getState();
  if (!taskId || phase !== 'FOCUS' || !startedAt || !endsAt) return;
  const seconds = (Math.min(Date.now(), endsAt) - startedAt) / 1000;
  if (seconds < MIN_SAVED_SECONDS) return;
  void saveTime({ id: taskId, title: taskTitle }, { kind: 'FOCUS', startedAt, seconds });
}

export async function startFocus(task: Pick<Task, 'id' | 'title'>): Promise<void> {
  saveRunning();
  await requestPermission().catch(() => false);
  useFocusStore.getState().patch({ taskId: task.id, taskTitle: task.title, rounds: 0 });
  begin('FOCUS', minutesOf('FOCUS') * 60);
}

export function startPhase(phase: FocusPhase): void {
  begin(phase, minutesOf(phase) * 60);
}

export function pauseFocus(): void {
  const { endsAt, patch } = useFocusStore.getState();
  if (!endsAt) return;
  saveRunning();
  void cancelFocusEnd();
  const pausedSeconds = Math.max(1, (endsAt - Date.now()) / 1000);
  patch({ pausedSeconds, startedAt: null, endsAt: null });
}

export function resumeFocus(): void {
  const { pausedSeconds, phase } = useFocusStore.getState();
  if (pausedSeconds) begin(phase, pausedSeconds);
}

export function stopFocus(): void {
  saveRunning();
  void cancelFocusEnd();
  useFocusStore.getState().reset();
}

function finishPhase(): void {
  const { phase, rounds, patch } = useFocusStore.getState();
  saveRunning();
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  const isFocus = phase === 'FOCUS';
  patch({
    phase: isFocus ? 'BREAK' : 'FOCUS',
    rounds: isFocus ? rounds + 1 : rounds,
    startedAt: null,
    endsAt: null,
    pausedSeconds: null,
  });
  showToast(isFocus ? 'Xong một phiên, nghỉ chút nhé' : 'Hết giờ nghỉ');
}

export function useFocusTicker(): void {
  const endsAt = useFocusStore((state) => state.endsAt);
  useEffect(() => {
    if (!endsAt) return;
    const timer = setInterval(() => {
      if (Date.now() >= endsAt) finishPhase();
    }, 1000);
    return () => clearInterval(timer);
  }, [endsAt]);
}

export function useRemainingSeconds(): number | null {
  const { startedAt, endsAt, pausedSeconds } = useFocusStore();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!endsAt) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [endsAt]);
  if (endsAt) return Math.max(0, (endsAt - Math.max(now, startedAt ?? 0)) / 1000);
  return pausedSeconds;
}

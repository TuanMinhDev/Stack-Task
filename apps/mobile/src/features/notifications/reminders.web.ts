import type { Task } from '@stack-task/shared';
import { type ReminderOptions, reminderBody, upcomingReminders } from './reminder-plan';

const DAY_MS = 86_400_000;
const FOCUS_ID = 'focus';
const timers = new Map<string, ReturnType<typeof setTimeout>>();

const isSupported = () => typeof Notification !== 'undefined';
const isGranted = () => isSupported() && Notification.permission === 'granted';

export async function requestPermission(): Promise<boolean> {
  if (!isSupported()) return false;
  if (Notification.permission !== 'default') return isGranted();
  return (await Notification.requestPermission()) === 'granted';
}

async function show(id: string, title: string, body: string, url: string): Promise<void> {
  timers.delete(id);
  const registration = await navigator.serviceWorker?.getRegistration();
  const options = { body, tag: id, icon: '/icons/icon-192.png', data: { url } };
  if (registration) await registration.showNotification(title, options);
  else new Notification(title, options);
}

function cancel(id: string): void {
  clearTimeout(timers.get(id));
  timers.delete(id);
}

function schedule(id: string, date: Date, title: string, body: string, url: string): void {
  cancel(id);
  const delay = date.getTime() - Date.now();
  if (delay > DAY_MS) return;
  timers.set(
    id,
    setTimeout(() => void show(id, title, body, url).catch(() => undefined), Math.max(0, delay)),
  );
}

export async function cancelAllReminders(): Promise<void> {
  [...timers.keys()].forEach(cancel);
}

export async function scheduleReminders(tasks: Task[], options: ReminderOptions): Promise<void> {
  [...timers.keys()].filter((id) => id !== FOCUS_ID).forEach(cancel);
  if (!options.isEnabled || !isGranted()) return;
  for (const { task, date } of upcomingReminders(tasks, options)) {
    schedule(task.id, date, task.title, reminderBody(task), `/task/${task.id}`);
  }
}

export async function scheduleFocusEnd(date: Date, title: string, body: string): Promise<void> {
  await cancelFocusEnd();
  if (isGranted()) schedule(FOCUS_ID, date, title, body, '/focus');
}

export async function cancelFocusEnd(): Promise<void> {
  cancel(FOCUS_ID);
}

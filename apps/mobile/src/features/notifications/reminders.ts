import type { Task } from '@stack-task/shared';
import * as Notifications from 'expo-notifications';
import { type ReminderOptions, reminderBody, upcomingReminders } from './reminder-plan';

const REMINDER_PREFIX = 'task:';
const FOCUS_ID = 'focus';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

export async function cancelAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
}

export async function scheduleReminders(tasks: Task[], options: ReminderOptions): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const old = scheduled.filter(({ identifier }) => identifier.startsWith(REMINDER_PREFIX));
  await Promise.all(
    old.map(({ identifier }) => Notifications.cancelScheduledNotificationAsync(identifier)),
  );
  if (!options.isEnabled || !(await Notifications.getPermissionsAsync()).granted) return;
  for (const { task, date } of upcomingReminders(tasks, options)) {
    await Notifications.scheduleNotificationAsync({
      identifier: `${REMINDER_PREFIX}${task.id}`,
      content: {
        title: task.title,
        body: reminderBody(task),
        data: { taskId: task.id },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
    });
  }
}

export async function scheduleFocusEnd(date: Date, title: string, body: string): Promise<void> {
  await cancelFocusEnd();
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  await Notifications.scheduleNotificationAsync({
    identifier: FOCUS_ID,
    content: { title, body, data: { screen: 'focus' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
  });
}

export async function cancelFocusEnd(): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(FOCUS_ID).catch(() => undefined);
}

import type { AppNotification, NotificationType } from '@stack-task/shared';
import type { IconName } from '@/components/ui';
import { formatDue } from '@/lib/format';
import type { Colors } from '@/theme';

interface NotificationMeta {
  icon: IconName;
  color: keyof Colors;
  text: (who: string, task: string) => string;
}

export const NOTIFICATION_META: Record<NotificationType, NotificationMeta> = {
  ASSIGNED: {
    icon: 'person-add',
    color: 'primary',
    text: (who, task) => `${who} giao cho bạn “${task}”`,
  },
  MENTIONED: {
    icon: 'at',
    color: 'primary',
    text: (who, task) => `${who} nhắc đến bạn trong “${task}”`,
  },
  COMMENTED: {
    icon: 'chatbubble',
    color: 'primary',
    text: (who, task) => `${who} bình luận ở “${task}”`,
  },
  DUE_SOON: { icon: 'time', color: 'warning', text: (_, task) => `“${task}” sắp đến hạn` },
  OVERDUE: { icon: 'alert-circle', color: 'danger', text: (_, task) => `“${task}” đã quá hạn` },
  REVIEW_REQUESTED: {
    icon: 'eye',
    color: 'warning',
    text: (who, task) => `${who} gửi duyệt “${task}”`,
  },
  REVIEW_APPROVED: {
    icon: 'checkmark-circle',
    color: 'success',
    text: (who, task) => `${who} đã duyệt “${task}”`,
  },
  REVIEW_REJECTED: {
    icon: 'arrow-undo',
    color: 'danger',
    text: (who, task) => `${who} trả lại “${task}”`,
  },
  UNBLOCKED: {
    icon: 'lock-open',
    color: 'success',
    text: (_, task) => `“${task}” đã làm được rồi, việc phải chờ đã xong`,
  },
  MEMBER_JOINED: { icon: 'people', color: 'primary', text: (who) => `${who} vừa vào nhóm` },
};

export function notificationText({ type, actor, taskTitle }: AppNotification): string {
  return NOTIFICATION_META[type].text(actor?.name ?? 'Ai đó', taskTitle ?? 'Việc đã xóa');
}

export function notificationDetail({ detail }: AppNotification): string | null {
  const [, date, time] = /^(\d{4}-\d{2}-\d{2})(?: (\d{2}:\d{2}))?$/.exec(detail ?? '') ?? [];
  if (!date) return detail;
  return `Hạn ${formatDue({ dueDate: date, dueTime: time ?? null })!.toLowerCase()}`;
}

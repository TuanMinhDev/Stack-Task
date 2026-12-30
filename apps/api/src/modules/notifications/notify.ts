import type { NotificationType } from '@stack-task/shared';
import { prisma } from '../../lib/prisma';
import { publishNotification } from '../../realtime/hub';

interface NotificationInput {
  type: NotificationType;
  actorId?: string;
  taskId?: string;
  workspaceId?: string;
  detail?: string | null;
}

export async function notify(
  recipients: (string | null | undefined)[],
  input: NotificationInput,
): Promise<void> {
  const userIds = [...new Set(recipients)].filter(
    (id): id is string => Boolean(id) && id !== input.actorId,
  );
  if (userIds.length === 0) return;
  const detail = input.detail?.slice(0, 500);
  await prisma.notification.createMany({
    data: userIds.map((userId) => ({ ...input, detail, userId })),
  });
  publishNotification(userIds);
}

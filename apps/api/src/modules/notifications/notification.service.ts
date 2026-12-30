import type { NotificationPage, NotificationType } from '@stack-task/shared';
import { prisma } from '../../lib/prisma';
import { toUserSummary, userSelect } from '../../lib/user-summary';
import { publishNotification } from '../../realtime/hub';

const PAGE_SIZE = 30;

export async function listNotifications(
  userId: string,
  { cursor, unread }: { cursor?: string; unread: 'true' | 'false' },
): Promise<NotificationPage> {
  const [rows, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId, ...(unread === 'true' ? { readAt: null } : {}) },
      include: {
        actor: { select: userSelect },
        task: { select: { title: true, deletedAt: true } },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: PAGE_SIZE + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);
  const page = rows.slice(0, PAGE_SIZE);
  return {
    items: page.map((row) => ({
      id: row.id,
      type: row.type as NotificationType,
      actor: row.actor && toUserSummary(row.actor),
      taskId: row.task?.deletedAt ? null : row.taskId,
      taskTitle: row.task?.title ?? null,
      workspaceId: row.workspaceId,
      detail: row.detail,
      readAt: row.readAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    })),
    unreadCount,
    nextCursor: rows.length > PAGE_SIZE ? page.at(-1)!.id : null,
  };
}

export async function markRead(userId: string, id?: string): Promise<void> {
  await prisma.notification.updateMany({
    where: { userId, id, readAt: null },
    data: { readAt: new Date() },
  });
  publishNotification([userId]);
}

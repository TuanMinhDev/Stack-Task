import type { Activity, ActivityType } from '@stack-task/shared';
import { requireTask } from '../../lib/access';
import { type Database, prisma } from '../../lib/prisma';
import { toUserSummary, userSelect } from '../../lib/user-summary';

export async function recordActivity(
  db: Database,
  taskId: string,
  actorId: string,
  type: ActivityType,
  data: Record<string, string | null> = {},
): Promise<void> {
  await db.activity.create({ data: { taskId, actorId, type, data } });
}

export async function listActivities(userId: string, taskId: string): Promise<Activity[]> {
  await requireTask(userId, taskId);
  const rows = await prisma.activity.findMany({
    where: { taskId },
    include: { actor: { select: userSelect } },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  return rows.map((row) => ({
    id: row.id,
    type: row.type as ActivityType,
    actor: toUserSummary(row.actor),
    data: row.data as Record<string, string | null>,
    createdAt: row.createdAt.toISOString(),
  }));
}

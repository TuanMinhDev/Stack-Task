import { toLocalDate, toLocalTime } from '@stack-task/shared';
import { type Database, prisma } from './prisma';

export async function localNow(userId: string, db: Database = prisma) {
  const { timezone } = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { timezone: true },
  });
  const now = new Date();
  return { now, timezone, today: toLocalDate(now, timezone), time: toLocalTime(now, timezone) };
}

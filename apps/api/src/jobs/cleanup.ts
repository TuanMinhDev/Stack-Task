import { prisma } from '../lib/prisma';
import { UNDO_TTL_MS, purgeTasks } from '../modules/tasks/bulk.service';

const DAY_MS = 24 * 60 * 60 * 1000;
const TRASH_DAYS = 30;
const NOTIFICATION_DAYS = 90;

export async function cleanUp(now = Date.now()): Promise<void> {
  await purgeTasks({ deletedAt: { lt: new Date(now - TRASH_DAYS * DAY_MS) } });
  await prisma.undoBatch.deleteMany({ where: { createdAt: { lt: new Date(now - UNDO_TTL_MS) } } });
  await prisma.session.deleteMany({ where: { refreshExpiresAt: { lt: new Date(now) } } });
  await prisma.notification.deleteMany({
    where: { createdAt: { lt: new Date(now - NOTIFICATION_DAYS * DAY_MS) } },
  });
}

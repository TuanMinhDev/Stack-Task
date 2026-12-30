import { addDays, localToInstant, toLocalDate, toLocalTime } from '@stack-task/shared';
import { prisma } from '../lib/prisma';
import { notify } from '../modules/notifications/notify';

const LEAD_MS = 60 * 60 * 1000;
const MORNING = '08:00';

export async function sendDueReminders(now = new Date()): Promise<void> {
  const utcToday = now.toISOString().slice(0, 10);
  const tasks = await prisma.task.findMany({
    where: {
      completedAt: null,
      deletedAt: null,
      assigneeId: { not: null },
      dueDate: { gte: addDays(utcToday, -7), lte: addDays(utcToday, 1) },
      project: { archivedAt: null },
      OR: [{ dueSoonNotified: null }, { overdueNotified: null }],
    },
    include: { assignee: { select: { timezone: true } } },
  });
  for (const task of tasks) {
    const dueDate = task.dueDate!;
    const { timezone } = task.assignee!;
    const today = toLocalDate(now, timezone);
    const base = { taskId: task.id, detail: [dueDate, task.dueTime].filter(Boolean).join(' ') };
    const deadline = localToInstant(dueDate, task.dueTime ?? '23:59', timezone);
    if (deadline < now) {
      if (task.overdueNotified) continue;
      await prisma.task.update({
        where: { id: task.id },
        data: { overdueNotified: today, dueSoonNotified: today },
      });
      await notify([task.assigneeId], { ...base, type: 'OVERDUE' });
      continue;
    }
    const isSoon = task.dueTime
      ? deadline.getTime() - now.getTime() <= LEAD_MS
      : dueDate === today && toLocalTime(now, timezone) >= MORNING;
    if (!isSoon || task.dueSoonNotified) continue;
    await prisma.task.update({ where: { id: task.id }, data: { dueSoonNotified: today } });
    await notify([task.assigneeId], { ...base, type: 'DUE_SOON' });
  }
}

import type { Database } from '../../lib/prisma';

const STEP = 1024;
const MIN_GAP = 0.001;

export async function nextPosition(db: Database, statusId: string): Promise<number> {
  const { _max } = await db.task.aggregate({ where: { statusId }, _max: { position: true } });
  return (_max.position ?? 0) + STEP;
}

export async function positionAfter(
  db: Database,
  statusId: string,
  taskId: string,
  afterId: string | null,
): Promise<number> {
  const siblings = await db.task.findMany({
    where: { statusId, deletedAt: null, id: { not: taskId } },
    orderBy: [{ position: 'asc' }, { id: 'asc' }],
    select: { id: true, position: true },
  });
  const index = afterId ? siblings.findIndex(({ id }) => id === afterId) : -1;
  const isUnknown = afterId !== null && index === -1;
  const previous = isUnknown ? siblings.at(-1) : siblings[index];
  const next = isUnknown ? undefined : siblings[index + 1];
  if (!next) return (previous?.position ?? 0) + STEP;
  const lower = previous?.position ?? next.position - 2 * STEP;
  if (next.position - lower > MIN_GAP) return (lower + next.position) / 2;
  for (const [order, sibling] of siblings.entries()) {
    const position = (order + 1) * STEP;
    await db.task.update({ where: { id: sibling.id }, data: { position } });
  }
  return (index + 1) * STEP + STEP / 2;
}

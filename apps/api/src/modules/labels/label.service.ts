import type { Label } from '@stack-task/shared';
import { requireMember } from '../../lib/access';
import { conflict, notFound } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { publishChange } from '../../realtime/hub';

export async function listLabels(userId: string, workspaceId: string): Promise<Label[]> {
  await requireMember(userId, workspaceId);
  return prisma.label.findMany({ where: { workspaceId }, orderBy: { name: 'asc' } });
}

async function assertNameIsFree(workspaceId: string, name: string, exceptId?: string) {
  const existing = await prisma.label.findUnique({
    where: { workspaceId_name: { workspaceId, name } },
  });
  if (existing && existing.id !== exceptId) {
    throw conflict('LABEL_EXISTS', 'Nhóm đã có nhãn này');
  }
}

export async function createLabel(
  userId: string,
  input: { workspaceId: string; name: string; color: string },
): Promise<Label> {
  await requireMember(userId, input.workspaceId, 'MEMBER');
  await assertNameIsFree(input.workspaceId, input.name);
  const label = await prisma.label.create({ data: input });
  publishChange({ scope: 'labels', workspaceId: label.workspaceId, actorId: userId });
  return label;
}

async function requireLabel(userId: string, id: string): Promise<Label> {
  const label = await prisma.label.findUnique({ where: { id } });
  if (!label) throw notFound('Không tìm thấy nhãn');
  await requireMember(userId, label.workspaceId, 'MEMBER');
  return label;
}

export async function updateLabel(
  userId: string,
  id: string,
  data: { name?: string; color?: string },
): Promise<Label> {
  const { workspaceId } = await requireLabel(userId, id);
  if (data.name) await assertNameIsFree(workspaceId, data.name, id);
  const label = await prisma.label.update({ where: { id }, data });
  publishChange({ scope: 'labels', workspaceId, actorId: userId });
  return label;
}

export async function deleteLabel(userId: string, id: string): Promise<void> {
  const { workspaceId } = await requireLabel(userId, id);
  await prisma.label.delete({ where: { id } });
  publishChange({ scope: 'labels', workspaceId, actorId: userId });
}

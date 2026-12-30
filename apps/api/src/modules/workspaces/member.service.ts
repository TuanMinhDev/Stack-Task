import { type Member, type Role, canManageMember } from '@stack-task/shared';
import { requireMember } from '../../lib/access';
import { conflict, forbidden, notFound } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { toUserSummary } from '../../lib/user-summary';
import { leaveWorkspace, publishChange } from '../../realtime/hub';

const ROLE_ORDER: Role[] = ['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'];

export async function listMembers(userId: string, workspaceId: string): Promise<Member[]> {
  await requireMember(userId, workspaceId);
  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId },
    include: { user: true },
    orderBy: { joinedAt: 'asc' },
  });
  return members
    .map(({ user, role, joinedAt }) => ({
      user: { ...toUserSummary(user), email: user.email },
      role,
      joinedAt: joinedAt.toISOString(),
    }))
    .sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role));
}

async function getTarget(workspaceId: string, userId: string) {
  const target = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
  });
  if (!target) throw notFound('Không tìm thấy thành viên');
  return target;
}

export async function changeRole(
  actorId: string,
  workspaceId: string,
  userId: string,
  role: Role,
): Promise<void> {
  const actorRole = await requireMember(actorId, workspaceId, 'ADMIN');
  const target = await getTarget(workspaceId, userId);
  if (!canManageMember(actorRole, target.role) || !canManageMember(actorRole, role)) {
    throw forbidden('Bạn chỉ đổi được vai trò thấp hơn mình');
  }
  await prisma.workspaceMember.update({
    where: { workspaceId_userId: { workspaceId, userId } },
    data: { role },
  });
  publishChange({ scope: 'members', workspaceId, actorId });
}

export async function removeMember(actorId: string, workspaceId: string, userId: string) {
  const actorRole = await requireMember(actorId, workspaceId);
  const target = await getTarget(workspaceId, userId);
  const isLeaving = actorId === userId;
  if (isLeaving && target.role === 'OWNER') {
    throw conflict('OWNER_CANNOT_LEAVE', 'Hãy chuyển quyền chủ nhóm trước khi rời nhóm');
  }
  if (!isLeaving && !canManageMember(actorRole, target.role)) throw forbidden();
  const inWorkspace = { project: { workspaceId } };
  await prisma.$transaction([
    prisma.workspaceMember.delete({ where: { workspaceId_userId: { workspaceId, userId } } }),
    prisma.task.updateMany({
      where: { ...inWorkspace, assigneeId: userId, completedAt: null },
      data: { assigneeId: null, version: { increment: 1 } },
    }),
    prisma.stackItem.deleteMany({ where: { userId, task: inWorkspace } }),
    prisma.savedFilter.deleteMany({ where: { userId, workspaceId } }),
    prisma.notification.deleteMany({
      where: { userId, OR: [{ workspaceId }, { task: inWorkspace }] },
    }),
  ]);
  leaveWorkspace(userId, workspaceId);
  publishChange({ scope: 'members', workspaceId, actorId });
  publishChange({ scope: 'tasks', workspaceId, actorId });
}

export async function transferOwnership(actorId: string, workspaceId: string, userId: string) {
  await requireMember(actorId, workspaceId, 'OWNER');
  await getTarget(workspaceId, userId);
  if (actorId === userId) throw conflict('ALREADY_OWNER', 'Bạn đang là chủ nhóm');
  const setRole = (id: string, role: Role) =>
    prisma.workspaceMember.update({
      where: { workspaceId_userId: { workspaceId, userId: id } },
      data: { role },
    });
  await prisma.$transaction([setRole(userId, 'OWNER'), setRole(actorId, 'ADMIN')]);
  publishChange({ scope: 'members', workspaceId, actorId });
}

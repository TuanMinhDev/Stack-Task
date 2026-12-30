import type { CurrentUser } from '@stack-task/shared';
import { badRequest, conflict, notFound } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import type { AuthContext } from '../../lib/request';
import { filePath, removeFiles } from '../../lib/storage';
import { disconnectUser } from '../../realtime/hub';
import { hashPassword, verifyPassword } from '../auth/auth.service';
import { revokeOtherSessions } from '../auth/session.service';
import { destroyWorkspace } from '../workspaces/workspace.service';
import { toCurrentUser } from './user.mapper';
import type { ChangePasswordInput, UpdateProfileInput } from './user.schema';

export async function getProfile(userId: string): Promise<CurrentUser> {
  return toCurrentUser(await prisma.user.findUniqueOrThrow({ where: { id: userId } }));
}

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  return toCurrentUser(await prisma.user.update({ where: { id: userId }, data: input }));
}

export async function changePassword(auth: AuthContext, input: ChangePasswordInput) {
  if (!(await verifyPassword(auth.userId, input.currentPassword))) {
    throw badRequest('WRONG_PASSWORD', 'Mật khẩu hiện tại không đúng');
  }
  const passwordHash = await hashPassword(input.newPassword);
  await prisma.user.update({ where: { id: auth.userId }, data: { passwordHash } });
  await revokeOtherSessions(auth);
}

export async function setAvatar(userId: string, key: string | null): Promise<CurrentUser> {
  const { avatarKey } = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const user = await prisma.user.update({ where: { id: userId }, data: { avatarKey: key } });
  if (avatarKey) await removeFiles([avatarKey]);
  return toCurrentUser(user);
}

export async function getAvatarPath(viewerId: string, userId: string): Promise<string> {
  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      memberships: { some: { workspace: { members: { some: { userId: viewerId } } } } },
    },
  });
  if (!user?.avatarKey) throw notFound('Chưa có ảnh đại diện');
  return filePath(user.avatarKey);
}

export async function deleteAccount(userId: string, password: string): Promise<void> {
  if (!(await verifyPassword(userId, password))) {
    throw badRequest('WRONG_PASSWORD', 'Mật khẩu không đúng');
  }
  const owned = await prisma.workspaceMember.findMany({
    where: { userId, role: 'OWNER' },
    include: { workspace: { include: { _count: { select: { members: true } } } } },
  });
  const shared = owned.filter(({ workspace }) => workspace._count.members > 1);
  if (shared.length > 0) {
    throw conflict('OWNS_WORKSPACE', 'Hãy chuyển quyền chủ nhóm hoặc xóa nhóm trước', {
      workspaces: shared.map(({ workspace }) => workspace.name),
    });
  }
  for (const { workspaceId } of owned) await destroyWorkspace(workspaceId);
  await setAvatar(userId, null);
  await prisma.$transaction([
    prisma.task.updateMany({ where: { assigneeId: userId }, data: { assigneeId: null } }),
    prisma.workspaceMember.deleteMany({ where: { userId } }),
    prisma.session.deleteMany({ where: { userId } }),
    prisma.stackItem.deleteMany({ where: { userId } }),
    prisma.dayPlan.deleteMany({ where: { userId } }),
    prisma.notification.deleteMany({ where: { userId } }),
    prisma.user.update({
      where: { id: userId },
      data: {
        name: 'Tài khoản đã xóa',
        email: `deleted-${userId}@invalid`,
        passwordHash: '-',
        deletedAt: new Date(),
      },
    }),
  ]);
  disconnectUser(userId);
}

import { type Workspace, hasRole } from '@stack-task/shared';
import type { Prisma } from '../../generated/prisma/client';
import { requireMember } from '../../lib/access';
import { conflict, notFound } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { removeFiles } from '../../lib/storage';
import { joinWorkspace, leaveWorkspace, publishChange } from '../../realtime/hub';
import { notify } from '../notifications/notify';
import { createInviteCode } from './workspace.factory';
import type { CreateWorkspaceInput, UpdateWorkspaceInput } from './workspace.schema';

const membershipInclude = {
  workspace: { include: { _count: { select: { members: true } } } },
} satisfies Prisma.WorkspaceMemberInclude;

type Membership = Prisma.WorkspaceMemberGetPayload<{ include: typeof membershipInclude }>;

function toWorkspace({ workspace, role }: Membership): Workspace {
  return {
    id: workspace.id,
    name: workspace.name,
    color: workspace.color,
    isPersonal: workspace.isPersonal,
    role,
    memberCount: workspace._count.members,
    inviteCode: hasRole(role, 'ADMIN') && !workspace.isPersonal ? workspace.inviteCode : null,
  };
}

async function getWorkspace(userId: string, workspaceId: string): Promise<Workspace> {
  const membership = await prisma.workspaceMember.findUniqueOrThrow({
    where: { workspaceId_userId: { workspaceId, userId } },
    include: membershipInclude,
  });
  return toWorkspace(membership);
}

export async function listWorkspaces(userId: string): Promise<Workspace[]> {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    include: membershipInclude,
    orderBy: [{ workspace: { isPersonal: 'desc' } }, { joinedAt: 'asc' }],
  });
  return memberships.map(toWorkspace);
}

export async function createWorkspace(userId: string, input: CreateWorkspaceInput) {
  const { id } = await prisma.workspace.create({
    data: {
      ...input,
      inviteCode: createInviteCode(),
      members: { create: { userId, role: 'OWNER' } },
    },
  });
  joinWorkspace(userId, id);
  return getWorkspace(userId, id);
}

export async function updateWorkspace(userId: string, id: string, input: UpdateWorkspaceInput) {
  await requireMember(userId, id, 'ADMIN');
  await prisma.workspace.update({ where: { id }, data: input });
  publishChange({ scope: 'workspace', workspaceId: id, actorId: userId });
  return getWorkspace(userId, id);
}

export async function resetInviteCode(userId: string, id: string) {
  await requireMember(userId, id, 'ADMIN');
  await prisma.workspace.update({ where: { id }, data: { inviteCode: createInviteCode() } });
  return getWorkspace(userId, id);
}

export async function joinByCode(userId: string, inviteCode: string): Promise<Workspace> {
  const workspace = await prisma.workspace.findFirst({ where: { inviteCode, isPersonal: false } });
  if (!workspace) throw notFound('Mã mời không đúng hoặc đã đổi');
  const key = { workspaceId: workspace.id, userId };
  const existing = await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: key } });
  if (existing) throw conflict('ALREADY_MEMBER', 'Bạn đã ở trong nhóm này');
  await prisma.workspaceMember.create({ data: { ...key, role: 'MEMBER' } });
  joinWorkspace(userId, workspace.id);
  publishChange({ scope: 'members', workspaceId: workspace.id, actorId: userId });
  const managers = await prisma.workspaceMember.findMany({
    where: { workspaceId: workspace.id, role: { in: ['OWNER', 'ADMIN'] } },
  });
  await notify(
    managers.map((manager) => manager.userId),
    { type: 'MEMBER_JOINED', actorId: userId, workspaceId: workspace.id, detail: workspace.name },
  );
  return getWorkspace(userId, workspace.id);
}

export async function destroyWorkspace(id: string): Promise<void> {
  const [attachments, members] = await Promise.all([
    prisma.attachment.findMany({ where: { task: { project: { workspaceId: id } } } }),
    prisma.workspaceMember.findMany({ where: { workspaceId: id } }),
  ]);
  await prisma.$transaction([
    prisma.task.deleteMany({ where: { project: { workspaceId: id } } }),
    prisma.workspace.delete({ where: { id } }),
  ]);
  for (const { userId } of members) leaveWorkspace(userId, id);
  await removeFiles(attachments.map(({ storageKey }) => storageKey));
}

export async function deleteWorkspace(userId: string, id: string): Promise<void> {
  await requireMember(userId, id, 'OWNER');
  const { isPersonal } = await prisma.workspace.findUniqueOrThrow({ where: { id } });
  if (isPersonal) throw conflict('PERSONAL_WORKSPACE', 'Không xóa được không gian cá nhân');
  await destroyWorkspace(id);
}

import { type TaskComment, hasRole } from '@stack-task/shared';
import type { Prisma } from '../../generated/prisma/client';
import { type AccessibleTask, requireTask } from '../../lib/access';
import { forbidden, notFound } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { toUserSummary, userSelect } from '../../lib/user-summary';
import { publishChange } from '../../realtime/hub';
import { notify } from '../notifications/notify';
import type { CommentInput } from './comment.schema';

export const commentInclude = {
  author: { select: userSelect },
  mentions: true,
} satisfies Prisma.CommentInclude;

type CommentRow = Prisma.CommentGetPayload<{ include: typeof commentInclude }>;

export function toComment(row: CommentRow): TaskComment {
  return {
    id: row.id,
    taskId: row.taskId,
    author: toUserSummary(row.author),
    body: row.body,
    mentionIds: row.mentions.map(({ userId }) => userId),
    createdAt: row.createdAt.toISOString(),
    editedAt: row.editedAt?.toISOString() ?? null,
  };
}

function announce(actorId: string, task: AccessibleTask): void {
  const { workspaceId, id: projectId } = task.project;
  publishChange({ scope: 'comments', workspaceId, projectId, taskId: task.id, actorId });
}

export async function listComments(userId: string, taskId: string): Promise<TaskComment[]> {
  await requireTask(userId, taskId);
  const rows = await prisma.comment.findMany({
    where: { taskId },
    include: commentInclude,
    orderBy: { createdAt: 'asc' },
  });
  return rows.map(toComment);
}

async function keepMembers(workspaceId: string, userIds: string[]): Promise<string[]> {
  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId, userId: { in: userIds } },
  });
  return members.map(({ userId }) => userId);
}

export async function addComment(userId: string, taskId: string, input: CommentInput) {
  const { task } = await requireTask(userId, taskId, 'MEMBER');
  const existing =
    input.id &&
    (await prisma.comment.findFirst({
      where: { id: input.id, taskId, authorId: userId },
      include: commentInclude,
    }));
  if (existing) return toComment(existing);
  const mentionIds = await keepMembers(task.project.workspaceId, input.mentionIds);
  const row = await prisma.comment.create({
    data: {
      id: input.id,
      body: input.body,
      taskId,
      authorId: userId,
      mentions: { create: mentionIds.map((id) => ({ userId: id })) },
    },
    include: commentInclude,
  });
  const base = { actorId: userId, taskId, detail: input.body };
  await notify(mentionIds, { ...base, type: 'MENTIONED' });
  const followers = [task.assigneeId, task.createdById].filter(
    (id) => id && !mentionIds.includes(id),
  );
  const activeFollowers = await keepMembers(
    task.project.workspaceId,
    followers.filter((id): id is string => id !== null),
  );
  await notify(activeFollowers, { ...base, type: 'COMMENTED' });
  announce(userId, task);
  return toComment(row);
}

async function requireComment(userId: string, taskId: string, id: string) {
  const { task, role } = await requireTask(userId, taskId, 'MEMBER');
  const comment = await prisma.comment.findFirst({ where: { id, taskId } });
  if (!comment) throw notFound('Không tìm thấy bình luận');
  return { task, role, isAuthor: comment.authorId === userId };
}

export async function editComment(
  userId: string,
  taskId: string,
  id: string,
  input: CommentInput,
): Promise<TaskComment> {
  const { task, isAuthor } = await requireComment(userId, taskId, id);
  if (!isAuthor) throw forbidden('Bạn chỉ sửa được bình luận của mình');
  const mentionIds = await keepMembers(task.project.workspaceId, input.mentionIds);
  const row = await prisma.comment.update({
    where: { id },
    data: {
      body: input.body,
      editedAt: new Date(),
      mentions: { deleteMany: {}, create: mentionIds.map((mention) => ({ userId: mention })) },
    },
    include: commentInclude,
  });
  announce(userId, task);
  return toComment(row);
}

export async function deleteComment(userId: string, taskId: string, id: string): Promise<void> {
  const { task, role, isAuthor } = await requireComment(userId, taskId, id);
  if (!isAuthor && !hasRole(role, 'ADMIN')) throw forbidden();
  await prisma.comment.delete({ where: { id } });
  announce(userId, task);
}

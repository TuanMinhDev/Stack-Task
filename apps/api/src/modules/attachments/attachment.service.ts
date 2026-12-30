import { type Attachment, hasRole } from '@stack-task/shared';
import type { Prisma } from '../../generated/prisma/client';
import { requireTask } from '../../lib/access';
import { conflict, forbidden, notFound } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { decodeFileName, filePath, removeFiles } from '../../lib/storage';
import { toUserSummary, userSelect } from '../../lib/user-summary';
import { recordActivity } from '../tasks/activity';
import { announceTask } from '../tasks/task.service';

const MAX_ATTACHMENTS = 20;
const include = { uploader: { select: userSelect } } satisfies Prisma.AttachmentInclude;

type AttachmentRow = Prisma.AttachmentGetPayload<{ include: typeof include }>;

function toAttachment(row: AttachmentRow): Attachment {
  return {
    id: row.id,
    taskId: row.taskId,
    fileName: row.fileName,
    mimeType: row.mimeType,
    size: row.size,
    uploader: toUserSummary(row.uploader),
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listAttachments(userId: string, taskId: string): Promise<Attachment[]> {
  await requireTask(userId, taskId);
  const rows = await prisma.attachment.findMany({
    where: { taskId },
    include,
    orderBy: { createdAt: 'desc' },
  });
  return rows.map(toAttachment);
}

export async function addAttachment(userId: string, taskId: string, file: Express.Multer.File) {
  try {
    const { task } = await requireTask(userId, taskId, 'MEMBER');
    const count = await prisma.attachment.count({ where: { taskId } });
    if (count >= MAX_ATTACHMENTS) {
      throw conflict('TOO_MANY_FILES', `Mỗi việc có tối đa ${MAX_ATTACHMENTS} tệp`);
    }
    const row = await prisma.attachment.create({
      data: {
        taskId,
        uploaderId: userId,
        fileName: decodeFileName(file.originalname),
        mimeType: file.mimetype.slice(0, 120),
        size: file.size,
        storageKey: file.filename,
      },
      include,
    });
    await recordActivity(prisma, taskId, userId, 'ATTACHED', { name: row.fileName });
    announceTask(userId, task);
    return toAttachment(row);
  } catch (error) {
    await removeFiles([file.filename]);
    throw error;
  }
}

export async function getFile(userId: string, taskId: string, id: string) {
  await requireTask(userId, taskId);
  const row = await prisma.attachment.findFirst({ where: { id, taskId } });
  if (!row) throw notFound('Không tìm thấy tệp');
  return { path: filePath(row.storageKey), fileName: row.fileName, mimeType: row.mimeType };
}

export async function deleteAttachment(userId: string, taskId: string, id: string) {
  const { task, role } = await requireTask(userId, taskId, 'MEMBER');
  const row = await prisma.attachment.findFirst({ where: { id, taskId } });
  if (!row) throw notFound('Không tìm thấy tệp');
  if (row.uploaderId !== userId && !hasRole(role, 'ADMIN')) throw forbidden();
  await prisma.attachment.delete({ where: { id } });
  await removeFiles([row.storageKey]);
  announceTask(userId, task);
}

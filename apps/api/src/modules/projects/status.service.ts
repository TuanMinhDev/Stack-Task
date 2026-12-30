import type { Project, StatusCategory } from '@stack-task/shared';
import { requireProject } from '../../lib/access';
import { badRequest, conflict } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import type { StatusInput } from './project.schema';
import { announce, getProject } from './project.service';

function assertCategories(statuses: StatusInput[], requiresReview: boolean): void {
  const has = (category: StatusCategory) => statuses.some((status) => status.category === category);
  if (!has('TODO')) throw badRequest('NO_TODO', 'Cần ít nhất một cột loại Cần làm');
  if (!has('DONE')) throw badRequest('NO_DONE', 'Cần ít nhất một cột loại Xong');
  if (requiresReview && !has('REVIEW')) {
    throw badRequest('NO_REVIEW', 'Dự án có duyệt việc cần ít nhất một cột loại Chờ duyệt');
  }
}

export async function replaceStatuses(
  userId: string,
  projectId: string,
  statuses: StatusInput[],
): Promise<Project> {
  const { project } = await requireProject(userId, projectId, 'ADMIN');
  assertCategories(statuses, project.requiresReview);
  const current = new Map(project.statuses.map((status) => [status.id, status]));
  for (const status of statuses) {
    if (!status.id) continue;
    const existing = current.get(status.id);
    if (!existing) throw badRequest('UNKNOWN_STATUS', 'Cột không thuộc dự án này');
    if (existing.category !== status.category) {
      throw badRequest('CATEGORY_LOCKED', 'Không đổi được loại của cột đã có');
    }
  }
  await prisma.$transaction(async (tx) => {
    const saved: { id: string; category: StatusCategory }[] = [];
    for (const [position, { id, ...data }] of statuses.entries()) {
      saved.push(
        id
          ? await tx.projectStatus.update({ where: { id }, data: { ...data, position } })
          : await tx.projectStatus.create({ data: { ...data, position, projectId } }),
      );
    }
    const removed = project.statuses.filter(({ id }) => !saved.some((status) => status.id === id));
    for (const status of removed) {
      const target = saved.find(({ category }) => category === status.category);
      const taskCount = await tx.task.count({ where: { statusId: status.id } });
      if (taskCount > 0 && !target) {
        throw conflict('STATUS_IN_USE', `Cột "${status.name}" còn việc, hãy chuyển việc trước`);
      }
      if (target) {
        await tx.task.updateMany({
          where: { statusId: status.id },
          data: { statusId: target.id, version: { increment: 1 } },
        });
      }
      await tx.projectStatus.delete({ where: { id: status.id } });
    }
  });
  announce(userId, project);
  return getProject(userId, projectId);
}

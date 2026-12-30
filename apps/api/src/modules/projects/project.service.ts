import type { Project } from '@stack-task/shared';
import type { Prisma } from '../../generated/prisma/client';
import { requireMember, requireProject } from '../../lib/access';
import { conflict } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { removeFiles } from '../../lib/storage';
import { publishChange } from '../../realtime/hub';
import { REVIEW_STATUS, statusesFor } from './project.constants';
import type { CreateProjectInput, ProjectListQuery, UpdateProjectInput } from './project.schema';

export const projectInclude = {
  statuses: { orderBy: { position: 'asc' } },
} satisfies Prisma.ProjectInclude;

type ProjectRow = Prisma.ProjectGetPayload<{ include: typeof projectInclude }>;

export async function toProjects(rows: ProjectRow[]): Promise<Project[]> {
  const where = { projectId: { in: rows.map(({ id }) => id) }, deletedAt: null };
  const [totals, done] = await Promise.all([
    prisma.task.groupBy({ by: ['projectId'], where, _count: true }),
    prisma.task.groupBy({
      by: ['projectId'],
      where: { ...where, completedAt: { not: null } },
      _count: true,
    }),
  ]);
  const countOf = (groups: { projectId: string; _count: number }[], id: string) =>
    groups.find(({ projectId }) => projectId === id)?._count ?? 0;
  return rows.map(({ createdAt: _createdAt, statuses, archivedAt, ...project }) => ({
    ...project,
    archivedAt: archivedAt?.toISOString() ?? null,
    statuses: statuses.map(({ projectId: _projectId, ...status }) => status),
    totalTasks: countOf(totals, project.id),
    doneTasks: countOf(done, project.id),
  }));
}

export async function listProjects(userId: string, query: ProjectListQuery): Promise<Project[]> {
  const rows = await prisma.project.findMany({
    where: {
      workspaceId: query.workspaceId,
      workspace: { members: { some: { userId } } },
      archivedAt: query.archived === 'true' ? { not: null } : null,
    },
    include: projectInclude,
    orderBy: { createdAt: 'asc' },
  });
  return toProjects(rows);
}

export async function getProject(userId: string, id: string): Promise<Project> {
  const { project } = await requireProject(userId, id);
  return (await toProjects([project]))[0]!;
}

export async function createProject(userId: string, input: CreateProjectInput): Promise<Project> {
  await requireMember(userId, input.workspaceId, 'ADMIN');
  const row = await prisma.project.create({
    data: {
      ...input,
      statuses: {
        create: statusesFor(input.requiresReview).map((status, position) => ({
          ...status,
          position,
        })),
      },
    },
    include: projectInclude,
  });
  announce(userId, row);
  return (await toProjects([row]))[0]!;
}

export async function updateProject(userId: string, id: string, input: UpdateProjectInput) {
  const { project } = await requireProject(userId, id, 'ADMIN');
  const { isArchived, ...data } = input;
  const hasReviewColumn = project.statuses.some(({ category }) => category === 'REVIEW');
  await prisma.$transaction(async (tx) => {
    if (input.requiresReview && !hasReviewColumn) {
      const position = project.statuses.findIndex(({ category }) => category === 'DONE');
      await tx.projectStatus.updateMany({
        where: { projectId: id, position: { gte: position } },
        data: { position: { increment: 1 } },
      });
      await tx.projectStatus.create({ data: { ...REVIEW_STATUS, projectId: id, position } });
    }
    const archivedAt = isArchived ? (project.archivedAt ?? new Date()) : null;
    await tx.project.update({
      where: { id },
      data: { ...data, ...(isArchived === undefined ? {} : { archivedAt }) },
    });
  });
  announce(userId, project);
  return getProject(userId, id);
}

export async function deleteProject(userId: string, id: string): Promise<void> {
  const { project } = await requireProject(userId, id, 'ADMIN');
  const siblings = await prisma.project.count({ where: { workspaceId: project.workspaceId } });
  const { isPersonal } = await prisma.workspace.findUniqueOrThrow({
    where: { id: project.workspaceId },
  });
  if (isPersonal && siblings === 1) {
    throw conflict('LAST_PROJECT', 'Không gian cá nhân cần ít nhất một dự án');
  }
  const attachments = await prisma.attachment.findMany({ where: { task: { projectId: id } } });
  await prisma.$transaction([
    prisma.task.deleteMany({ where: { projectId: id } }),
    prisma.project.delete({ where: { id } }),
  ]);
  announce(userId, project);
  await removeFiles(attachments.map(({ storageKey }) => storageKey));
}

export function announce(actorId: string, project: { id: string; workspaceId: string }): void {
  const { id, workspaceId } = project;
  publishChange({ scope: 'projects', workspaceId, projectId: id, actorId });
}

import { type Role, hasRole } from '@stack-task/shared';
import { forbidden, notFound } from './http-error';
import { type Database, prisma } from './prisma';

export async function requireMember(
  userId: string,
  workspaceId: string,
  minimum: Role = 'VIEWER',
  db: Database = prisma,
): Promise<Role> {
  const member = await db.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: { role: true },
  });
  if (!member) throw notFound('Không tìm thấy nhóm');
  if (!hasRole(member.role, minimum)) throw forbidden();
  return member.role;
}

export async function requireProject(userId: string, projectId: string, minimum: Role = 'VIEWER') {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { statuses: { orderBy: { position: 'asc' } } },
  });
  const role = project && (await findRole(userId, project.workspaceId));
  if (!project || !role) throw notFound('Không tìm thấy dự án');
  if (!hasRole(role, minimum)) throw forbidden();
  return { project, role };
}

export async function requireTask(
  userId: string,
  taskId: string,
  minimum: Role = 'VIEWER',
  { includeDeleted = false } = {},
) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { status: true, project: { include: { statuses: { orderBy: { position: 'asc' } } } } },
  });
  const role = task && (await findRole(userId, task.project.workspaceId));
  if (!task || !role || (task.deletedAt && !includeDeleted)) {
    throw notFound('Không tìm thấy công việc');
  }
  if (!hasRole(role, minimum)) throw forbidden();
  return { task, role };
}

export type AccessibleTask = Awaited<ReturnType<typeof requireTask>>['task'];

async function findRole(userId: string, workspaceId: string): Promise<Role | undefined> {
  const member = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: { role: true },
  });
  return member?.role;
}

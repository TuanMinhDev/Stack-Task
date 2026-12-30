import type { Task } from '@stack-task/shared';
import { Prisma } from '../../generated/prisma/client';
import { type AccessibleTask, requireMember, requireProject, requireTask } from '../../lib/access';
import { badRequest, conflict } from '../../lib/http-error';
import { type Transaction, prisma } from '../../lib/prisma';
import { publishChange } from '../../realtime/hub';
import { notify } from '../notifications/notify';
import { recordActivity } from './activity';
import { nextPosition, positionAfter } from './task.position';
import { loadTask } from './task.query';
import type { CreateTaskInput, MoveTaskInput, TaskChanges } from './task.schema';
import { type TransitionInput, announceTransition, planTransition } from './task.transition';

const TRACKED_FIELDS = [
  'title',
  'description',
  'priority',
  'dueDate',
  'dueTime',
  'estimateMinutes',
] as const;

export function announceTask(actorId: string, task: AccessibleTask): void {
  const { workspaceId } = task.project;
  const { id: taskId, projectId } = task;
  publishChange({ scope: 'tasks', workspaceId, projectId, taskId, actorId });
}

export async function assertAssignee(workspaceId: string, assigneeId: string | null | undefined) {
  if (!assigneeId) return;
  const member = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: assigneeId } },
  });
  if (!member) throw badRequest('NOT_A_MEMBER', 'Người này không ở trong nhóm');
  if (member.role === 'VIEWER') {
    throw badRequest('VIEWER_ASSIGNEE', 'Không giao việc cho người chỉ xem');
  }
}

export async function assertLabels(workspaceId: string, labelIds: string[]): Promise<void> {
  const ids = [...new Set(labelIds)];
  const count = await prisma.label.count({ where: { workspaceId, id: { in: ids } } });
  if (count !== ids.length) throw badRequest('UNKNOWN_LABEL', 'Có nhãn không thuộc nhóm này');
}

const toJson = (value: object | null) => (value === null ? Prisma.DbNull : { ...value });

export async function createTask(userId: string, input: CreateTaskInput): Promise<Task> {
  const { project } = await requireProject(userId, input.projectId, 'MEMBER');
  if (input.id && (await prisma.task.findUnique({ where: { id: input.id } }))) {
    await requireTask(userId, input.id, 'MEMBER', { includeDeleted: true });
    return loadTask(input.id);
  }
  const { subtasks, labelIds = [], recurrence = null, statusId, ...fields } = input;
  const status = statusId
    ? project.statuses.find(({ id }) => id === statusId)
    : project.statuses.find(({ category }) => category === 'TODO');
  if (!status) throw badRequest('UNKNOWN_STATUS', 'Cột không thuộc dự án này');
  if (status.category === 'DONE' || status.category === 'REVIEW') {
    throw badRequest('INVALID_STATUS', 'Việc mới phải bắt đầu ở cột Cần làm hoặc Đang làm');
  }
  const { isPersonal } = await prisma.workspace.findUniqueOrThrow({
    where: { id: project.workspaceId },
  });
  const assigneeId = fields.assigneeId ?? (isPersonal ? userId : null);
  await assertAssignee(project.workspaceId, assigneeId);
  await assertLabels(project.workspaceId, labelIds);
  const { id } = await prisma.$transaction(async (tx) => {
    const created = await tx.task.create({
      data: {
        ...fields,
        description: fields.description ?? '',
        dueTime: fields.dueDate ? fields.dueTime : null,
        assigneeId,
        statusId: status.id,
        createdById: userId,
        recurrence: toJson(recurrence),
        position: await nextPosition(tx, status.id),
        labels: { create: [...new Set(labelIds)].map((labelId) => ({ labelId })) },
        subtasks: { create: subtasks.map((title, position) => ({ title, position })) },
      },
    });
    await recordActivity(tx, created.id, userId, 'CREATED');
    return created;
  });
  await notify([assigneeId], { type: 'ASSIGNED', actorId: userId, taskId: id });
  publishChange({
    scope: 'tasks',
    workspaceId: project.workspaceId,
    projectId: project.id,
    taskId: id,
    actorId: userId,
  });
  return loadTask(id);
}

async function planProjectMove(userId: string, task: AccessibleTask, projectId: string) {
  const { project } = await requireProject(userId, projectId, 'MEMBER');
  const status =
    project.statuses.find(({ category }) => category === task.status.category) ??
    project.statuses.find(({ category }) => category === 'TODO')!;
  const isLeaving = project.workspaceId !== task.project.workspaceId;
  const canKeepAssignee =
    !isLeaving ||
    (task.assigneeId &&
      (await requireMember(task.assigneeId, project.workspaceId, 'MEMBER').catch(() => null)));
  return {
    data: {
      projectId,
      statusId: status.id,
      position: await nextPosition(prisma, status.id),
      ...(canKeepAssignee ? {} : { assigneeId: null }),
      ...(status.category === 'TODO' ? { reviewState: 'NONE' as const } : {}),
    },
    isLeaving,
    workspaceId: project.workspaceId,
  };
}

async function recordFieldChanges(
  tx: Transaction,
  userId: string,
  task: AccessibleTask,
  changes: TaskChanges,
) {
  for (const field of TRACKED_FIELDS) {
    const value = changes[field];
    if (value === undefined || value === task[field]) continue;
    const isLong = field === 'description';
    await recordActivity(tx, task.id, userId, 'UPDATED', {
      field,
      from: isLong ? null : String(task[field] ?? ''),
      to: isLong ? null : String(value ?? ''),
    });
  }
  if (changes.assigneeId !== undefined && changes.assigneeId !== task.assigneeId) {
    const assignee =
      changes.assigneeId && (await tx.user.findUnique({ where: { id: changes.assigneeId } }));
    await recordActivity(tx, task.id, userId, 'ASSIGNED', { to: assignee ? assignee.name : null });
  }
}

export async function commitTask(
  tx: Transaction,
  task: Pick<AccessibleTask, 'id' | 'version'>,
  data: Prisma.TaskUncheckedUpdateManyInput,
): Promise<void> {
  const { count } = await tx.task.updateMany({
    where: { id: task.id, version: task.version },
    data: { ...data, version: { increment: 1 } },
  });
  if (count === 0) throw conflict('VERSION_CONFLICT', 'Việc này vừa được người khác sửa');
}

export async function updateTask(
  userId: string,
  id: string,
  changes: TaskChanges,
  baseVersion?: number,
): Promise<Task> {
  const { task, role } = await requireTask(userId, id, 'MEMBER');
  if (baseVersion !== undefined && baseVersion !== task.version) {
    const details = { task: await loadTask(id) };
    throw conflict('VERSION_CONFLICT', 'Việc này vừa được người khác sửa', details);
  }
  const { labelIds, statusId, recurrence, projectId, ...fields } = changes;
  const { workspaceId } = task.project;
  await assertAssignee(workspaceId, fields.assigneeId);
  if (labelIds) await assertLabels(workspaceId, labelIds);
  const move =
    projectId && projectId !== task.projectId
      ? await planProjectMove(userId, task, projectId)
      : null;
  const target = move ? undefined : task.project.statuses.find((status) => status.id === statusId);
  if (statusId && !move && !target) throw badRequest('UNKNOWN_STATUS', 'Cột không thuộc dự án này');
  const transition: TransitionInput | null = target
    ? { task, role, actorId: userId, target }
    : null;
  const isDueChanged = fields.dueDate !== undefined || fields.dueTime !== undefined;

  await prisma.$transaction(async (tx) => {
    const statusData = transition ? await planTransition(tx, transition) : {};
    await recordFieldChanges(tx, userId, task, fields);
    await commitTask(tx, task, {
      ...fields,
      ...(fields.dueDate === null ? { dueTime: null } : {}),
      ...(isDueChanged ? { dueSoonNotified: null, overdueNotified: null } : {}),
      ...(recurrence === undefined ? {} : { recurrence: toJson(recurrence) }),
      ...statusData,
      ...move?.data,
    });
    if (move?.isLeaving) {
      await tx.taskDependency.deleteMany({ where: { OR: [{ taskId: id }, { blockedById: id }] } });
      await tx.stackItem.deleteMany({ where: { taskId: id, userId: { not: userId } } });
    }
    if (labelIds || move?.isLeaving) {
      await tx.taskLabel.deleteMany({ where: { taskId: id } });
      const data = move?.isLeaving ? [] : [...new Set(labelIds)];
      await tx.taskLabel.createMany({ data: data.map((labelId) => ({ taskId: id, labelId })) });
    }
  });
  if (fields.assigneeId && fields.assigneeId !== task.assigneeId) {
    await notify([fields.assigneeId], { type: 'ASSIGNED', actorId: userId, taskId: id });
  }
  if (transition) await announceTransition(transition);
  announceTask(userId, task);
  if (move) {
    publishChange({ scope: 'tasks', workspaceId: move.workspaceId, projectId, actorId: userId });
  }
  return loadTask(id);
}

export async function moveTask(userId: string, id: string, input: MoveTaskInput): Promise<Task> {
  const { task, role } = await requireTask(userId, id, 'MEMBER');
  const target = task.project.statuses.find((status) => status.id === input.statusId);
  if (!target) throw badRequest('UNKNOWN_STATUS', 'Cột không thuộc dự án này');
  const transition = { task, role, actorId: userId, target };
  await prisma.$transaction(async (tx) => {
    const data = await planTransition(tx, transition);
    const position = await positionAfter(tx, target.id, id, input.afterId);
    await commitTask(tx, task, { ...data, position });
  });
  await announceTransition(transition);
  announceTask(userId, task);
  return loadTask(id);
}

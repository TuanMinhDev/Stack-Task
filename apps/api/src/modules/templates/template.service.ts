import {
  type Project,
  type Task,
  type Template,
  type TemplateContent,
  type TemplateKind,
  type TemplateTask,
  addDays,
  daysBetween,
} from '@stack-task/shared';
import type { Prisma } from '../../generated/prisma/client';
import { requireMember, requireProject, requireTask } from '../../lib/access';
import { notFound } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { announce, getProject } from '../projects/project.service';
import { recordActivity } from '../tasks/activity';
import { findTasks } from '../tasks/task.query';
import { createTask } from '../tasks/task.service';
import { BUILTIN_TEMPLATES } from './template.builtin';
import type { ApplyProjectInput, CreateTemplateInput } from './template.schema';

const toTemplate = (row: Prisma.TemplateGetPayload<object>): Template => ({
  id: row.id,
  workspaceId: row.workspaceId,
  kind: row.kind,
  name: row.name,
  description: row.description,
  content: row.content as unknown as TemplateContent,
});

export async function listTemplates(
  userId: string,
  workspaceId: string,
  kind?: TemplateKind,
): Promise<Template[]> {
  await requireMember(userId, workspaceId);
  const rows = await prisma.template.findMany({
    where: { workspaceId, kind },
    orderBy: { createdAt: 'desc' },
  });
  const builtin = BUILTIN_TEMPLATES.filter((template) => !kind || template.kind === kind);
  return [...rows.map(toTemplate), ...builtin];
}

function toTemplateTask(task: Task, startDate: string | null, statusIds: string[]): TemplateTask {
  return {
    title: task.title,
    description: task.description,
    priority: task.priority,
    estimateMinutes: task.estimateMinutes,
    dueOffsetDays: task.dueDate && startDate ? daysBetween(startDate, task.dueDate) : null,
    statusIndex: Math.max(0, statusIds.indexOf(task.statusId)),
    subtasks: task.subtasks.map(({ title }) => title),
  };
}

async function readSource(userId: string, { kind, sourceId }: CreateTemplateInput) {
  const isProject = kind === 'PROJECT';
  const project = isProject
    ? (await requireProject(userId, sourceId, 'ADMIN')).project
    : (await requireTask(userId, sourceId, 'MEMBER')).task.project;
  const tasks = await findTasks(
    isProject ? { projectId: sourceId, deletedAt: null } : { id: sourceId },
  );
  const dueDates = tasks.flatMap(({ dueDate }) => (dueDate ? [dueDate] : []));
  const startDate = isProject ? (dueDates.sort()[0] ?? null) : null;
  const statuses = project.statuses.map(({ name, color, category }) => ({ name, color, category }));
  const statusIds = project.statuses.map(({ id }) => id);
  const content: TemplateContent = {
    color: project.color,
    icon: project.icon,
    statuses,
    tasks: tasks.map((task) => toTemplateTask(task, startDate, statusIds)),
  };
  return { workspaceId: project.workspaceId, content };
}

export async function createTemplate(userId: string, input: CreateTemplateInput) {
  const { workspaceId, content } = await readSource(userId, input);
  const { kind, name, description } = input;
  const json = content as unknown as Prisma.InputJsonValue;
  const row = await prisma.template.create({
    data: { workspaceId, kind, name, description, content: json },
  });
  return toTemplate(row);
}

async function requireTemplate(userId: string, id: string, kind: TemplateKind): Promise<Template> {
  const builtin = BUILTIN_TEMPLATES.find((template) => template.id === id);
  if (builtin && builtin.kind === kind) return builtin;
  const row = await prisma.template.findFirst({ where: { id, kind } });
  if (!row) throw notFound('Không tìm thấy mẫu');
  await requireMember(userId, row.workspaceId);
  return toTemplate(row);
}

function openStatusIndex(content: TemplateContent, index: number): number {
  const category = content.statuses[index]?.category;
  if (category === 'TODO' || category === 'IN_PROGRESS') return index;
  return content.statuses.findIndex((status) => status.category === 'TODO');
}

export async function applyProjectTemplate(
  userId: string,
  id: string,
  input: ApplyProjectInput,
): Promise<Project> {
  const { content, description } = await requireTemplate(userId, id, 'PROJECT');
  await requireMember(userId, input.workspaceId, 'ADMIN');
  const { isPersonal } = await prisma.workspace.findUniqueOrThrow({
    where: { id: input.workspaceId },
  });
  const project = await prisma.$transaction(
    async (tx) => {
      const created = await tx.project.create({
        data: {
          workspaceId: input.workspaceId,
          name: input.name,
          description,
          color: content.color,
          icon: content.icon,
          requiresReview: content.statuses.some(({ category }) => category === 'REVIEW'),
          statuses: {
            create: content.statuses.map((status, position) => ({ ...status, position })),
          },
        },
        include: { statuses: { orderBy: { position: 'asc' } } },
      });
      for (const [index, task] of content.tasks.entries()) {
        const { subtasks, dueOffsetDays, statusIndex, ...fields } = task;
        const { id: taskId } = await tx.task.create({
          data: {
            ...fields,
            projectId: created.id,
            statusId: created.statuses[openStatusIndex(content, statusIndex)]!.id,
            dueDate: dueOffsetDays === null ? null : addDays(input.startDate, dueOffsetDays),
            position: (index + 1) * 1024,
            createdById: userId,
            assigneeId: isPersonal ? userId : null,
            subtasks: { create: subtasks.map((title, position) => ({ title, position })) },
          },
        });
        await recordActivity(tx, taskId, userId, 'CREATED');
      }
      return created;
    },
    { timeout: 30_000 },
  );
  announce(userId, project);
  return getProject(userId, project.id);
}

export async function applyTaskTemplate(
  userId: string,
  id: string,
  { projectId, startDate }: { projectId: string; startDate: string },
): Promise<Task> {
  const { content } = await requireTemplate(userId, id, 'TASK');
  const task = content.tasks[0];
  if (!task) throw notFound('Mẫu này không có việc nào');
  const { subtasks, title, description, priority, estimateMinutes, dueOffsetDays } = task;
  const dueDate = dueOffsetDays === null ? null : addDays(startDate, dueOffsetDays);
  const input = { projectId, title, description, priority, estimateMinutes, subtasks, dueDate };
  return createTask(userId, input);
}

export async function deleteTemplate(userId: string, id: string): Promise<void> {
  const row = await prisma.template.findUnique({ where: { id } });
  if (!row) throw notFound('Không tìm thấy mẫu');
  await requireMember(userId, row.workspaceId, 'ADMIN');
  await prisma.template.delete({ where: { id } });
}

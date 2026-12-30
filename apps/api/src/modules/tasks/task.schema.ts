import { PRIORITIES, RECURRENCE_FREQUENCIES } from '@stack-task/shared';
import { z } from 'zod';
import { dateField, idField, requiredText, timeField } from '../../lib/fields';

const recurrenceField = z.object({
  frequency: z.enum(RECURRENCE_FREQUENCIES),
  interval: z.number().int().min(1).max(99),
  weekdays: z.array(z.number().int().min(0).max(6)).max(7),
  until: dateField.nullable(),
});
const editable = {
  title: requiredText('Tên việc', 255),
  description: z.string().max(10_000),
  priority: z.enum(PRIORITIES),
  dueDate: dateField.nullable(),
  dueTime: timeField.nullable(),
  estimateMinutes: z.number().int().min(1).max(60_000).nullable(),
  assigneeId: idField.nullable(),
  statusId: idField,
  recurrence: recurrenceField.nullable(),
  labelIds: z.array(idField).max(20),
};

export const createTaskSchema = z.object({
  id: idField.optional(),
  projectId: idField,
  ...z.object(editable).partial().shape,
  title: editable.title,
  subtasks: z.array(requiredText('Việc con', 255)).max(100).default([]),
});
export const updateTaskSchema = z.object({
  baseVersion: z.number().int().positive().optional(),
  changes: z.object({ ...editable, projectId: idField }).partial(),
});
export const moveTaskSchema = z.object({
  statusId: idField,
  afterId: idField.nullable(),
});
export const bulkSchema = z.object({
  taskIds: z.array(idField).min(1, 'Hãy chọn ít nhất một việc').max(100, 'Chọn tối đa 100 việc'),
  action: z.discriminatedUnion('type', [
    z.object({ type: z.literal('COMPLETE') }),
    z.object({ type: z.literal('DELETE') }),
    z.object({
      type: z.literal('UPDATE'),
      changes: z
        .object({
          priority: editable.priority,
          dueDate: editable.dueDate,
          assigneeId: editable.assigneeId,
          statusId: editable.statusId,
          addLabelId: idField,
        })
        .partial(),
    }),
  ]),
});
export const taskListSchema = z.object({
  scope: z.enum(['mine', 'project', 'trash']),
  projectId: idField.optional(),
  workspaceId: idField.optional(),
});
export const createSubtaskSchema = z.object({
  id: idField.optional(),
  title: requiredText('Việc con', 255),
});
export const updateSubtaskSchema = z.object({
  title: requiredText('Việc con', 255).optional(),
  isDone: z.boolean().optional(),
});
export const orderSchema = z.object({ ids: z.array(idField).max(200) });
export const dependencySchema = z.object({ blockedById: idField });
export const rejectSchema = z.object({ note: requiredText('Lý do', 500) });

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type TaskChanges = z.infer<typeof updateTaskSchema>['changes'];
export type MoveTaskInput = z.infer<typeof moveTaskSchema>;
export type BulkInput = z.infer<typeof bulkSchema>;
export type BulkAction = BulkInput['action'];
export type TaskListQuery = z.infer<typeof taskListSchema>;

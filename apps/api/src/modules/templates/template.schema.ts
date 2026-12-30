import { TEMPLATE_KINDS } from '@stack-task/shared';
import { z } from 'zod';
import { dateField, idField, requiredText } from '../../lib/fields';

export const templateListSchema = z.object({
  workspaceId: idField,
  kind: z.enum(TEMPLATE_KINDS).optional(),
});
export const createTemplateSchema = z.object({
  kind: z.enum(TEMPLATE_KINDS),
  sourceId: idField,
  name: requiredText('Tên mẫu', 120),
  description: z.string().trim().max(500).default(''),
});
export const applyProjectSchema = z.object({
  workspaceId: idField,
  name: requiredText('Tên dự án', 120),
  startDate: dateField,
});
export const applyTaskSchema = z.object({ projectId: idField, startDate: dateField });

export type CreateTemplateInput = z.infer<typeof createTemplateSchema>;
export type ApplyProjectInput = z.infer<typeof applyProjectSchema>;

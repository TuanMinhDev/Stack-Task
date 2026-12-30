import { STATUS_CATEGORIES } from '@stack-task/shared';
import { z } from 'zod';
import { colorField, idField, requiredText } from '../../lib/fields';

const icon = z.string().regex(/^[a-z0-9-]{1,40}$/, 'Biểu tượng không hợp lệ');
const description = z.string().trim().max(2000);

export const createProjectSchema = z.object({
  workspaceId: idField,
  name: requiredText('Tên dự án', 120),
  description: description.default(''),
  color: colorField.default('#3B3A8F'),
  icon: icon.default('layers'),
  requiresReview: z.boolean().default(false),
});
export const updateProjectSchema = z.object({
  name: requiredText('Tên dự án', 120).optional(),
  description: description.optional(),
  color: colorField.optional(),
  icon: icon.optional(),
  requiresReview: z.boolean().optional(),
  isArchived: z.boolean().optional(),
});
export const statusesSchema = z.object({
  statuses: z
    .array(
      z.object({
        id: idField.optional(),
        name: requiredText('Tên cột', 60),
        color: colorField,
        category: z.enum(STATUS_CATEGORIES),
      }),
    )
    .min(2, 'Dự án cần ít nhất 2 cột')
    .max(12, 'Dự án có tối đa 12 cột'),
});
export const projectListSchema = z.object({
  workspaceId: idField.optional(),
  archived: z.enum(['true', 'false']).default('false'),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type StatusInput = z.infer<typeof statusesSchema>['statuses'][number];
export type ProjectListQuery = z.infer<typeof projectListSchema>;

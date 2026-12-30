import { PRIORITIES, STATUS_CATEGORIES } from '@stack-task/shared';
import { z } from 'zod';
import { idField, requiredText } from '../../lib/fields';

const criteriaSchema = z
  .object({
    text: z.string().trim().max(100),
    projectIds: z.array(idField).max(50),
    assigneeIds: z.array(idField).max(50),
    labelIds: z.array(idField).max(50),
    priorities: z.array(z.enum(PRIORITIES)),
    categories: z.array(z.enum(STATUS_CATEGORIES)),
    due: z.enum(['OVERDUE', 'TODAY', 'WEEK', 'NONE']),
  })
  .partial();

export const filterListSchema = z.object({ workspaceId: idField });
export const runFilterSchema = z.object({ workspaceId: idField, criteria: criteriaSchema });
export const createFilterSchema = runFilterSchema.extend({ name: requiredText('Tên bộ lọc', 80) });

export type RunFilterInput = z.infer<typeof runFilterSchema>;
export type CreateFilterInput = z.infer<typeof createFilterSchema>;

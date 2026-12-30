import { TIME_ENTRY_KINDS } from '@stack-task/shared';
import { z } from 'zod';
import { idField } from '../../lib/fields';

export const createTimeEntrySchema = z.object({
  id: idField.optional(),
  taskId: idField,
  kind: z.enum(TIME_ENTRY_KINDS),
  startedAt: z.iso.datetime('Thời điểm không hợp lệ'),
  seconds: z.number().int().min(1, 'Thời gian phải lớn hơn 0').max(86_400, 'Tối đa 24 giờ'),
});
export const timeEntryListSchema = z.object({ taskId: idField });

export type CreateTimeEntryInput = z.infer<typeof createTimeEntrySchema>;

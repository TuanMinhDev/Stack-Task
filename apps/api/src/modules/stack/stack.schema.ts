import { z } from 'zod';
import { dateField, idField } from '../../lib/fields';

const taskIds = z.array(idField).max(100, 'Chồng việc có tối đa 100 việc');

export const replaceStackSchema = z.object({ ids: taskIds });
export const dateSchema = z.object({ date: dateField });
export const planDaySchema = z.object({ taskIds });
export const reviewDaySchema = z.object({ reflection: z.string().trim().max(1000).default('') });

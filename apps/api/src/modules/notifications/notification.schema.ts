import { z } from 'zod';
import { idField } from '../../lib/fields';

export const notificationListSchema = z.object({
  cursor: idField.optional(),
  unread: z.enum(['true', 'false']).default('false'),
});

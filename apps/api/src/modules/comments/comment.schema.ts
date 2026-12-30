import { z } from 'zod';
import { idField, requiredText } from '../../lib/fields';

export const commentSchema = z.object({
  id: idField.optional(),
  body: requiredText('Bình luận', 5000),
  mentionIds: z.array(idField).max(50).default([]),
});

export type CommentInput = z.infer<typeof commentSchema>;

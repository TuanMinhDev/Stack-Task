import { z } from 'zod';
import { colorField, idField, requiredText } from '../../lib/fields';

export const createWorkspaceSchema = z.object({
  name: requiredText('Tên nhóm', 100),
  color: colorField.default('#3B3A8F'),
});
export const updateWorkspaceSchema = z.object({
  name: requiredText('Tên nhóm', 100).optional(),
  color: colorField.optional(),
});
export const joinSchema = z.object({
  code: z
    .string('Hãy nhập mã mời')
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{8}$/, 'Mã mời gồm 8 ký tự'),
});
export const memberRoleSchema = z.object({ role: z.enum(['ADMIN', 'MEMBER', 'VIEWER']) });
export const transferSchema = z.object({ userId: idField });

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;

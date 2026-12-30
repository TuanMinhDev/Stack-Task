import { z } from 'zod';
import { colorField, idField, requiredText } from '../../lib/fields';

export const labelListSchema = z.object({ workspaceId: idField });
export const createLabelSchema = z.object({
  workspaceId: idField,
  name: requiredText('Tên nhãn', 50),
  color: colorField,
});
export const updateLabelSchema = z.object({
  name: requiredText('Tên nhãn', 50).optional(),
  color: colorField.optional(),
});

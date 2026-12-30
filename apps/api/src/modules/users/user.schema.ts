import { z } from 'zod';
import { requiredText, timezoneField } from '../../lib/fields';
import { passwordField } from '../auth/auth.schema';

export const updateProfileSchema = z.object({
  name: requiredText('Họ tên', 100).optional(),
  timezone: timezoneField.optional(),
  dailyCapacityMinutes: z.number().int().min(30).max(1440).optional(),
});
export const changePasswordSchema = z.object({
  currentPassword: z.string('Hãy nhập mật khẩu hiện tại').min(1, 'Hãy nhập mật khẩu hiện tại'),
  newPassword: passwordField,
});
export const deleteAccountSchema = z.object({
  password: z.string('Hãy nhập mật khẩu').min(1, 'Hãy nhập mật khẩu'),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

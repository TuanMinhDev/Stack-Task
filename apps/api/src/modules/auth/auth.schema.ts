import { z } from 'zod';
import { requiredText } from '../../lib/fields';

export const emailField = z
  .string('Email không được để trống')
  .trim()
  .toLowerCase()
  .pipe(z.email('Email không đúng định dạng').max(191));
export const passwordField = z
  .string('Mật khẩu không được để trống')
  .min(8, 'Mật khẩu cần ít nhất 8 ký tự')
  .max(72, 'Mật khẩu tối đa 72 ký tự');
const deviceName = z.string().trim().max(100).default('Thiết bị không rõ');

export const registerSchema = z.object({
  name: requiredText('Họ tên', 100),
  email: emailField,
  password: passwordField,
  deviceName,
});
export const loginSchema = z.object({
  email: emailField,
  password: z.string('Mật khẩu không được để trống').min(1, 'Mật khẩu không được để trống'),
  deviceName,
});
export const refreshSchema = z.object({ refreshToken: z.string().min(1) });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

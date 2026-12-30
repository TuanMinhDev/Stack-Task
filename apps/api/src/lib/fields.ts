import { isValidDate } from '@stack-task/shared';
import { z } from 'zod';

export const idField = z.uuid('Mã không hợp lệ');
export const dateField = z.string().refine(isValidDate, 'Ngày không hợp lệ');
export const timeField = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Giờ không hợp lệ');
export const colorField = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Màu không hợp lệ');
export const requiredText = (label: string, max: number) =>
  z
    .string(`${label} không được để trống`)
    .trim()
    .min(1, `${label} không được để trống`)
    .max(max, `${label} tối đa ${max} ký tự`);
export const timezoneField = z.string().refine((value) => {
  try {
    return Boolean(new Intl.DateTimeFormat('en', { timeZone: value }));
  } catch {
    return false;
  }
}, 'Múi giờ không hợp lệ');

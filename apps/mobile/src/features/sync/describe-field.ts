import type { FieldValues, Priority, Recurrence } from '@stack-task/shared';
import { PRIORITY_META } from '@/features/tasks/meta';
import { formatDay, formatMinutes, formatRecurrence } from '@/lib/format';

export const FIELD_LABELS: Record<string, string> = {
  title: 'Tên việc',
  description: 'Mô tả',
  priority: 'Ưu tiên',
  dueDate: 'Ngày hạn',
  dueTime: 'Giờ hạn',
  estimateMinutes: 'Dự kiến',
  assigneeId: 'Người làm',
  statusId: 'Trạng thái',
  projectId: 'Dự án',
  recurrence: 'Lặp lại',
  labelIds: 'Nhãn',
};

export interface NameLookup {
  person: (id: string) => string | undefined;
  status: (id: string) => string | undefined;
  project: (id: string) => string | undefined;
  label: (id: string) => string | undefined;
}

const UNKNOWN = 'Đã đổi';

export function describeField(field: string, values: FieldValues, names: NameLookup): string {
  const value = values[field];
  if (value === null || value === undefined || value === '') return 'Bỏ trống';
  if (field === 'priority') return PRIORITY_META[value as Priority].label;
  if (field === 'dueDate') return formatDay(value as string);
  if (field === 'estimateMinutes') return formatMinutes(value as number);
  if (field === 'recurrence') return formatRecurrence(value as Recurrence);
  if (field === 'assigneeId') return names.person(value as string) ?? UNKNOWN;
  if (field === 'statusId') return names.status(value as string) ?? UNKNOWN;
  if (field === 'projectId') return names.project(value as string) ?? UNKNOWN;
  if (field === 'labelIds') {
    const ids = value as string[];
    return ids.length === 0 ? 'Bỏ trống' : ids.map((id) => names.label(id) ?? UNKNOWN).join(', ');
  }
  return String(value);
}

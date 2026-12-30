import type { StackReason } from '@stack-task/shared';
import type { Colors } from '@/theme';

export const REASON_META: Record<
  StackReason,
  { label: string; background: keyof Colors; color: keyof Colors }
> = {
  OVERDUE: { label: 'Quá hạn', background: 'dangerSoft', color: 'danger' },
  DUE_TODAY: { label: 'Hạn hôm nay', background: 'warningSoft', color: 'warning' },
  BLOCKING: { label: 'Có người đang chờ', background: 'primarySoft', color: 'primary' },
  PRIORITY: { label: 'Ưu tiên cao', background: 'warningSoft', color: 'warning' },
  DUE_SOON: { label: 'Sắp tới hạn', background: 'primarySoft', color: 'primary' },
  BLOCKED: { label: 'Phải chờ việc khác', background: 'dangerSoft', color: 'danger' },
};

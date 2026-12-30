import type { Priority, ReviewState, Role, StatusCategory } from '@stack-task/shared';
import type { IconName } from '@/components/ui';
import type { Colors } from '@/theme';

export const PRIORITY_META: Record<Priority, { label: string; color: keyof Colors }> = {
  URGENT: { label: 'Khẩn cấp', color: 'danger' },
  HIGH: { label: 'Cao', color: 'warning' },
  NORMAL: { label: 'Bình thường', color: 'primary' },
  LOW: { label: 'Thấp', color: 'faint' },
};

export const PRIORITY_ORDER: Priority[] = ['URGENT', 'HIGH', 'NORMAL', 'LOW'];

export const CATEGORY_META: Record<StatusCategory, { label: string; icon: IconName }> = {
  TODO: { label: 'Cần làm', icon: 'ellipse-outline' },
  IN_PROGRESS: { label: 'Đang làm', icon: 'play-circle-outline' },
  REVIEW: { label: 'Chờ duyệt', icon: 'eye-outline' },
  DONE: { label: 'Xong', icon: 'checkmark-circle-outline' },
};

export const REVIEW_LABELS: Record<ReviewState, string | null> = {
  NONE: null,
  PENDING: 'Đang chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Bị trả lại',
};

export const ROLE_LABELS: Record<Role, string> = {
  OWNER: 'Chủ nhóm',
  ADMIN: 'Quản trị',
  MEMBER: 'Thành viên',
  VIEWER: 'Chỉ xem',
};

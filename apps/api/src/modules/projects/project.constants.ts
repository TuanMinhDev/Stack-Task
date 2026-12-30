import type { StatusCategory } from '@stack-task/shared';

interface StatusDraft {
  name: string;
  color: string;
  category: StatusCategory;
}

export const REVIEW_STATUS: StatusDraft = {
  name: 'Chờ duyệt',
  color: '#7C5CF0',
  category: 'REVIEW',
};

export const DEFAULT_STATUSES: StatusDraft[] = [
  { name: 'Cần làm', color: '#74809A', category: 'TODO' },
  { name: 'Đang làm', color: '#0284C7', category: 'IN_PROGRESS' },
  { name: 'Xong', color: '#1E9460', category: 'DONE' },
];

export function statusesFor(requiresReview: boolean): StatusDraft[] {
  if (!requiresReview) return DEFAULT_STATUSES;
  return [...DEFAULT_STATUSES.slice(0, -1), REVIEW_STATUS, DEFAULT_STATUSES.at(-1)!];
}

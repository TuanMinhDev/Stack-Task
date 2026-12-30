import type { StatusCategory } from '@stack-task/shared';

interface StatusDraft {
  name: string;
  color: string;
  category: StatusCategory;
}

export const REVIEW_STATUS: StatusDraft = {
  name: 'Chờ duyệt',
  color: '#8B5CF6',
  category: 'REVIEW',
};

export const DEFAULT_STATUSES: StatusDraft[] = [
  { name: 'Cần làm', color: '#7C7F98', category: 'TODO' },
  { name: 'Đang làm', color: '#2F80ED', category: 'IN_PROGRESS' },
  { name: 'Xong', color: '#1F9D6B', category: 'DONE' },
];

export function statusesFor(requiresReview: boolean): StatusDraft[] {
  if (!requiresReview) return DEFAULT_STATUSES;
  return [...DEFAULT_STATUSES.slice(0, -1), REVIEW_STATUS, DEFAULT_STATUSES.at(-1)!];
}

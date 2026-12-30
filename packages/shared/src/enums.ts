export const ROLES = ['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'] as const;
export type Role = (typeof ROLES)[number];

export const PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const STATUS_CATEGORIES = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'] as const;
export type StatusCategory = (typeof STATUS_CATEGORIES)[number];

export const REVIEW_STATES = ['NONE', 'PENDING', 'APPROVED', 'REJECTED'] as const;
export type ReviewState = (typeof REVIEW_STATES)[number];

export const RECURRENCE_FREQUENCIES = ['DAILY', 'WEEKLY', 'MONTHLY'] as const;
export type RecurrenceFrequency = (typeof RECURRENCE_FREQUENCIES)[number];

export const TIME_ENTRY_KINDS = ['FOCUS', 'MANUAL'] as const;
export type TimeEntryKind = (typeof TIME_ENTRY_KINDS)[number];

export const TEMPLATE_KINDS = ['PROJECT', 'TASK'] as const;
export type TemplateKind = (typeof TEMPLATE_KINDS)[number];

export const NOTIFICATION_TYPES = [
  'ASSIGNED',
  'MENTIONED',
  'COMMENTED',
  'DUE_SOON',
  'OVERDUE',
  'REVIEW_REQUESTED',
  'REVIEW_APPROVED',
  'REVIEW_REJECTED',
  'UNBLOCKED',
  'MEMBER_JOINED',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const ACTIVITY_TYPES = [
  'CREATED',
  'UPDATED',
  'STATUS_CHANGED',
  'ASSIGNED',
  'COMPLETED',
  'REOPENED',
  'REVIEW_REQUESTED',
  'REVIEW_APPROVED',
  'REVIEW_REJECTED',
  'ATTACHED',
  'DELETED',
  'RESTORED',
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

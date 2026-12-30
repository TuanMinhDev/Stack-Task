import type { UserSummary } from '@stack-task/shared';

export const userSelect = { id: true, name: true, avatarKey: true } as const;

export function toUserSummary(user: {
  id: string;
  name: string;
  avatarKey: string | null;
}): UserSummary {
  return { id: user.id, name: user.name, avatarVersion: user.avatarKey };
}

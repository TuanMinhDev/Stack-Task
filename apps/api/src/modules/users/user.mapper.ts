import type { CurrentUser } from '@stack-task/shared';
import type { User } from '../../generated/prisma/client';
import { toUserSummary } from '../../lib/user-summary';

export function toCurrentUser(user: User): CurrentUser {
  return {
    ...toUserSummary(user),
    email: user.email,
    timezone: user.timezone,
    dailyCapacityMinutes: user.dailyCapacityMinutes,
  };
}

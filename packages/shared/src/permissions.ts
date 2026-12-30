import type { Role } from './enums';

const RANK: Record<Role, number> = { VIEWER: 0, MEMBER: 1, ADMIN: 2, OWNER: 3 };

export function hasRole(role: Role, minimum: Role): boolean {
  return RANK[role] >= RANK[minimum];
}

export function canManageMember(actor: Role, target: Role): boolean {
  return hasRole(actor, 'ADMIN') && RANK[actor] > RANK[target];
}

export function canReviewTask(role: Role, userId: string, creatorId: string): boolean {
  return hasRole(role, 'ADMIN') || (hasRole(role, 'MEMBER') && userId === creatorId);
}

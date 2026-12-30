import { randomInt } from 'node:crypto';
import type { Prisma } from '../../generated/prisma/client';
import { DEFAULT_STATUSES } from '../projects/project.constants';

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function createInviteCode(): string {
  return Array.from({ length: 8 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
}

export function buildPersonalWorkspace(userId: string): Prisma.WorkspaceCreateInput {
  return {
    name: 'Cá nhân',
    color: '#2563EB',
    isPersonal: true,
    inviteCode: createInviteCode(),
    members: { create: { userId, role: 'OWNER' } },
    projects: {
      create: {
        name: 'Việc của tôi',
        description: '',
        color: '#2563EB',
        icon: 'inbox',
        statuses: { create: DEFAULT_STATUSES.map((status, position) => ({ ...status, position })) },
      },
    },
  };
}

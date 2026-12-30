import type { AuthResult } from '@stack-task/shared';
import bcrypt from 'bcryptjs';
import { conflict, unauthorized } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { toCurrentUser } from '../users/user.mapper';
import { buildPersonalWorkspace } from '../workspaces/workspace.factory';
import type { LoginInput, RegisterInput } from './auth.schema';
import { createSession } from './session.service';

const BCRYPT_ROUNDS = 11;
const DUMMY_HASH = bcrypt.hashSync('no-such-account', BCRYPT_ROUNDS);

export const hashPassword = (password: string) => bcrypt.hash(password, BCRYPT_ROUNDS);

export async function register(input: RegisterInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw conflict('EMAIL_TAKEN', 'Email này đã có tài khoản');
  const passwordHash = await hashPassword(input.password);
  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: { email: input.email, name: input.name, passwordHash },
    });
    await tx.workspace.create({ data: buildPersonalWorkspace(created.id) });
    return created;
  });
  return { user: toCurrentUser(user), ...(await createSession(user.id, input.deviceName)) };
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const isValid = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || user.deletedAt || !isValid) {
    throw unauthorized('INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng');
  }
  return { user: toCurrentUser(user), ...(await createSession(user.id, input.deviceName)) };
}

export async function verifyPassword(userId: string, password: string): Promise<boolean> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  return bcrypt.compare(password, user.passwordHash);
}

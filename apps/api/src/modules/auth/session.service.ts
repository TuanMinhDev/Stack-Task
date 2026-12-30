import { createHash, randomBytes } from 'node:crypto';
import type { SessionInfo, TokenPair } from '@stack-task/shared';
import type { AuthContext } from '../../lib/request';
import { notFound, unauthorized } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';

export const ACCESS_TTL_MS = 15 * 60 * 1000;
export const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const REUSE_GRACE_MS = 2 * 60 * 1000;

const hash = (token: string) => createHash('sha256').update(token).digest('hex');

function issueTokens() {
  const tokens: TokenPair = {
    accessToken: randomBytes(32).toString('base64url'),
    refreshToken: randomBytes(32).toString('base64url'),
  };
  const now = Date.now();
  const columns = {
    accessHash: hash(tokens.accessToken),
    refreshHash: hash(tokens.refreshToken),
    accessExpiresAt: new Date(now + ACCESS_TTL_MS),
    refreshExpiresAt: new Date(now + REFRESH_TTL_MS),
    refreshedAt: new Date(now),
  };
  return { tokens, columns };
}

export async function createSession(userId: string, deviceName: string): Promise<TokenPair> {
  const { tokens, columns } = issueTokens();
  await prisma.session.deleteMany({ where: { userId, refreshExpiresAt: { lt: new Date() } } });
  await prisma.session.create({ data: { userId, deviceName, ...columns } });
  return tokens;
}

export async function findSession(accessToken: string | undefined): Promise<AuthContext> {
  if (!accessToken) throw unauthorized('UNAUTHORIZED', 'Bạn cần đăng nhập');
  const session = await prisma.session.findUnique({ where: { accessHash: hash(accessToken) } });
  if (!session || session.accessExpiresAt < new Date()) {
    throw unauthorized('ACCESS_TOKEN_EXPIRED', 'Phiên đăng nhập đã hết hạn');
  }
  return { userId: session.userId, sessionId: session.id };
}

export async function rotateSession(refreshToken: string): Promise<TokenPair> {
  const refreshHash = hash(refreshToken);
  const { tokens, columns } = issueTokens();
  const { count } = await prisma.session.updateMany({
    where: { refreshHash, refreshExpiresAt: { gt: new Date() } },
    data: { ...columns, previousRefreshHash: refreshHash },
  });
  if (count === 1) return tokens;

  const reused = await prisma.session.findFirst({
    where: { previousRefreshHash: refreshHash, refreshExpiresAt: { gt: new Date() } },
  });
  if (reused && Date.now() - reused.refreshedAt.getTime() <= REUSE_GRACE_MS) {
    const { refreshedAt: _refreshedAt, ...renewed } = columns;
    await prisma.session.update({ where: { id: reused.id }, data: renewed });
    return tokens;
  }
  if (reused) await prisma.session.deleteMany({ where: { id: reused.id } });
  throw unauthorized('REFRESH_TOKEN_INVALID', 'Phiên đăng nhập đã hết hạn, hãy đăng nhập lại');
}

export async function listSessions({ userId, sessionId }: AuthContext): Promise<SessionInfo[]> {
  const sessions = await prisma.session.findMany({
    where: { userId, refreshExpiresAt: { gt: new Date() } },
    orderBy: { refreshedAt: 'desc' },
  });
  return sessions.map((session) => ({
    id: session.id,
    deviceName: session.deviceName,
    lastUsedAt: session.refreshedAt.toISOString(),
    createdAt: session.createdAt.toISOString(),
    isCurrent: session.id === sessionId,
  }));
}

export async function revokeSession(userId: string, id: string): Promise<void> {
  const { count } = await prisma.session.deleteMany({ where: { id, userId } });
  if (count === 0) throw notFound('Không tìm thấy thiết bị');
}

export async function revokeOtherSessions({ userId, sessionId }: AuthContext): Promise<void> {
  await prisma.session.deleteMany({ where: { userId, id: { not: sessionId } } });
}

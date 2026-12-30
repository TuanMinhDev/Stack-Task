import type { Request } from 'express';
import type { ZodType } from 'zod';
import { badRequest, unauthorized } from './http-error';

export interface AuthContext {
  userId: string;
  sessionId: string;
}

declare module 'express-serve-static-core' {
  interface Request {
    auth?: AuthContext;
  }
}

export function authOf(req: Request): AuthContext {
  if (!req.auth) throw unauthorized('UNAUTHORIZED', 'Bạn cần đăng nhập');
  return req.auth;
}

export function parse<T>(schema: ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value ?? {});
  if (result.success) return result.data;
  const issue = result.error.issues[0]!;
  throw badRequest('VALIDATION', issue.message, { field: issue.path.join('.') });
}

export function param(req: Request, name: string): string {
  const value = req.params[name];
  return typeof value === 'string' ? value : '';
}

import type { Request, Response } from 'express';
import { authOf, param, parse } from '../../lib/request';
import { loginSchema, refreshSchema, registerSchema } from './auth.schema';
import * as authService from './auth.service';
import * as sessions from './session.service';

export async function register(req: Request, res: Response) {
  res.status(201).json(await authService.register(parse(registerSchema, req.body)));
}

export async function login(req: Request, res: Response) {
  res.json(await authService.login(parse(loginSchema, req.body)));
}

export async function refresh(req: Request, res: Response) {
  const { refreshToken } = parse(refreshSchema, req.body);
  res.json(await sessions.rotateSession(refreshToken));
}

export async function logout(req: Request, res: Response) {
  const { userId, sessionId } = authOf(req);
  await sessions.revokeSession(userId, sessionId);
  res.status(204).end();
}

export async function listSessions(req: Request, res: Response) {
  res.json(await sessions.listSessions(authOf(req)));
}

export async function revokeSession(req: Request, res: Response) {
  await sessions.revokeSession(authOf(req).userId, param(req, 'id'));
  res.status(204).end();
}

export async function revokeOthers(req: Request, res: Response) {
  await sessions.revokeOtherSessions(authOf(req));
  res.status(204).end();
}

import type { NextFunction, Request, Response } from 'express';
import { findSession } from '../modules/auth/session.service';

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  req.auth = await findSession(scheme === 'Bearer' ? token : undefined);
  next();
}

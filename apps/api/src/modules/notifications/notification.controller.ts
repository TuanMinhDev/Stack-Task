import type { Request, Response } from 'express';
import { authOf, param, parse } from '../../lib/request';
import { notificationListSchema } from './notification.schema';
import * as service from './notification.service';

export async function list(req: Request, res: Response) {
  const query = parse(notificationListSchema, req.query);
  res.json(await service.listNotifications(authOf(req).userId, query));
}

export async function markRead(req: Request, res: Response) {
  await service.markRead(authOf(req).userId, param(req, 'id'));
  res.status(204).end();
}

export async function markAllRead(req: Request, res: Response) {
  await service.markRead(authOf(req).userId);
  res.status(204).end();
}

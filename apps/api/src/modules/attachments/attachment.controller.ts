import type { Request, Response } from 'express';
import { badRequest } from '../../lib/http-error';
import { authOf, param } from '../../lib/request';
import * as service from './attachment.service';

export async function list(req: Request, res: Response) {
  res.json(await service.listAttachments(authOf(req).userId, param(req, 'taskId')));
}

export async function create(req: Request, res: Response) {
  if (!req.file) throw badRequest('NO_FILE', 'Hãy chọn tệp');
  const { userId } = authOf(req);
  res.status(201).json(await service.addAttachment(userId, param(req, 'taskId'), req.file));
}

export async function download(req: Request, res: Response) {
  const { userId } = authOf(req);
  const file = await service.getFile(userId, param(req, 'taskId'), param(req, 'id'));
  res.set({ 'Content-Type': file.mimeType, 'Cache-Control': 'private, max-age=86400' });
  res.download(file.path, file.fileName);
}

export async function remove(req: Request, res: Response) {
  await service.deleteAttachment(authOf(req).userId, param(req, 'taskId'), param(req, 'id'));
  res.status(204).end();
}

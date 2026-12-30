import type { Request, Response } from 'express';
import { authOf, param, parse } from '../../lib/request';
import { commentSchema } from './comment.schema';
import * as service from './comment.service';

export async function list(req: Request, res: Response) {
  res.json(await service.listComments(authOf(req).userId, param(req, 'taskId')));
}

export async function create(req: Request, res: Response) {
  const input = parse(commentSchema, req.body);
  res.status(201).json(await service.addComment(authOf(req).userId, param(req, 'taskId'), input));
}

export async function update(req: Request, res: Response) {
  const input = parse(commentSchema, req.body);
  const { userId } = authOf(req);
  res.json(await service.editComment(userId, param(req, 'taskId'), param(req, 'id'), input));
}

export async function remove(req: Request, res: Response) {
  await service.deleteComment(authOf(req).userId, param(req, 'taskId'), param(req, 'id'));
  res.status(204).end();
}

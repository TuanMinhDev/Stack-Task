import type { Request, Response } from 'express';
import { authOf, param, parse } from '../../lib/request';
import { createLabelSchema, labelListSchema, updateLabelSchema } from './label.schema';
import * as service from './label.service';

export async function list(req: Request, res: Response) {
  const { workspaceId } = parse(labelListSchema, req.query);
  res.json(await service.listLabels(authOf(req).userId, workspaceId));
}

export async function create(req: Request, res: Response) {
  const input = parse(createLabelSchema, req.body);
  res.status(201).json(await service.createLabel(authOf(req).userId, input));
}

export async function update(req: Request, res: Response) {
  const input = parse(updateLabelSchema, req.body);
  res.json(await service.updateLabel(authOf(req).userId, param(req, 'id'), input));
}

export async function remove(req: Request, res: Response) {
  await service.deleteLabel(authOf(req).userId, param(req, 'id'));
  res.status(204).end();
}

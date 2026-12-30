import type { Request, Response } from 'express';
import { authOf, param, parse } from '../../lib/request';
import {
  applyProjectSchema,
  applyTaskSchema,
  createTemplateSchema,
  templateListSchema,
} from './template.schema';
import * as service from './template.service';

export async function list(req: Request, res: Response) {
  const { workspaceId, kind } = parse(templateListSchema, req.query);
  res.json(await service.listTemplates(authOf(req).userId, workspaceId, kind));
}

export async function create(req: Request, res: Response) {
  const input = parse(createTemplateSchema, req.body);
  res.status(201).json(await service.createTemplate(authOf(req).userId, input));
}

export async function applyProject(req: Request, res: Response) {
  const input = parse(applyProjectSchema, req.body);
  const { userId } = authOf(req);
  res.status(201).json(await service.applyProjectTemplate(userId, param(req, 'id'), input));
}

export async function applyTask(req: Request, res: Response) {
  const input = parse(applyTaskSchema, req.body);
  const { userId } = authOf(req);
  res.status(201).json(await service.applyTaskTemplate(userId, param(req, 'id'), input));
}

export async function remove(req: Request, res: Response) {
  await service.deleteTemplate(authOf(req).userId, param(req, 'id'));
  res.status(204).end();
}

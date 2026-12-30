import type { Request, Response } from 'express';
import { authOf, param, parse } from '../../lib/request';
import {
  createProjectSchema,
  projectListSchema,
  statusesSchema,
  updateProjectSchema,
} from './project.schema';
import * as service from './project.service';
import { replaceStatuses } from './status.service';

export async function list(req: Request, res: Response) {
  res.json(await service.listProjects(authOf(req).userId, parse(projectListSchema, req.query)));
}

export async function get(req: Request, res: Response) {
  res.json(await service.getProject(authOf(req).userId, param(req, 'id')));
}

export async function create(req: Request, res: Response) {
  const input = parse(createProjectSchema, req.body);
  res.status(201).json(await service.createProject(authOf(req).userId, input));
}

export async function update(req: Request, res: Response) {
  const input = parse(updateProjectSchema, req.body);
  res.json(await service.updateProject(authOf(req).userId, param(req, 'id'), input));
}

export async function remove(req: Request, res: Response) {
  await service.deleteProject(authOf(req).userId, param(req, 'id'));
  res.status(204).end();
}

export async function updateStatuses(req: Request, res: Response) {
  const { statuses } = parse(statusesSchema, req.body);
  res.json(await replaceStatuses(authOf(req).userId, param(req, 'id'), statuses));
}

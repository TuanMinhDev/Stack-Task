import type { Request, Response } from 'express';
import { authOf, param, parse } from '../../lib/request';
import { createFilterSchema, filterListSchema, runFilterSchema } from './filter.schema';
import * as service from './filter.service';

export async function list(req: Request, res: Response) {
  const { workspaceId } = parse(filterListSchema, req.query);
  res.json(await service.listFilters(authOf(req).userId, workspaceId));
}

export async function run(req: Request, res: Response) {
  res.json(await service.runFilter(authOf(req).userId, parse(runFilterSchema, req.body)));
}

export async function create(req: Request, res: Response) {
  const input = parse(createFilterSchema, req.body);
  res.status(201).json(await service.createFilter(authOf(req).userId, input));
}

export async function remove(req: Request, res: Response) {
  await service.deleteFilter(authOf(req).userId, param(req, 'id'));
  res.status(204).end();
}

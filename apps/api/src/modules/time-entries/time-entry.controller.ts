import type { Request, Response } from 'express';
import { authOf, param, parse } from '../../lib/request';
import { createTimeEntrySchema, timeEntryListSchema } from './time-entry.schema';
import * as service from './time-entry.service';

export async function list(req: Request, res: Response) {
  const { taskId } = parse(timeEntryListSchema, req.query);
  res.json(await service.listTimeEntries(authOf(req).userId, taskId));
}

export async function create(req: Request, res: Response) {
  const input = parse(createTimeEntrySchema, req.body);
  res.status(201).json(await service.createTimeEntry(authOf(req).userId, input));
}

export async function remove(req: Request, res: Response) {
  await service.deleteTimeEntry(authOf(req).userId, param(req, 'id'));
  res.status(204).end();
}

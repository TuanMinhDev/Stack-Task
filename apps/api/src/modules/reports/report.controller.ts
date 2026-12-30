import type { Request, Response } from 'express';
import { authOf, param, parse } from '../../lib/request';
import { reportSchema } from './report.schema';
import * as service from './report.service';

export async function personal(req: Request, res: Response) {
  const { days } = parse(reportSchema, req.query);
  res.json(await service.getPersonalReport(authOf(req).userId, days));
}

export async function workspace(req: Request, res: Response) {
  const { days } = parse(reportSchema, req.query);
  res.json(await service.getWorkspaceReport(authOf(req).userId, param(req, 'workspaceId'), days));
}

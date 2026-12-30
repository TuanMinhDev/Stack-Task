import type { Request, Response } from 'express';
import { authOf, parse } from '../../lib/request';
import * as days from './day.service';
import { dateSchema, planDaySchema, replaceStackSchema, reviewDaySchema } from './stack.schema';
import * as service from './stack.service';

export async function get(req: Request, res: Response) {
  res.json(await service.getStack(authOf(req).userId));
}

export async function replace(req: Request, res: Response) {
  const { ids } = parse(replaceStackSchema, req.body);
  res.json(await service.replaceStack(authOf(req).userId, ids));
}

export async function suggest(req: Request, res: Response) {
  res.json(await service.suggestTasks(authOf(req).userId));
}

export async function getDay(req: Request, res: Response) {
  res.json(await days.getDay(authOf(req).userId, parse(dateSchema, req.params).date));
}

export async function planDay(req: Request, res: Response) {
  const { date } = parse(dateSchema, req.params);
  const { taskIds } = parse(planDaySchema, req.body);
  res.json(await days.planDay(authOf(req).userId, date, taskIds));
}

export async function reviewDay(req: Request, res: Response) {
  const { date } = parse(dateSchema, req.params);
  const { reflection } = parse(reviewDaySchema, req.body);
  res.json(await days.reviewDay(authOf(req).userId, date, reflection));
}

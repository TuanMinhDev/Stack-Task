import type { Request, Response } from 'express';
import { authOf, parse } from '../../lib/request';
import { searchSchema } from './search.schema';
import { search } from './search.service';

export async function run(req: Request, res: Response) {
  res.json(await search(authOf(req).userId, parse(searchSchema, req.query).q));
}

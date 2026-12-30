import { Router } from 'express';
import * as controller from './stack.controller';

export const stackRouter = Router();
stackRouter.get('/', controller.get);
stackRouter.put('/', controller.replace);
stackRouter.get('/suggestions', controller.suggest);

export const dayRouter = Router();
dayRouter.get('/:date', controller.getDay);
dayRouter.put('/:date/plan', controller.planDay);
dayRouter.put('/:date/review', controller.reviewDay);

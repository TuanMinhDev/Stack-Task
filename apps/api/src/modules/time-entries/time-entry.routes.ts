import { Router } from 'express';
import * as controller from './time-entry.controller';

export const timeEntryRouter = Router();

timeEntryRouter.get('/', controller.list);
timeEntryRouter.post('/', controller.create);
timeEntryRouter.delete('/:id', controller.remove);

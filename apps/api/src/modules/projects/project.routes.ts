import { Router } from 'express';
import * as controller from './project.controller';

export const projectRouter = Router();

projectRouter.get('/', controller.list);
projectRouter.post('/', controller.create);
projectRouter.get('/:id', controller.get);
projectRouter.patch('/:id', controller.update);
projectRouter.delete('/:id', controller.remove);
projectRouter.put('/:id/statuses', controller.updateStatuses);

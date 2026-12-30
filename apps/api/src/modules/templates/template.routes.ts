import { Router } from 'express';
import * as controller from './template.controller';

export const templateRouter = Router();

templateRouter.get('/', controller.list);
templateRouter.post('/', controller.create);
templateRouter.post('/:id/projects', controller.applyProject);
templateRouter.post('/:id/tasks', controller.applyTask);
templateRouter.delete('/:id', controller.remove);

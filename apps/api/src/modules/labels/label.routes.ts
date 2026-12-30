import { Router } from 'express';
import * as controller from './label.controller';

export const labelRouter = Router();

labelRouter.get('/', controller.list);
labelRouter.post('/', controller.create);
labelRouter.patch('/:id', controller.update);
labelRouter.delete('/:id', controller.remove);

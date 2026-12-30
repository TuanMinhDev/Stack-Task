import { Router } from 'express';
import * as controller from './filter.controller';

export const filterRouter = Router();

filterRouter.get('/', controller.list);
filterRouter.post('/', controller.create);
filterRouter.post('/run', controller.run);
filterRouter.delete('/:id', controller.remove);

import { Router } from 'express';
import * as controller from './comment.controller';

export const commentRouter = Router({ mergeParams: true });

commentRouter.get('/', controller.list);
commentRouter.post('/', controller.create);
commentRouter.patch('/:id', controller.update);
commentRouter.delete('/:id', controller.remove);

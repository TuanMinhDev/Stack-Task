import { Router } from 'express';
import * as controller from './notification.controller';

export const notificationRouter = Router();

notificationRouter.get('/', controller.list);
notificationRouter.post('/read', controller.markAllRead);
notificationRouter.post('/:id/read', controller.markRead);

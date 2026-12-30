import { Router } from 'express';
import * as controller from './task.controller';

export const taskRouter = Router();

taskRouter.get('/', controller.list);
taskRouter.post('/', controller.create);
taskRouter.post('/bulk', controller.runBulk);
taskRouter.post('/undo/:undoId', controller.undo);
taskRouter.get('/:id', controller.get);
taskRouter.patch('/:id', controller.update);
taskRouter.delete('/:id', controller.purge);
taskRouter.post('/:id/move', controller.move);
taskRouter.post('/:id/restore', controller.restore);
taskRouter.get('/:id/activities', controller.listActivity);
taskRouter.post('/:id/subtasks', controller.addSubtask);
taskRouter.put('/:id/subtasks/order', controller.reorderSubtasks);
taskRouter.patch('/:id/subtasks/:subtaskId', controller.updateSubtask);
taskRouter.delete('/:id/subtasks/:subtaskId', controller.removeSubtask);
taskRouter.post('/:id/dependencies', controller.addDependency);
taskRouter.delete('/:id/dependencies/:blockedById', controller.removeDependency);
taskRouter.post('/:id/review', controller.submitReview);
taskRouter.post('/:id/review/approve', controller.approve);
taskRouter.post('/:id/review/reject', controller.reject);

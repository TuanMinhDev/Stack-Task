import { Router } from 'express';
import * as controller from './workspace.controller';

export const workspaceRouter = Router();

workspaceRouter.get('/', controller.list);
workspaceRouter.post('/', controller.create);
workspaceRouter.post('/join', controller.join);
workspaceRouter.patch('/:id', controller.update);
workspaceRouter.delete('/:id', controller.remove);
workspaceRouter.post('/:id/invite-code', controller.resetInviteCode);
workspaceRouter.get('/:id/members', controller.listMembers);
workspaceRouter.patch('/:id/members/:userId', controller.changeRole);
workspaceRouter.delete('/:id/members/:userId', controller.removeMember);
workspaceRouter.post('/:id/transfer', controller.transfer);

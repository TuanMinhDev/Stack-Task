import { Router } from 'express';
import * as controller from './report.controller';

export const reportRouter = Router();

reportRouter.get('/me', controller.personal);
reportRouter.get('/workspaces/:workspaceId', controller.workspace);

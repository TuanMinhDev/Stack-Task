import cors from 'cors';
import express, { Router } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { prisma } from './lib/prisma';
import { createWebRouter } from './lib/web-app';
import { authenticate } from './middlewares/authenticate';
import { errorHandler, notFoundHandler } from './middlewares/error-handler';
import { attachmentRouter } from './modules/attachments/attachment.routes';
import { authRouter } from './modules/auth/auth.routes';
import { commentRouter } from './modules/comments/comment.routes';
import { filterRouter } from './modules/filters/filter.routes';
import { labelRouter } from './modules/labels/label.routes';
import { notificationRouter } from './modules/notifications/notification.routes';
import { projectRouter } from './modules/projects/project.routes';
import { reportRouter } from './modules/reports/report.routes';
import { searchRouter } from './modules/search/search.routes';
import { dayRouter, stackRouter } from './modules/stack/stack.routes';
import { taskRouter } from './modules/tasks/task.routes';
import { templateRouter } from './modules/templates/template.routes';
import { timeEntryRouter } from './modules/time-entries/time-entry.routes';
import { userRouter } from './modules/users/user.routes';
import { workspaceRouter } from './modules/workspaces/workspace.routes';

function createPrivateRouter(): Router {
  const router = Router();
  router.use(authenticate);
  router.use('/users', userRouter);
  router.use('/workspaces', workspaceRouter);
  router.use('/projects', projectRouter);
  router.use('/tasks/:taskId/comments', commentRouter);
  router.use('/tasks/:taskId/attachments', attachmentRouter);
  router.use('/tasks', taskRouter);
  router.use('/labels', labelRouter);
  router.use('/time-entries', timeEntryRouter);
  router.use('/stack', stackRouter);
  router.use('/days', dayRouter);
  router.use('/notifications', notificationRouter);
  router.use('/reports', reportRouter);
  router.use('/search', searchRouter);
  router.use('/filters', filterRouter);
  router.use('/templates', templateRouter);
  return router;
}

const CONTENT_POLICY = {
  connectSrc: ["'self'", 'ws:', 'wss:'],
  imgSrc: ["'self'", 'data:', 'blob:'],
  workerSrc: ["'self'", 'blob:'],
  upgradeInsecureRequests: null,
};

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: { directives: CONTENT_POLICY } }));
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  app.get('/api/health', async (_req, res) => {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRouter);
  app.use('/api', createPrivateRouter());
  app.use(createWebRouter(env.WEB_DIR));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

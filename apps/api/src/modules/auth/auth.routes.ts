import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { loginLimiter } from '../../middlewares/rate-limit';
import * as controller from './auth.controller';

export const authRouter = Router();

authRouter.post('/register', loginLimiter, controller.register);
authRouter.post('/login', loginLimiter, controller.login);
authRouter.post('/refresh', controller.refresh);
authRouter.post('/logout', authenticate, controller.logout);
authRouter.get('/sessions', authenticate, controller.listSessions);
authRouter.delete('/sessions', authenticate, controller.revokeOthers);
authRouter.delete('/sessions/:id', authenticate, controller.revokeSession);

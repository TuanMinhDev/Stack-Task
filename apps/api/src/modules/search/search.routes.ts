import { Router } from 'express';
import * as controller from './search.controller';

export const searchRouter = Router();

searchRouter.get('/', controller.run);

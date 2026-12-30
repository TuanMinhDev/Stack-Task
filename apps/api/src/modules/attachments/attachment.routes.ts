import { Router } from 'express';
import { uploadFile } from '../../lib/storage';
import * as controller from './attachment.controller';

export const attachmentRouter = Router({ mergeParams: true });

attachmentRouter.get('/', controller.list);
attachmentRouter.post('/', uploadFile, controller.create);
attachmentRouter.get('/:id/file', controller.download);
attachmentRouter.delete('/:id', controller.remove);

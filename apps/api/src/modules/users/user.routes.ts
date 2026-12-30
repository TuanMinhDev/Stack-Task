import { Router } from 'express';
import { uploadImage } from '../../lib/storage';
import * as controller from './user.controller';

export const userRouter = Router();

userRouter.get('/me', controller.getProfile);
userRouter.patch('/me', controller.updateProfile);
userRouter.delete('/me', controller.deleteAccount);
userRouter.put('/me/password', controller.changePassword);
userRouter.put('/me/avatar', uploadImage, controller.uploadAvatar);
userRouter.delete('/me/avatar', controller.removeAvatar);
userRouter.get('/:id/avatar', controller.getAvatar);

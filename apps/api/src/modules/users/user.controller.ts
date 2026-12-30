import type { Request, Response } from 'express';
import { badRequest } from '../../lib/http-error';
import { authOf, param, parse } from '../../lib/request';
import { changePasswordSchema, deleteAccountSchema, updateProfileSchema } from './user.schema';
import * as service from './user.service';

export async function getProfile(req: Request, res: Response) {
  res.json(await service.getProfile(authOf(req).userId));
}

export async function updateProfile(req: Request, res: Response) {
  const input = parse(updateProfileSchema, req.body);
  res.json(await service.updateProfile(authOf(req).userId, input));
}

export async function changePassword(req: Request, res: Response) {
  await service.changePassword(authOf(req), parse(changePasswordSchema, req.body));
  res.status(204).end();
}

export async function uploadAvatar(req: Request, res: Response) {
  if (!req.file) throw badRequest('NO_FILE', 'Hãy chọn ảnh');
  res.json(await service.setAvatar(authOf(req).userId, req.file.filename));
}

export async function removeAvatar(req: Request, res: Response) {
  res.json(await service.setAvatar(authOf(req).userId, null));
}

export async function getAvatar(req: Request, res: Response) {
  const path = await service.getAvatarPath(authOf(req).userId, param(req, 'id'));
  res.set({ 'Cache-Control': 'private, max-age=604800', 'Content-Type': 'image/jpeg' });
  res.sendFile(path);
}

export async function deleteAccount(req: Request, res: Response) {
  const { password } = parse(deleteAccountSchema, req.body);
  await service.deleteAccount(authOf(req).userId, password);
  res.status(204).end();
}

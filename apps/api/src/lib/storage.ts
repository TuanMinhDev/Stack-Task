import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env';
import { badRequest } from './http-error';

export const MAX_FILE_BYTES = 15 * 1024 * 1024;
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);

mkdirSync(env.UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: env.UPLOAD_DIR,
  filename: (_req, _file, done) => done(null, randomUUID()),
});

export const uploadFile = multer({
  storage,
  limits: { fileSize: MAX_FILE_BYTES, files: 1 },
}).single('file');

export const uploadImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, done) => {
    if (IMAGE_TYPES.has(file.mimetype)) done(null, true);
    else done(badRequest('NOT_AN_IMAGE', 'Chỉ nhận ảnh JPG, PNG, WebP hoặc HEIC'));
  },
}).single('file');

export function filePath(key: string): string {
  return path.join(env.UPLOAD_DIR, path.basename(key));
}

export async function removeFiles(keys: string[]): Promise<void> {
  await Promise.all(keys.map((key) => rm(filePath(key), { force: true })));
}

export function decodeFileName(name: string): string {
  const decoded = Buffer.from(name, 'latin1').toString('utf8');
  return (decoded.includes('\uFFFD') ? name : decoded).slice(0, 255);
}

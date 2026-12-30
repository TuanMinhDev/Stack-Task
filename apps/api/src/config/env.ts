import path from 'node:path';
import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  API_PORT: z.coerce.number().int().default(4000),
  UPLOAD_DIR: z.string().default('uploads'),
  WEB_DIR: z.string().default('../mobile/dist'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

const parsed = schema.parse(process.env);

export const env = {
  ...parsed,
  UPLOAD_DIR: path.resolve(parsed.UPLOAD_DIR),
  WEB_DIR: path.resolve(parsed.WEB_DIR),
};

import path from 'node:path';
import { defineConfig } from 'vitest/config';

try {
  process.loadEnvFile(path.join(import.meta.dirname, '../../.env'));
} catch {
  process.env.DATABASE_URL ??= '';
}

const url = new URL(process.env.DATABASE_URL ?? '');
url.pathname = '/stack_task_test';

export default defineConfig({
  test: {
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: url.toString(),
      UPLOAD_DIR: path.join(import.meta.dirname, 'uploads/test'),
    },
    globalSetup: './tests/helpers/global-setup.ts',
    testTimeout: 20_000,
    hookTimeout: 20_000,
    maxWorkers: 3,
  },
});

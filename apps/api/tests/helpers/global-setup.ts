import { execFileSync } from 'node:child_process';
import path from 'node:path';

export default function setup() {
  const url = new URL(process.env.DATABASE_URL!);
  url.pathname = '/stack_task_test';
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    cwd: path.join(import.meta.dirname, '../..'),
    env: { ...process.env, DATABASE_URL: url.toString() },
    stdio: 'pipe',
  });
}

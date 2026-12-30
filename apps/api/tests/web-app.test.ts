import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import express from 'express';
import supertest from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { notFoundHandler } from '../src/middlewares/error-handler';
import { createWebRouter } from '../src/lib/web-app';

const app = express();

beforeAll(() => {
  const directory = mkdtempSync(path.join(tmpdir(), 'stack-task-web-'));
  mkdirSync(path.join(directory, '_expo/static'), { recursive: true });
  writeFileSync(path.join(directory, 'index.html'), '<title>StackTask</title>');
  writeFileSync(path.join(directory, 'manifest.webmanifest'), '{"scope":"/"}');
  writeFileSync(path.join(directory, '_expo/static/app-1.js'), 'app');
  app.use(createWebRouter(directory), notFoundHandler);
});

describe('web app', () => {
  it.each(['/', '/task/123', '/workspace/join?code=ABCD1234'])(
    'serves the app at %s',
    async (url) => {
      const response = await supertest(app).get(url);
      expect(response.status).toBe(200);
      expect(response.text).toContain('StackTask');
      expect(response.headers['cache-control']).toBe('no-cache');
    },
  );

  it('caches hashed files only', async () => {
    const script = await supertest(app).get('/_expo/static/app-1.js');
    expect(script.headers['cache-control']).toContain('immutable');
    const manifest = await supertest(app).get('/manifest.webmanifest');
    expect(manifest.headers['content-type']).toContain('application/manifest+json');
    expect(manifest.headers['cache-control']).toBe('no-cache');
  });

  it('keeps JSON errors for unknown API paths and files', async () => {
    for (const url of ['/api/nope', '/missing.js']) {
      const response = await supertest(app).get(url);
      expect(response.status).toBe(404);
      expect(response.body.code).toBe('NOT_FOUND');
    }
  });
});

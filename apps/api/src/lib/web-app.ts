import { existsSync } from 'node:fs';
import path from 'node:path';
import express, { Router } from 'express';

const HASHED_FILES = /[/\\](_expo[/\\]static|assets)[/\\]/;

export function createWebRouter(directory: string): Router {
  const router = Router();
  const indexFile = path.join(directory, 'index.html');
  if (!existsSync(indexFile)) return router;
  router.use(
    express.static(directory, {
      index: false,
      setHeaders: (res, file) => {
        const isHashed = HASHED_FILES.test(path.relative(directory, file).replace(/^/, path.sep));
        res.set('Cache-Control', isHashed ? 'public, max-age=31536000, immutable' : 'no-cache');
        if (file.endsWith('.webmanifest')) res.type('application/manifest+json');
      },
    }),
  );
  router.get(/^\/(?!api(?:\/|$)|socket\.io)/, (req, res, next) => {
    if (path.extname(req.path)) return next();
    res.set('Cache-Control', 'no-cache').sendFile(indexFile);
  });
  return router;
}

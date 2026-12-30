import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const dist = path.join(import.meta.dirname, '../dist');
const isNeeded = (file) =>
  /\.(js|css)$/.test(file) ||
  /(BeVietnamPro_(400|500|600|700)[A-Za-z]+|Ionicons)\..*ttf$/.test(file);
const files = readdirSync(dist, { recursive: true })
  .map((file) => `/${file.split(path.sep).join('/')}`)
  .filter((file) => file !== '/sw.js' && !/Italic/.test(file) && isNeeded(file))
  .sort();
const worker = path.join(dist, 'sw.js');
const index = readFileSync(path.join(dist, 'index.html'));
const version = createHash('sha256').update(index).update(files.join()).digest('hex').slice(0, 12);
const source = readFileSync(worker, 'utf8')
  .replace("'__VERSION__'", `'${version}'`)
  .replace('/* __FILES__ */', files.map((file) => `'${file}'`).join(', '));
writeFileSync(worker, source);
console.log(`Service worker ${version}: ${files.length} tệp dùng khi mất mạng`);

import { createServer } from 'node:http';
import { createApp } from './app';
import { env } from './config/env';
import { startJobs } from './jobs/scheduler';
import { prisma } from './lib/prisma';
import { createSocketServer } from './realtime/socket';

const server = createServer(createApp());
const io = createSocketServer(server);
const stopJobs = startJobs();

server.listen(env.API_PORT, () => {
  console.log(`API đang chạy ở http://localhost:${env.API_PORT}`);
});

async function shutDown(): Promise<void> {
  stopJobs();
  await io.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', shutDown);
process.on('SIGTERM', shutDown);

import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { env } from '../config/env';
import { PrismaClient } from '../generated/prisma/client';

const url = new URL(env.DATABASE_URL);

const adapter = new PrismaMariaDb({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: url.pathname.slice(1),
  connectionLimit: 10,
  allowPublicKeyRetrieval: true,
});

export const prisma = new PrismaClient({ adapter });

export type Transaction = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];
export type Database = typeof prisma | Transaction;

import { PrismaClient } from '@prisma/client';
import { env, isProduction } from './env.js';
import { createPgAdapter } from './pgAdapter.js';

const adapter = createPgAdapter(env.DATABASE_URL);

export const prisma = new PrismaClient({
  adapter,
  log: isProduction ? ['error'] : ['warn', 'error'],
});

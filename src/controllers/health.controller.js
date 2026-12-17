import { prisma } from '../config/prisma.js';

/** Проверка работоспособности API и подключения к базе данных. */
export async function getHealth(req, res) {
  let database = 'ok';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    database = 'unavailable';
  }

  const ok = database === 'ok';
  res.status(ok ? 200 : 503).json({
    status: ok ? 'ok' : 'degraded',
    database,
    time: new Date().toISOString(),
  });
}

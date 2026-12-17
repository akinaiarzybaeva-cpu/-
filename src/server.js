import http from 'node:http';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { createApp } from './app.js';
import { initSockets } from './sockets/index.js';

const app = createApp();
const server = http.createServer(app);
const io = initSockets(server);
app.set('io', io);

try {
  await prisma.$connect();
  console.log('База данных подключена.');
} catch (err) {
  // Сервер всё равно стартует: /api/health честно покажет, что база недоступна
  console.error('Не удалось подключиться к базе данных:', err.message);
}

server.listen(env.PORT, () => {
  console.log(`BuildPro API: http://localhost:${env.PORT}/api (режим: ${env.NODE_ENV})`);
});

const shutdown = async () => {
  io.close();
  server.close();
  await prisma.$disconnect();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

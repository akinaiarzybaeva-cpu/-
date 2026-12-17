import { Server } from 'socket.io';
import { env } from '../config/env.js';

/**
 * Инициализация Socket.io.
 * Этап 1: только подключение сервера. Авторизация сокетов по JWT, комнаты
 * диалогов и события чата/уведомлений добавляются на этапе 6.
 */
export function initSockets(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: env.CLIENT_URL, credentials: true },
  });

  return io;
}

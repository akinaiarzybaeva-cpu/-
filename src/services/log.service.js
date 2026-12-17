import { prisma } from '../config/prisma.js';

/** Запись в журнал действий администраторов и менеджеров. db — prisma или транзакция. */
export const logAction = (actorId, action, entityType, entityId, details, db = prisma) =>
  db.adminLog.create({ data: { actorId, action, entityType, entityId, details: details ?? undefined } });

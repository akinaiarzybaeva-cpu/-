import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { hashPassword } from '../utils/password.js';
import { toPublicUser, userAuthSelect } from '../services/user.service.js';

/** Создание аккаунта менеджера — только администратором (самостоятельная регистрация менеджеров запрещена). */
export async function createManager(req, res) {
  const { firstName, lastName, phone, email, password, position } = req.valid.body;

  const exists = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (exists) throw AppError.conflict('Пользователь с такой электронной почтой уже зарегистрирован');

  const manager = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        firstName,
        lastName,
        phone,
        email,
        role: 'MANAGER',
        passwordHash: await hashPassword(password),
        managerProfile: { create: { position, createdById: req.user.id } },
      },
      select: userAuthSelect,
    });
    await tx.adminLog.create({
      data: {
        actorId: req.user.id,
        action: 'MANAGER_CREATED',
        entityType: 'User',
        entityId: user.id,
        details: { email, firstName, lastName },
      },
    });
    return user;
  });

  res.status(201).json({ user: toPublicUser(manager) });
}

export async function listManagers(req, res) {
  const managers = await prisma.user.findMany({
    where: { role: 'MANAGER' },
    orderBy: { createdAt: 'desc' },
    select: userAuthSelect,
  });
  res.json(managers.map(toPublicUser));
}

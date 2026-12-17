import { prisma } from '../config/prisma.js';
import { findUserForAuth, toPublicUser } from '../services/user.service.js';

/** Изменение своих данных: имя, фамилия, телефон; у заказчика — ещё город и адрес. Почта и роль не меняются. */
export async function updateMyProfile(req, res) {
  const { firstName, lastName, phone, city, address } = req.valid.body;
  const user = req.user;

  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { firstName, lastName, phone } });
    if (user.role === 'CUSTOMER') {
      await tx.customerProfile.upsert({
        where: { userId: user.id },
        update: { city, address },
        create: { userId: user.id, city, address },
      });
    }
  });

  res.json({ user: toPublicUser(await findUserForAuth({ id: user.id })), message: 'Профиль сохранён' });
}

import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { toNumber } from '../utils/format.js';

const customerId = async (userId) =>
  (await prisma.customerProfile.upsert({ where: { userId }, update: {}, create: { userId }, select: { id: true } })).id;

/** Избранные мастера заказчика. Контакты мастеров не отдаются — связь только через менеджера. */
export async function listFavorites(req, res) {
  const favorites = await prisma.favoriteMaster.findMany({
    where: { customer: { userId: req.user.id } },
    orderBy: { createdAt: 'desc' },
    select: {
      createdAt: true,
      master: {
        select: {
          id: true,
          avatarUrl: true,
          city: true,
          experienceYears: true,
          rating: true,
          reviewsCount: true,
          completedCount: true,
          isAvailable: true,
          verificationStatus: true,
          user: { select: { firstName: true, lastName: true, isBlocked: true } },
          specializations: { select: { name: true, slug: true } },
        },
      },
    },
  });

  res.json(
    favorites.map(({ master: { user, rating, verificationStatus, ...m }, createdAt }) => ({
      ...m,
      firstName: user.firstName,
      lastName: user.lastName,
      rating: toNumber(rating),
      addedAt: createdAt,
      // Мастер мог потерять подтверждение или быть заблокирован после добавления в избранное
      available: verificationStatus === 'APPROVED' && !user.isBlocked,
    })),
  );
}

/** Только id избранных — чтобы отмечать «сердечки» в каталоге. */
export async function listFavoriteIds(req, res) {
  const rows = await prisma.favoriteMaster.findMany({ where: { customer: { userId: req.user.id } }, select: { masterId: true } });
  res.json(rows.map((r) => r.masterId));
}

export async function addFavorite(req, res) {
  const { id } = req.valid.params;
  const master = await prisma.masterProfile.findFirst({
    where: { id, verificationStatus: 'APPROVED', user: { isBlocked: false } },
    select: { id: true },
  });
  if (!master) throw AppError.notFound('Мастер не найден');

  const cid = await customerId(req.user.id);
  await prisma.favoriteMaster.upsert({
    where: { customerId_masterId: { customerId: cid, masterId: id } },
    update: {},
    create: { customerId: cid, masterId: id },
  });
  res.status(201).json({ message: 'Мастер добавлен в избранное' });
}

export async function removeFavorite(req, res) {
  await prisma.favoriteMaster.deleteMany({ where: { masterId: req.valid.params.id, customer: { userId: req.user.id } } });
  res.json({ message: 'Мастер удалён из избранного' });
}

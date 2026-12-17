import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { shortName, toNumber } from '../utils/format.js';
import { masterProfileSelect, serializeMaster } from '../services/master.service.js';

/**
 * Публичный каталог проверенных мастеров.
 * Контакты мастера (телефон, почта) НЕ отдаются: все договорённости идут через менеджера.
 */
export async function listPublicMasters(req, res) {
  const { category, city, q, page, limit } = req.valid.query;

  const where = {
    verificationStatus: 'APPROVED',
    user: { isBlocked: false },
    ...(category && { specializations: { some: { slug: category } } }),
    ...(city && { city: { equals: city, mode: 'insensitive' } }),
    ...(q && {
      OR: [
        { user: { firstName: { contains: q, mode: 'insensitive' } } },
        { user: { lastName: { contains: q, mode: 'insensitive' } } },
        { skills: { contains: q, mode: 'insensitive' } },
      ],
    }),
  };

  const [total, masters] = await prisma.$transaction([
    prisma.masterProfile.count({ where }),
    prisma.masterProfile.findMany({
      where,
      orderBy: [{ rating: 'desc' }, { completedCount: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        avatarUrl: true,
        city: true,
        experienceYears: true,
        about: true,
        priceFrom: true,
        priceUnit: true,
        isAvailable: true,
        rating: true,
        reviewsCount: true,
        completedCount: true,
        user: { select: { firstName: true, lastName: true } },
        specializations: { select: { name: true, slug: true } },
      },
    }),
  ]);

  res.json({
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
    items: masters.map(({ user, rating, priceFrom, ...m }) => ({
      ...m,
      firstName: user.firstName,
      lastName: user.lastName,
      rating: toNumber(rating),
      priceFrom: toNumber(priceFrom),
    })),
  });
}

/** Список городов, где есть проверенные мастера (для фильтра). */
export async function listMasterCities(req, res) {
  const rows = await prisma.masterProfile.findMany({
    where: { verificationStatus: 'APPROVED', user: { isBlocked: false }, city: { not: null } },
    distinct: ['city'],
    select: { city: true },
    orderBy: { city: 'asc' },
  });
  res.json(rows.map((r) => r.city));
}

/** Публичная страница мастера: анкета, портфолио, опубликованные отзывы. Без контактов. */
export async function getPublicMaster(req, res) {
  const m = await prisma.masterProfile.findFirst({
    where: { id: req.valid.params.id, verificationStatus: 'APPROVED', user: { isBlocked: false } },
    select: masterProfileSelect,
  });
  if (!m) throw AppError.notFound('Мастер не найден или ещё не прошёл проверку');

  const reviews = await prisma.review.findMany({
    where: { masterId: m.id, status: 'PUBLISHED' },
    orderBy: { createdAt: 'desc' },
    take: 20,
    select: {
      id: true,
      rating: true,
      text: true,
      createdAt: true,
      customer: { select: { user: { select: { firstName: true, lastName: true } } } },
    },
  });

  res.json({
    ...serializeMaster(m),
    reviews: reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      text: r.text,
      createdAt: r.createdAt,
      author: shortName(r.customer.user.firstName, r.customer.user.lastName),
    })),
  });
}

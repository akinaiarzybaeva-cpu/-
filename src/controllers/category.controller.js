import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { toNumber } from '../utils/format.js';

const publicFields = { id: true, name: true, slug: true, description: true, imageUrl: true, icon: true };

/** Публичный список активных категорий услуг. */
export async function listCategories(req, res) {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
    select: publicFields,
  });
  res.json(categories);
}

/** Категория с её услугами и числом проверенных мастеров. */
export async function getCategory(req, res) {
  const category = await prisma.category.findFirst({
    where: { slug: req.valid.params.slug, isActive: true },
    select: {
      ...publicFields,
      services: {
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, name: true, description: true, priceFrom: true, priceUnit: true },
      },
      _count: {
        select: { masters: { where: { verificationStatus: 'APPROVED', user: { isBlocked: false } } } },
      },
    },
  });
  if (!category) throw AppError.notFound('Категория не найдена');

  const { _count, services, ...rest } = category;
  res.json({
    ...rest,
    services: services.map((s) => ({ ...s, priceFrom: toNumber(s.priceFrom) })),
    mastersCount: _count.masters,
  });
}

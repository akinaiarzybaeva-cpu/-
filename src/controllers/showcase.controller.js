import { prisma } from '../config/prisma.js';
import { shortName } from '../utils/format.js';

/** Последние опубликованные отзывы — только по реальным завершённым заказам. */
export async function latestReviews(req, res) {
  const reviews = await prisma.review.findMany({
    where: { status: 'PUBLISHED' },
    orderBy: { createdAt: 'desc' },
    take: 6,
    select: {
      id: true,
      rating: true,
      text: true,
      createdAt: true,
      customer: { select: { user: { select: { firstName: true, lastName: true } } } },
      master: { select: { user: { select: { firstName: true, lastName: true } } } },
      order: { select: { category: { select: { name: true } } } },
    },
  });

  res.json(
    reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      text: r.text,
      createdAt: r.createdAt,
      author: shortName(r.customer.user.firstName, r.customer.user.lastName),
      master: `${r.master.user.firstName} ${r.master.user.lastName}`,
      category: r.order.category.name,
    })),
  );
}

/** Последние работы из портфолио проверенных мастеров (только с фотографиями). */
export async function latestProjects(req, res) {
  const items = await prisma.portfolioItem.findMany({
    where: {
      photos: { some: {} },
      master: { verificationStatus: 'APPROVED', user: { isBlocked: false } },
    },
    orderBy: { createdAt: 'desc' },
    take: 6,
    select: {
      id: true,
      title: true,
      description: true,
      category: { select: { name: true } },
      photos: { take: 1, orderBy: { createdAt: 'asc' }, select: { url: true } },
      master: { select: { user: { select: { firstName: true, lastName: true } } } },
    },
  });

  res.json(
    items.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      category: p.category?.name ?? null,
      imageUrl: p.photos[0]?.url ?? null,
      master: `${p.master.user.firstName} ${p.master.user.lastName}`,
    })),
  );
}

/** Публичные настройки сайта: контакты и соцсети (задаются администратором). */
export async function publicSettings(req, res) {
  const rows = await prisma.siteSetting.findMany({ where: { key: { in: ['contacts', 'socials'] } } });
  const settings = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  res.json({ contacts: settings.contacts ?? null, socials: settings.socials ?? null });
}

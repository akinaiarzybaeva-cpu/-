import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { toNumber } from '../utils/format.js';
import { logAction } from '../services/log.service.js';
import { masterProfileSelect, serializeMaster } from '../services/master.service.js';

/** Сводка для обзора кабинета менеджера и администратора — только реальные числа из БД. */
export async function getStats(req, res) {
  const [byRole, byVerification, blocked, newRequests, activeCategories, commission] = await Promise.all([
    prisma.user.groupBy({ by: ['role'], _count: true }),
    prisma.masterProfile.groupBy({ by: ['verificationStatus'], _count: true }),
    prisma.user.count({ where: { isBlocked: true } }),
    prisma.contactRequest.count({ where: { status: 'NEW' } }),
    prisma.category.count({ where: { isActive: true } }),
    prisma.commission.findFirst({ orderBy: { validFrom: 'desc' }, select: { ratePercent: true } }),
  ]);
  const count = (rows, key, value) => rows.find((r) => r[key] === value)?._count ?? 0;

  res.json({
    users: {
      CUSTOMER: count(byRole, 'role', 'CUSTOMER'),
      MASTER: count(byRole, 'role', 'MASTER'),
      MANAGER: count(byRole, 'role', 'MANAGER'),
      ADMIN: count(byRole, 'role', 'ADMIN'),
      blocked,
    },
    masters: {
      PENDING: count(byVerification, 'verificationStatus', 'PENDING'),
      APPROVED: count(byVerification, 'verificationStatus', 'APPROVED'),
      REJECTED: count(byVerification, 'verificationStatus', 'REJECTED'),
    },
    newContactRequests: newRequests,
    activeCategories,
    commissionPercent: toNumber(commission?.ratePercent),
  });
}

// ─── Обращения с формы «Контакты» ───

export async function listContactRequests(req, res) {
  const { status, page, limit } = req.valid.query;
  const where = status ? { status } : {};
  const [total, items] = await prisma.$transaction([
    prisma.contactRequest.count({ where }),
    prisma.contactRequest.findMany({
      where,
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
      select: { id: true, name: true, phone: true, email: true, message: true, status: true, createdAt: true },
    }),
  ]);
  res.json({ total, page, pages: Math.max(1, Math.ceil(total / limit)), items });
}

export async function updateContactRequest(req, res) {
  const { id } = req.valid.params;
  const { status } = req.valid.body;
  const exists = await prisma.contactRequest.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw AppError.notFound('Обращение не найдено');

  const item = await prisma.contactRequest.update({ where: { id }, data: { status } });
  await logAction(req.user.id, status === 'PROCESSED' ? 'CONTACT_REQUEST_PROCESSED' : 'CONTACT_REQUEST_REOPENED', 'ContactRequest', id);
  res.json(item);
}

// ─── Мастера (с контактами — только для персонала) ───

/** Менеджер видит только подтверждённых мастеров; администратор — любых (для проверки анкет). */
export async function listMasters(req, res) {
  const { status, q, category, page, limit } = req.valid.query;
  const isAdmin = req.user.role === 'ADMIN';
  const where = {
    verificationStatus: isAdmin ? status : 'APPROVED',
    ...(!isAdmin && { user: { isBlocked: false } }),
    ...(category && { specializations: { some: { slug: category } } }),
    ...(q && {
      OR: [
        { user: { firstName: { contains: q, mode: 'insensitive' } } },
        { user: { lastName: { contains: q, mode: 'insensitive' } } },
        { user: { email: { contains: q, mode: 'insensitive' } } },
        { user: { phone: { contains: q } } },
        { city: { contains: q, mode: 'insensitive' } },
      ],
    }),
  };

  const [total, masters] = await prisma.$transaction([
    prisma.masterProfile.count({ where }),
    prisma.masterProfile.findMany({
      where,
      orderBy: isAdmin ? [{ updatedAt: 'desc' }] : [{ rating: 'desc' }, { completedCount: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        avatarUrl: true,
        city: true,
        experienceYears: true,
        isAvailable: true,
        verificationStatus: true,
        rating: true,
        reviewsCount: true,
        completedCount: true,
        updatedAt: true,
        user: { select: { firstName: true, lastName: true, email: true, phone: true, isBlocked: true } },
        specializations: { select: { name: true, slug: true } },
      },
    }),
  ]);

  res.json({
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
    items: masters.map(({ user, rating, ...m }) => ({ ...m, ...user, rating: toNumber(rating) })),
  });
}

export async function getMaster(req, res) {
  const isAdmin = req.user.role === 'ADMIN';
  const m = await prisma.masterProfile.findFirst({
    where: { id: req.valid.params.id, ...(!isAdmin && { verificationStatus: 'APPROVED' }) },
    select: masterProfileSelect,
  });
  if (!m) throw AppError.notFound('Мастер не найден');
  res.json(serializeMaster(m, { contacts: true }));
}

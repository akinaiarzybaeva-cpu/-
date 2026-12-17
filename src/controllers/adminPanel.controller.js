import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { toNumber } from '../utils/format.js';
import { slugify } from '../utils/slug.js';
import { logAction } from '../services/log.service.js';
import { masterProfileSelect, serializeMaster } from '../services/master.service.js';

// ─── Пользователи ───

export async function listUsers(req, res) {
  const { role, q, status, page, limit } = req.valid.query;
  const where = {
    ...(role && { role }),
    ...(status === 'blocked' && { isBlocked: true }),
    ...(status === 'active' && { isBlocked: false }),
    ...(q && {
      OR: [
        { firstName: { contains: q, mode: 'insensitive' } },
        { lastName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q } },
      ],
    }),
  };
  const [total, users] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        role: true,
        isBlocked: true,
        blockReason: true,
        lastLoginAt: true,
        createdAt: true,
        masterProfile: { select: { id: true, verificationStatus: true } },
        managerProfile: { select: { isActive: true } },
      },
    }),
  ]);
  res.json({ total, page, pages: Math.max(1, Math.ceil(total / limit)), items: users });
}

/** Блокировка/разблокировка. Администраторов (в т. ч. себя) заблокировать нельзя. */
export async function setUserBlocked(req, res) {
  const { id } = req.valid.params;
  const { blocked, reason } = req.valid.body;
  const target = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true, email: true } });
  if (!target) throw AppError.notFound('Пользователь не найден');
  if (target.role === 'ADMIN') throw AppError.forbidden('Администратора заблокировать нельзя');
  if (blocked && !reason) throw AppError.badRequest('Укажите причину блокировки', [{ field: 'reason', message: 'Укажите причину' }]);

  const user = await prisma.$transaction(async (tx) => {
    const u = await tx.user.update({
      where: { id },
      data: { isBlocked: blocked, blockReason: blocked ? reason : null },
      select: { id: true, isBlocked: true, blockReason: true },
    });
    await logAction(req.user.id, blocked ? 'USER_BLOCKED' : 'USER_UNBLOCKED', 'User', id, { email: target.email, reason }, tx);
    return u;
  });
  res.json(user);
}

export async function updateManager(req, res) {
  const { id } = req.valid.params;
  const { isActive, position } = req.valid.body;
  const manager = await prisma.managerProfile.findUnique({ where: { userId: id }, select: { id: true } });
  if (!manager) throw AppError.notFound('Менеджер не найден');

  const data = { ...(isActive !== undefined && { isActive }), ...(position !== undefined && { position }) };
  await prisma.$transaction(async (tx) => {
    await tx.managerProfile.update({ where: { userId: id }, data });
    await logAction(req.user.id, 'MANAGER_UPDATED', 'User', id, data, tx);
  });
  res.json({ message: 'Сохранено' });
}

// ─── Проверка мастеров ───

export async function setMasterVerification(req, res) {
  const { id } = req.valid.params;
  const { status, note } = req.valid.body;
  const m = await prisma.masterProfile.findUnique({ where: { id }, select: { id: true, userId: true } });
  if (!m) throw AppError.notFound('Мастер не найден');
  if (status === 'REJECTED' && !note) {
    throw AppError.badRequest('Укажите причину отклонения — мастер увидит её в кабинете', [{ field: 'note', message: 'Укажите причину' }]);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const r = await tx.masterProfile.update({
      where: { id },
      data: {
        verificationStatus: status,
        verificationNote: status === 'REJECTED' ? note : null,
        verifiedAt: status === 'APPROVED' ? new Date() : null,
      },
      select: masterProfileSelect,
    });
    await logAction(req.user.id, status === 'APPROVED' ? 'MASTER_APPROVED' : 'MASTER_REJECTED', 'MasterProfile', id, { note }, tx);
    return r;
  });
  res.json(serializeMaster(updated, { contacts: true }));
}

// ─── Категории и услуги ───

const categoryAdminSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  icon: true,
  isActive: true,
  sortOrder: true,
  services: {
    orderBy: { name: 'asc' },
    select: { id: true, name: true, slug: true, description: true, priceFrom: true, priceUnit: true, isActive: true },
  },
  _count: { select: { masters: true, orders: true } },
};

const serializeCategory = ({ _count, services, ...c }) => ({
  ...c,
  mastersCount: _count.masters,
  ordersCount: _count.orders,
  services: services.map((s) => ({ ...s, priceFrom: toNumber(s.priceFrom) })),
});

export async function listCategoriesAdmin(req, res) {
  const rows = await prisma.category.findMany({ orderBy: { sortOrder: 'asc' }, select: categoryAdminSelect });
  res.json(rows.map(serializeCategory));
}

async function uniqueSlug(model, base) {
  const root = base || 'item';
  for (let i = 1; ; i += 1) {
    const slug = i === 1 ? root : `${root}-${i}`;
    if (!(await prisma[model].findUnique({ where: { slug }, select: { id: true } }))) return slug;
  }
}

export async function createCategory(req, res) {
  const body = req.valid.body;
  if (await prisma.category.findUnique({ where: { name: body.name } })) {
    throw AppError.conflict('Категория с таким названием уже есть');
  }
  const max = await prisma.category.aggregate({ _max: { sortOrder: true } });
  const category = await prisma.category.create({
    data: { ...body, slug: await uniqueSlug('category', slugify(body.name)), sortOrder: (max._max.sortOrder ?? 0) + 1 },
    select: categoryAdminSelect,
  });
  await logAction(req.user.id, 'CATEGORY_CREATED', 'Category', category.id, { name: body.name });
  res.status(201).json(serializeCategory(category));
}

export async function updateCategory(req, res) {
  const { id } = req.valid.params;
  if (!(await prisma.category.findUnique({ where: { id }, select: { id: true } }))) throw AppError.notFound('Категория не найдена');
  const data = req.valid.body;
  if (data.name && (await prisma.category.findFirst({ where: { name: data.name, NOT: { id } } }))) {
    throw AppError.conflict('Категория с таким названием уже есть');
  }
  const category = await prisma.category.update({ where: { id }, data, select: categoryAdminSelect });
  await logAction(req.user.id, 'CATEGORY_UPDATED', 'Category', id, data);
  res.json(serializeCategory(category));
}

export async function createService(req, res) {
  const { id } = req.valid.params;
  const category = await prisma.category.findUnique({ where: { id }, select: { slug: true } });
  if (!category) throw AppError.notFound('Категория не найдена');
  const body = req.valid.body;
  const service = await prisma.service.create({
    data: { ...body, categoryId: id, slug: await uniqueSlug('service', `${category.slug}--${slugify(body.name)}`) },
  });
  await logAction(req.user.id, 'SERVICE_CREATED', 'Service', service.id, { name: body.name });
  res.status(201).json({ ...service, priceFrom: toNumber(service.priceFrom) });
}

export async function updateService(req, res) {
  const { id } = req.valid.params;
  if (!(await prisma.service.findUnique({ where: { id }, select: { id: true } }))) throw AppError.notFound('Услуга не найдена');
  const service = await prisma.service.update({ where: { id }, data: req.valid.body });
  await logAction(req.user.id, 'SERVICE_UPDATED', 'Service', id, req.valid.body);
  res.json({ ...service, priceFrom: toNumber(service.priceFrom) });
}

// ─── Комиссия ───

export async function getCommission(req, res) {
  const history = await prisma.commission.findMany({
    orderBy: { validFrom: 'desc' },
    take: 50,
    select: { id: true, ratePercent: true, note: true, validFrom: true, setBy: { select: { firstName: true, lastName: true } } },
  });
  const items = history.map((c) => ({ ...c, ratePercent: toNumber(c.ratePercent) }));
  res.json({ current: items[0] ?? null, history: items });
}

/** Новая ставка действует для заказов, согласованных после её установки (старые заказы хранят свою ставку). */
export async function setCommission(req, res) {
  const { ratePercent, note } = req.valid.body;
  await prisma.$transaction(async (tx) => {
    await tx.commission.create({ data: { ratePercent, note, setById: req.user.id } });
    await logAction(req.user.id, 'COMMISSION_CHANGED', 'Commission', null, { ratePercent, note }, tx);
  });
  res.status(201).json({ message: `Комиссия ${ratePercent}% установлена` });
}

// ─── Настройки сайта ───

export async function getSiteSettings(req, res) {
  const rows = await prisma.siteSetting.findMany({ where: { key: { in: ['contacts', 'socials'] } } });
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  res.json({ contacts: s.contacts ?? {}, socials: s.socials ?? {} });
}

export async function updateSiteSettings(req, res) {
  const { contacts, socials } = req.valid.body;
  await prisma.$transaction(async (tx) => {
    for (const [key, value] of Object.entries({ contacts, socials })) {
      await tx.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
    }
    await logAction(req.user.id, 'SETTINGS_UPDATED', 'SiteSetting', null, { contacts, socials }, tx);
  });
  res.json({ contacts, socials, message: 'Настройки сайта сохранены' });
}

// ─── Журнал действий ───

export async function listLogs(req, res) {
  const { page, limit, action } = req.valid.query;
  const where = action ? { action } : {};
  const [total, items] = await prisma.$transaction([
    prisma.adminLog.count({ where }),
    prisma.adminLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        action: true,
        entityType: true,
        entityId: true,
        details: true,
        createdAt: true,
        actor: { select: { firstName: true, lastName: true, role: true } },
      },
    }),
  ]);
  res.json({ total, page, pages: Math.max(1, Math.ceil(total / limit)), items });
}

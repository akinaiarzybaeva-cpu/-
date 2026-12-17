import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { shortName, toNumber } from '../utils/format.js';
import { deleteImage, saveImage } from '../services/storage.service.js';
import { logAction } from '../services/log.service.js';
import { actionSchemas } from '../validators/order.schemas.js';
import {
  ACTIONS,
  FINAL_STATUSES,
  STATUS_LABELS,
  commissionSnapshot,
  loadOrderFor,
  moveOrder,
  pendingOfferFor,
  serializeOrder,
} from '../services/order.service.js';

const MAX_ACTIVE_ORDERS = 20;
const fullName = (u) => `${u.firstName} ${u.lastName}`;
const fmtMoney = (n) => `${Number(n).toLocaleString('ru-RU')} сом`;
const fmtDate = (d) => d.toLocaleDateString('ru-RU', { timeZone: 'UTC' });

// ─── Создание заявки ───

export async function createOrder(req, res) {
  const customerId = req.user.customerProfile?.id;
  if (!customerId) throw AppError.forbidden('Заявку может оставить только заказчик');

  const data = req.valid.body;
  const [category, active] = await Promise.all([
    prisma.category.findFirst({ where: { id: data.categoryId, isActive: true }, select: { id: true } }),
    prisma.order.count({ where: { customerId, status: { notIn: FINAL_STATUSES } } }),
  ]);
  if (!category) throw AppError.badRequest('Выбранный вид работ недоступен', [{ field: 'categoryId', message: 'Выберите вид работ из списка' }]);
  if (active >= MAX_ACTIVE_ORDERS) {
    throw AppError.badRequest(`У вас уже ${active} активных заявок. Дождитесь завершения части из них или отмените лишние.`);
  }

  // Сначала фото: если загрузка или запись в базу не удались — удаляем уже сохранённые файлы
  const stored = [];
  try {
    for (const file of req.files ?? []) stored.push(await saveImage(file, 'orders'));
    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          ...data,
          customerId,
          files: { create: stored.map((s) => ({ ...s, kind: 'ORDER_PHOTO', uploadedById: req.user.id })) },
        },
        select: { id: true, number: true },
      });
      await tx.orderStatusHistory.create({
        data: { orderId: created.id, fromStatus: null, toStatus: 'NEW', changedById: req.user.id, comment: 'Заявка создана' },
      });
      return created;
    });
    res.status(201).json({ ...order, message: `Заявка №${order.number} отправлена. Менеджер свяжется с вами.` });
  } catch (err) {
    await Promise.all(stored.map((s) => deleteImage(s.publicId)));
    throw err;
  }
}

// ─── Списки ───

const listSelect = {
  id: true,
  number: true,
  title: true,
  status: true,
  city: true,
  budget: true,
  agreedPrice: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { name: true, icon: true } },
  customer: { select: { user: { select: { firstName: true, lastName: true, phone: true } } } },
  manager: { select: { user: { select: { firstName: true, lastName: true } } } },
  master: { select: { id: true, user: { select: { firstName: true, lastName: true } } } },
  _count: { select: { files: true } },
};

/** Какие заказы входят в список пользователя. Права проверяются здесь, а не на клиенте. */
function scopeWhere(user, scope) {
  switch (user.role) {
    case 'CUSTOMER':
      return { customerId: user.customerProfile.id };
    case 'MASTER':
      return { masterId: user.masterProfile.id };
    case 'MANAGER':
      return scope === 'queue' ? { status: 'NEW', managerId: null } : { managerId: user.managerProfile.id };
    default:
      return scope === 'unassigned' ? { managerId: null, status: { notIn: FINAL_STATUSES } } : {};
  }
}

export async function listOrders(req, res) {
  const { group, status, scope, q, page, limit } = req.valid.query;
  const statusWhere = status
    ? { status }
    : group === 'active'
      ? { status: { notIn: FINAL_STATUSES } }
      : group === 'completed'
        ? { status: 'COMPLETED' }
        : group === 'cancelled'
          ? { status: 'CANCELLED' }
          : {};
  const search = q
    ? /^\d{1,9}$/.test(q)
      ? { number: Number(q) }
      : { title: { contains: q, mode: 'insensitive' } }
    : {};
  const where = { AND: [scopeWhere(req.user, scope), statusWhere, search] };

  const [total, orders] = await prisma.$transaction([
    prisma.order.count({ where }),
    prisma.order.findMany({ where, orderBy: { updatedAt: 'desc' }, skip: (page - 1) * limit, take: limit, select: listSelect }),
  ]);

  const staff = ['MANAGER', 'ADMIN'].includes(req.user.role);
  const items = orders.map((o) => ({
    id: o.id,
    number: o.number,
    title: o.title,
    status: o.status,
    city: o.city,
    category: o.category,
    price: toNumber(o.agreedPrice),
    photos: o._count.files,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
    manager: o.manager ? fullName(o.manager.user) : null,
    ...(req.user.role !== 'MASTER' && { budget: toNumber(o.budget) }),
    ...(staff && { customer: { name: fullName(o.customer.user), phone: o.customer.user.phone } }),
    ...(req.user.role !== 'MASTER' && {
      master: o.master && { id: o.master.id, name: staff ? fullName(o.master.user) : shortName(o.master.user.firstName, o.master.user.lastName) },
    }),
  }));
  res.json({ total, page, pages: Math.max(1, Math.ceil(total / limit)), items });
}

/** Предложения заказов, ожидающие ответа мастера. */
export async function listMyOffers(req, res) {
  const offers = await prisma.orderAssignment.findMany({
    where: { masterId: req.user.masterProfile.id, status: 'PENDING', order: { status: 'AWAITING_MASTER' } },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      message: true,
      proposedPrice: true,
      createdAt: true,
      manager: { select: { user: { select: { firstName: true, lastName: true } } } },
      order: {
        select: {
          id: true,
          number: true,
          title: true,
          description: true,
          city: true,
          desiredStartDate: true,
          category: { select: { name: true, icon: true } },
          _count: { select: { files: true } },
        },
      },
    },
  });
  res.json(
    offers.map((o) => ({
      id: o.id,
      message: o.message,
      proposedPrice: toNumber(o.proposedPrice),
      createdAt: o.createdAt,
      manager: fullName(o.manager.user),
      order: { ...o.order, photos: o.order._count.files, _count: undefined },
    })),
  );
}

/** Счётчики для обзора кабинета: по статусам в своей области видимости. */
export async function orderStats(req, res) {
  const where = scopeWhere(req.user);
  const [byStatus, queue, offers] = await Promise.all([
    prisma.order.groupBy({ by: ['status'], where, _count: true }),
    ['MANAGER', 'ADMIN'].includes(req.user.role) ? prisma.order.count({ where: { status: 'NEW', managerId: null } }) : null,
    req.user.role === 'MASTER'
      ? prisma.orderAssignment.count({ where: { masterId: req.user.masterProfile.id, status: 'PENDING', order: { status: 'AWAITING_MASTER' } } })
      : null,
  ]);
  const counts = Object.fromEntries(Object.keys(STATUS_LABELS).map((s) => [s, byStatus.find((r) => r.status === s)?._count ?? 0]));
  const active = Object.entries(counts)
    .filter(([s]) => !FINAL_STATUSES.includes(s))
    .reduce((sum, [, n]) => sum + n, 0);
  res.json({ byStatus: counts, active, completed: counts.COMPLETED, cancelled: counts.CANCELLED, queue, offers });
}

// ─── Карточка заказа ───

export async function getOrder(req, res) {
  const order = await loadOrderFor(req.user, req.valid.params.id);
  res.json(serializeOrder(order, req.user));
}

/** Подходящие мастера для заказа: подтверждены, не заблокированы, принимают заказы. */
export async function listCandidates(req, res) {
  const order = await loadOrderFor(req.user, req.valid.params.id);
  if (!ACTIONS.offer.allowed(req.user, order)) throw AppError.conflict('Подбор мастера сейчас недоступен для этого заказа');
  const { all, q } = req.valid.query;

  const declined = order.assignments.filter((a) => a.status === 'DECLINED').map((a) => a.masterId);
  const masters = await prisma.masterProfile.findMany({
    where: {
      verificationStatus: 'APPROVED',
      isAvailable: true,
      user: { isBlocked: false },
      id: { notIn: declined },
      ...(all !== '1' && { specializations: { some: { id: order.category.id } } }),
      ...(q && {
        OR: [
          { user: { firstName: { contains: q, mode: 'insensitive' } } },
          { user: { lastName: { contains: q, mode: 'insensitive' } } },
          { city: { contains: q, mode: 'insensitive' } },
        ],
      }),
    },
    orderBy: [{ rating: 'desc' }, { completedCount: 'desc' }],
    take: 60,
    select: {
      id: true,
      avatarUrl: true,
      city: true,
      experienceYears: true,
      rating: true,
      reviewsCount: true,
      completedCount: true,
      priceFrom: true,
      priceUnit: true,
      user: { select: { firstName: true, lastName: true, phone: true } },
      specializations: { select: { id: true, name: true } },
      _count: { select: { orders: { where: { status: { in: ['AWAITING_START', 'IN_PROGRESS', 'AWAITING_REVIEW'] } } } } },
    },
  });

  const sameCity = (m) => (m.city ?? '').trim().toLowerCase() === order.city.trim().toLowerCase();
  const items = masters
    .map((m) => ({
      id: m.id,
      name: fullName(m.user),
      phone: m.user.phone,
      avatarUrl: m.avatarUrl,
      city: m.city,
      sameCity: sameCity(m),
      experienceYears: m.experienceYears,
      rating: toNumber(m.rating),
      reviewsCount: m.reviewsCount,
      completedCount: m.completedCount,
      priceFrom: toNumber(m.priceFrom),
      priceUnit: m.priceUnit,
      activeOrders: m._count.orders,
      matchesCategory: m.specializations.some((s) => s.id === order.category.id),
      specializations: m.specializations.map((s) => s.name),
    }))
    .sort((a, b) => Number(b.sameCity) - Number(a.sameCity));
  res.json({ declinedCount: declined.length, items });
}

// ─── Действия ───

/** Обработчики действий. Каждый выполняется в транзакции, после проверки прав в runAction. */
const handlers = {
  async take({ tx, order, user }) {
    await moveOrder(tx, order, {
      to: 'UNDER_REVIEW',
      actorId: user.id,
      comment: 'Менеджер взял заявку в работу',
      data: { managerId: user.managerProfile.id },
    });
    return 'Заявка ваша: изучите её и переходите к подбору мастера';
  },

  async assignManager({ tx, order, user, body }) {
    const manager = await tx.managerProfile.findUnique({
      where: { id: body.managerId },
      select: { id: true, isActive: true, user: { select: { firstName: true, lastName: true, isBlocked: true } } },
    });
    if (!manager || !manager.isActive || manager.user.isBlocked) throw AppError.badRequest('Менеджер не найден или отключён');
    if (manager.id === order.managerId) throw AppError.badRequest('Этот менеджер уже ведёт заказ');
    await moveOrder(tx, order, {
      to: order.status === 'NEW' ? 'UNDER_REVIEW' : order.status,
      actorId: user.id,
      comment: `Назначен менеджер: ${fullName(manager.user)}`,
      data: { managerId: manager.id },
    });
    await logAction(user.id, 'ORDER_MANAGER_ASSIGNED', 'Order', order.id, { number: order.number, managerId: manager.id }, tx);
    return `Заказ передан менеджеру ${fullName(manager.user)}`;
  },

  async startSelection({ tx, order, user, body }) {
    await moveOrder(tx, order, { to: 'MASTER_SELECTION', actorId: user.id, comment: body.comment });
    return 'Заявка рассмотрена. Подберите мастера';
  },

  async offer({ tx, order, user, body }) {
    const master = await tx.masterProfile.findUnique({
      where: { id: body.masterId },
      select: { id: true, verificationStatus: true, isAvailable: true, user: { select: { firstName: true, lastName: true, isBlocked: true } } },
    });
    if (!master || master.verificationStatus !== 'APPROVED' || master.user.isBlocked) {
      throw AppError.badRequest('Предложить заказ можно только подтверждённому мастеру');
    }
    if (!master.isAvailable) throw AppError.badRequest('Мастер сейчас не принимает заказы');
    if (order.assignments.some((a) => a.masterId === master.id && a.status === 'DECLINED')) {
      throw AppError.conflict('Этот мастер уже отказался от заказа');
    }
    await tx.orderAssignment.create({
      data: { orderId: order.id, masterId: master.id, managerId: order.managerId, message: body.message, proposedPrice: body.proposedPrice },
    });
    await moveOrder(tx, order, {
      to: 'AWAITING_MASTER',
      actorId: user.id,
      comment: `Предложение отправлено мастеру: ${fullName(master.user)}`,
    });
    return `Предложение отправлено мастеру ${fullName(master.user)}. Ждём ответа`;
  },

  async withdrawOffer({ tx, order, user, body }) {
    await tx.orderAssignment.updateMany({ where: { orderId: order.id, status: 'PENDING' }, data: { status: 'WITHDRAWN', respondedAt: new Date() } });
    await moveOrder(tx, order, { to: 'MASTER_SELECTION', actorId: user.id, comment: body.comment ?? 'Предложение мастеру отозвано' });
    return 'Предложение отозвано. Можно выбрать другого мастера';
  },

  async acceptOffer({ tx, order, user }) {
    const offer = pendingOfferFor(user, order);
    if (user.masterProfile.verificationStatus !== 'APPROVED') throw AppError.forbidden('Принимать заказы могут только подтверждённые мастера');
    const updated = await tx.orderAssignment.updateMany({
      where: { id: offer.id, status: 'PENDING' },
      data: { status: 'ACCEPTED', respondedAt: new Date() },
    });
    if (!updated.count) throw AppError.conflict('Предложение уже недействительно');
    await moveOrder(tx, order, {
      to: 'NEGOTIATION',
      actorId: user.id,
      comment: 'Мастер принял предложение',
      data: { masterId: user.masterProfile.id },
    });
    return 'Вы приняли заказ. Менеджер согласует условия с заказчиком';
  },

  async declineOffer({ tx, order, user, body }) {
    const offer = pendingOfferFor(user, order);
    const updated = await tx.orderAssignment.updateMany({
      where: { id: offer.id, status: 'PENDING' },
      data: { status: 'DECLINED', declineReason: body.reason, respondedAt: new Date() },
    });
    if (!updated.count) throw AppError.conflict('Предложение уже недействительно');
    await moveOrder(tx, order, { to: 'MASTER_SELECTION', actorId: user.id, comment: `Мастер отказался: ${body.reason}` });
    return 'Вы отказались от заказа';
  },

  async proposeTerms({ tx, order, user, body }) {
    const snapshot = await commissionSnapshot(body.agreedPrice, tx);
    await moveOrder(tx, order, {
      to: 'AWAITING_CUSTOMER',
      actorId: user.id,
      comment: `${order.status === 'AWAITING_CUSTOMER' ? 'Условия изменены' : 'Условия отправлены заказчику'}: ${fmtMoney(body.agreedPrice)}, ${fmtDate(body.agreedStartDate)} — ${fmtDate(body.agreedEndDate)}`,
      data: { ...body, ...snapshot, customerConfirmedAt: null },
    });
    return 'Условия отправлены заказчику на подтверждение';
  },

  async confirmTerms({ tx, order, user }) {
    await moveOrder(tx, order, {
      to: 'AWAITING_START',
      actorId: user.id,
      comment: 'Заказчик подтвердил условия',
      data: { customerConfirmedAt: new Date() },
    });
    return 'Условия подтверждены. Мастер приступит к работе в согласованную дату';
  },

  async rejectTerms({ tx, order, user, body }) {
    await moveOrder(tx, order, { to: 'NEGOTIATION', actorId: user.id, comment: `Заказчик не согласен с условиями: ${body.reason}` });
    return 'Менеджер получит ваш ответ и предложит новые условия';
  },

  async replaceMaster({ tx, order, user, body }) {
    await tx.orderAssignment.updateMany({
      where: { orderId: order.id, masterId: order.masterId, status: 'ACCEPTED' },
      data: { status: 'WITHDRAWN', respondedAt: new Date() },
    });
    await moveOrder(tx, order, {
      to: 'MASTER_SELECTION',
      actorId: user.id,
      comment: `Мастер снят с заказа: ${body.reason}`,
      data: {
        masterId: null,
        agreedPrice: null,
        agreedStartDate: null,
        agreedEndDate: null,
        agreedTerms: null,
        customerConfirmedAt: null,
        commissionRate: null,
        commissionAmount: null,
        masterPayout: null,
      },
    });
    return 'Мастер снят с заказа. Подберите другого';
  },

  async start({ tx, order, user, body }) {
    await moveOrder(tx, order, { to: 'IN_PROGRESS', actorId: user.id, comment: body.comment ?? 'Работы начаты', data: { startedAt: new Date() } });
    return 'Работы начаты';
  },

  async finish({ tx, order, user, body }) {
    await moveOrder(tx, order, { to: 'AWAITING_REVIEW', actorId: user.id, comment: body.comment ?? 'Работы выполнены, ожидают проверки' });
    return 'Работы отправлены на проверку менеджеру';
  },

  async returnToWork({ tx, order, user, body }) {
    await moveOrder(tx, order, { to: 'IN_PROGRESS', actorId: user.id, comment: `Возвращено на доработку: ${body.reason}` });
    return 'Заказ возвращён мастеру на доработку';
  },

  async complete({ tx, order, user, body }) {
    await moveOrder(tx, order, { to: 'COMPLETED', actorId: user.id, comment: body.comment ?? 'Работы приняты', data: { completedAt: new Date() } });
    await tx.masterProfile.update({ where: { id: order.masterId }, data: { completedCount: { increment: 1 } } });
    return 'Заказ завершён';
  },

  async cancel({ tx, order, user, body }) {
    await tx.orderAssignment.updateMany({ where: { orderId: order.id, status: 'PENDING' }, data: { status: 'WITHDRAWN', respondedAt: new Date() } });
    await moveOrder(tx, order, {
      to: 'CANCELLED',
      actorId: user.id,
      comment: `Заказ отменён: ${body.reason}`,
      data: { cancelledAt: new Date(), rejectReason: body.reason },
    });
    if (user.role !== 'CUSTOMER') await logAction(user.id, 'ORDER_CANCELLED', 'Order', order.id, { number: order.number, reason: body.reason }, tx);
    return 'Заказ отменён';
  },
};

export async function runAction(req, res) {
  const { id, action } = req.valid.params;
  const rule = ACTIONS[action];
  if (!rule || !handlers[action]) throw AppError.notFound('Неизвестное действие с заказом');

  const order = await loadOrderFor(req.user, id);
  if (!rule.roles.includes(req.user.role)) throw AppError.forbidden('Это действие недоступно для вашей роли');
  if (!rule.allowed(req.user, order)) {
    throw AppError.conflict(`Это действие сейчас недоступно: заказ в статусе «${STATUS_LABELS[order.status]}»`);
  }
  const body = actionSchemas[action].parse(req.body ?? {});

  const message = await prisma.$transaction((tx) => handlers[action]({ tx, order, user: req.user, body }));
  const fresh = await loadOrderFor(req.user, id).catch(() => null);
  res.json({ message, order: fresh && serializeOrder(fresh, req.user) });
}

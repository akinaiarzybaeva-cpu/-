import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { shortName, toNumber } from '../utils/format.js';

export const FINAL_STATUSES = ['COMPLETED', 'CANCELLED'];
/** До начала работ заказчик может отменить заказ сам. */
const BEFORE_WORK = ['NEW', 'UNDER_REVIEW', 'MASTER_SELECTION', 'AWAITING_MASTER', 'NEGOTIATION', 'AWAITING_CUSTOMER', 'AWAITING_START'];

export const STATUS_LABELS = {
  NEW: 'Новая заявка',
  UNDER_REVIEW: 'На рассмотрении',
  MASTER_SELECTION: 'Подбор мастера',
  AWAITING_MASTER: 'Ожидание ответа мастера',
  NEGOTIATION: 'Согласование условий',
  AWAITING_CUSTOMER: 'Ожидание подтверждения заказчика',
  AWAITING_START: 'Ожидание начала работ',
  IN_PROGRESS: 'В работе',
  AWAITING_REVIEW: 'Ожидание проверки',
  COMPLETED: 'Завершено',
  CANCELLED: 'Отменено',
};

const person = { select: { firstName: true, lastName: true, phone: true, email: true } };

/** Всё о заказе; что из этого увидит пользователь, решает serializeOrder. */
export const orderDetailSelect = {
  id: true,
  number: true,
  title: true,
  description: true,
  address: true,
  city: true,
  budget: true,
  desiredStartDate: true,
  comments: true,
  status: true,
  customerId: true,
  managerId: true,
  masterId: true,
  agreedPrice: true,
  agreedStartDate: true,
  agreedEndDate: true,
  agreedTerms: true,
  customerConfirmedAt: true,
  commissionRate: true,
  commissionAmount: true,
  masterPayout: true,
  rejectReason: true,
  startedAt: true,
  completedAt: true,
  cancelledAt: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, name: true, slug: true, icon: true } },
  customer: { select: { id: true, user: person } },
  manager: { select: { id: true, position: true, user: person } },
  master: {
    select: {
      id: true,
      avatarUrl: true,
      city: true,
      rating: true,
      reviewsCount: true,
      completedCount: true,
      experienceYears: true,
      user: person,
    },
  },
  files: { where: { kind: 'ORDER_PHOTO' }, orderBy: { createdAt: 'asc' }, select: { id: true, url: true } },
  assignments: {
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      status: true,
      message: true,
      proposedPrice: true,
      declineReason: true,
      respondedAt: true,
      createdAt: true,
      masterId: true,
      master: { select: { id: true, avatarUrl: true, city: true, user: person } },
    },
  },
  statusHistory: {
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      fromStatus: true,
      toStatus: true,
      comment: true,
      createdAt: true,
      changedBy: { select: { firstName: true, lastName: true, role: true } },
    },
  },
};

// ─── Кто есть кто по отношению к заказу ───

const isAdmin = (u) => u.role === 'ADMIN';
const isOrderManager = (u, o) => u.role === 'MANAGER' && !!o.managerId && o.managerId === u.managerProfile?.id;
/** Отвечает за заказ: его менеджер или администратор. */
const inCharge = (u, o) => isAdmin(u) || isOrderManager(u, o);
const isOwner = (u, o) => u.role === 'CUSTOMER' && o.customerId === u.customerProfile?.id;
const isAssignedMaster = (u, o) => u.role === 'MASTER' && !!o.masterId && o.masterId === u.masterProfile?.id;
export const pendingOfferFor = (u, o) =>
  u.role === 'MASTER' ? o.assignments.find((a) => a.status === 'PENDING' && a.masterId === u.masterProfile?.id) : undefined;
const inQueue = (o) => o.status === 'NEW' && !o.managerId;

export function canView(u, o) {
  return (
    isAdmin(u) ||
    isOrderManager(u, o) ||
    (u.role === 'MANAGER' && inQueue(o)) ||
    isOwner(u, o) ||
    isAssignedMaster(u, o) ||
    !!pendingOfferFor(u, o)
  );
}

/**
 * Действия над заказом: кто (roles) и когда (allowed) может их выполнить.
 * Этот же список отдаётся клиенту как availableActions — кнопки показываются только для разрешённых действий,
 * а сервер всё равно проверяет каждое действие заново.
 */
export const ACTIONS = {
  take: { roles: ['MANAGER'], allowed: (u, o) => inQueue(o) },
  assignManager: { roles: ['ADMIN'], allowed: (u, o) => !FINAL_STATUSES.includes(o.status) },
  startSelection: { roles: ['MANAGER', 'ADMIN'], allowed: (u, o) => inCharge(u, o) && o.status === 'UNDER_REVIEW' },
  offer: { roles: ['MANAGER', 'ADMIN'], allowed: (u, o) => inCharge(u, o) && o.status === 'MASTER_SELECTION' },
  withdrawOffer: { roles: ['MANAGER', 'ADMIN'], allowed: (u, o) => inCharge(u, o) && o.status === 'AWAITING_MASTER' },
  acceptOffer: { roles: ['MASTER'], allowed: (u, o) => o.status === 'AWAITING_MASTER' && !!pendingOfferFor(u, o) },
  declineOffer: { roles: ['MASTER'], allowed: (u, o) => o.status === 'AWAITING_MASTER' && !!pendingOfferFor(u, o) },
  proposeTerms: {
    roles: ['MANAGER', 'ADMIN'],
    allowed: (u, o) => inCharge(u, o) && ['NEGOTIATION', 'AWAITING_CUSTOMER'].includes(o.status) && !!o.masterId,
  },
  confirmTerms: { roles: ['CUSTOMER'], allowed: (u, o) => isOwner(u, o) && o.status === 'AWAITING_CUSTOMER' },
  rejectTerms: { roles: ['CUSTOMER'], allowed: (u, o) => isOwner(u, o) && o.status === 'AWAITING_CUSTOMER' },
  replaceMaster: {
    roles: ['MANAGER', 'ADMIN'],
    allowed: (u, o) => inCharge(u, o) && ['NEGOTIATION', 'AWAITING_CUSTOMER', 'AWAITING_START'].includes(o.status) && !!o.masterId,
  },
  start: { roles: ['MANAGER', 'ADMIN', 'MASTER'], allowed: (u, o) => (inCharge(u, o) || isAssignedMaster(u, o)) && o.status === 'AWAITING_START' },
  finish: { roles: ['MANAGER', 'ADMIN', 'MASTER'], allowed: (u, o) => (inCharge(u, o) || isAssignedMaster(u, o)) && o.status === 'IN_PROGRESS' },
  returnToWork: { roles: ['MANAGER', 'ADMIN'], allowed: (u, o) => inCharge(u, o) && o.status === 'AWAITING_REVIEW' },
  complete: { roles: ['MANAGER', 'ADMIN'], allowed: (u, o) => inCharge(u, o) && o.status === 'AWAITING_REVIEW' },
  cancel: {
    roles: ['CUSTOMER', 'MANAGER', 'ADMIN'],
    allowed: (u, o) => (inCharge(u, o) && !FINAL_STATUSES.includes(o.status)) || (isOwner(u, o) && BEFORE_WORK.includes(o.status)),
  },
};

export const availableActions = (u, o) => Object.keys(ACTIONS).filter((a) => ACTIONS[a].roles.includes(u.role) && ACTIONS[a].allowed(u, o));

/**
 * Смена статуса с записью в историю. Условие на updatedAt защищает от одновременных изменений:
 * если заказ успели изменить, действие отклоняется (409), а не перезаписывает чужое решение.
 * Запись в историю делается и без смены статуса — как событие (например, назначен другой менеджер).
 */
export async function moveOrder(tx, order, { to = order.status, actorId, comment = null, data = {} }) {
  const updated = await tx.order.updateMany({
    where: { id: order.id, status: order.status, updatedAt: order.updatedAt },
    data: { status: to, ...data },
  });
  if (!updated.count) throw AppError.conflict('Заказ только что изменили. Обновите страницу и повторите действие.');
  await tx.orderStatusHistory.create({
    data: { orderId: order.id, fromStatus: order.status, toStatus: to, changedById: actorId, comment },
  });
}

/** Текущая ставка комиссии и расчёт суммы комиссии и выплаты мастеру (копейки округляются). */
export async function commissionSnapshot(price, db = prisma) {
  const c = await db.commission.findFirst({ orderBy: { validFrom: 'desc' }, select: { ratePercent: true } });
  if (!c) throw new AppError(503, 'Ставка комиссии не задана. Обратитесь к администратору.');
  const rate = Number(c.ratePercent);
  const amount = Math.round(price * rate) / 100;
  return { commissionRate: rate, commissionAmount: amount, masterPayout: Math.round((price - amount) * 100) / 100 };
}

// ─── Что видит каждая роль ───

const fullName = (p) => (p ? `${p.firstName} ${p.lastName}` : null);
const contact = (p) => (p ? { name: fullName(p), phone: p.phone, email: p.email } : null);
const ROLE_LABELS = { CUSTOMER: 'Заказчик', MASTER: 'Мастер', MANAGER: 'Менеджер', ADMIN: 'Администратор' };

const masterCard = (m, { contacts }) =>
  m && {
    id: m.id,
    name: contacts ? fullName(m.user) : shortName(m.user.firstName, m.user.lastName),
    avatarUrl: m.avatarUrl,
    city: m.city,
    rating: toNumber(m.rating),
    reviewsCount: m.reviewsCount,
    completedCount: m.completedCount,
    experienceYears: m.experienceYears,
    ...(contacts && { phone: m.user.phone, email: m.user.email }),
  };

/**
 * Заказ глазами пользователя.
 * Заказчик и мастер никогда не получают контакты друг друга: связь между ними идёт только через менеджера.
 */
export function serializeOrder(o, u) {
  const staff = isAdmin(u) || u.role === 'MANAGER';
  const master = u.role === 'MASTER';
  const offerOnly = master && !isAssignedMaster(u, o);

  const base = {
    id: o.id,
    number: o.number,
    title: o.title,
    description: o.description,
    category: o.category,
    city: o.city,
    status: o.status,
    desiredStartDate: o.desiredStartDate,
    comments: o.comments,
    photos: o.files,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
    actions: availableActions(u, o),
  };

  if (offerOnly) {
    const offer = pendingOfferFor(u, o);
    return {
      ...base,
      // Точный адрес мастер увидит после принятия предложения
      address: null,
      manager: o.manager && { name: fullName(o.manager.user), phone: o.manager.user.phone },
      offer: offer && { id: offer.id, message: offer.message, proposedPrice: toNumber(offer.proposedPrice), createdAt: offer.createdAt },
      history: [],
    };
  }

  const agreed =
    o.agreedPrice == null
      ? null
      : {
          price: toNumber(o.agreedPrice),
          startDate: o.agreedStartDate,
          endDate: o.agreedEndDate,
          terms: o.agreedTerms,
          customerConfirmedAt: o.customerConfirmedAt,
        };
  const finance =
    o.agreedPrice == null
      ? null
      : { commissionRate: toNumber(o.commissionRate), commissionAmount: toNumber(o.commissionAmount), masterPayout: toNumber(o.masterPayout) };

  const history = o.statusHistory.map((h) => ({
    id: h.id,
    fromStatus: h.fromStatus,
    toStatus: h.toStatus,
    comment: h.comment,
    createdAt: h.createdAt,
    actor: {
      role: h.changedBy.role,
      roleLabel: ROLE_LABELS[h.changedBy.role],
      name: staff ? fullName(h.changedBy) : shortName(h.changedBy.firstName, h.changedBy.lastName),
    },
  }));

  const result = {
    ...base,
    address: o.address,
    agreed,
    startedAt: o.startedAt,
    completedAt: o.completedAt,
    cancelledAt: o.cancelledAt,
    cancelReason: o.status === 'CANCELLED' ? o.rejectReason : null,
    manager: o.manager && { id: o.manager.id, name: fullName(o.manager.user), phone: o.manager.user.phone, ...(staff && { email: o.manager.user.email }) },
    history,
  };

  if (staff) {
    return {
      ...result,
      budget: toNumber(o.budget),
      customer: contact(o.customer.user),
      master: masterCard(o.master, { contacts: true }),
      finance,
      assignments: o.assignments.map((a) => ({
        id: a.id,
        status: a.status,
        message: a.message,
        proposedPrice: toNumber(a.proposedPrice),
        declineReason: a.declineReason,
        respondedAt: a.respondedAt,
        createdAt: a.createdAt,
        master: { id: a.master.id, name: fullName(a.master.user), phone: a.master.user.phone, city: a.master.city, avatarUrl: a.master.avatarUrl },
      })),
    };
  }
  if (master) {
    // Мастер видит только имя заказчика — без телефона и почты
    return { ...result, customer: { name: o.customer.user.firstName }, finance };
  }
  // Заказчик: публичная карточка мастера без контактов
  return { ...result, budget: toNumber(o.budget), master: masterCard(o.master, { contacts: false }) };
}

/** Загружает заказ и проверяет право его видеть (чужой заказ — 404, чтобы не раскрывать его существование). */
export async function loadOrderFor(user, id, db = prisma) {
  const order = await db.order.findUnique({ where: { id }, select: orderDetailSelect });
  if (!order || !canView(user, order)) throw AppError.notFound('Заказ не найден');
  return order;
}

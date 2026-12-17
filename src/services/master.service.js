import { toNumber } from '../utils/format.js';

/** Полная анкета мастера: профиль, специализации, портфолио с фото. */
export const masterProfileSelect = {
  id: true,
  avatarUrl: true,
  city: true,
  experienceYears: true,
  skills: true,
  about: true,
  priceFrom: true,
  priceUnit: true,
  schedule: true,
  isAvailable: true,
  verificationStatus: true,
  verificationNote: true,
  verifiedAt: true,
  rating: true,
  reviewsCount: true,
  completedCount: true,
  createdAt: true,
  updatedAt: true,
  user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, isBlocked: true, createdAt: true } },
  specializations: { select: { id: true, name: true, slug: true }, orderBy: { sortOrder: 'asc' } },
  portfolio: {
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      title: true,
      description: true,
      createdAt: true,
      category: { select: { id: true, name: true } },
      photos: { orderBy: { createdAt: 'asc' }, select: { id: true, url: true } },
    },
  },
};

/** Что нужно заполнить, чтобы анкету можно было проверить. */
export function profileChecklist(m) {
  return [
    { key: 'city', label: 'Город', done: Boolean(m.city) },
    { key: 'specializations', label: 'Хотя бы одна специализация', done: m.specializations.length > 0 },
    { key: 'about', label: 'Рассказ о себе (от 30 символов)', done: (m.about ?? '').trim().length >= 30 },
    { key: 'experience', label: 'Опыт работы', done: m.experienceYears > 0 },
  ];
}

/**
 * Анкета для ответа клиенту.
 * contacts=false — для публичной страницы: без телефона, почты и служебных полей проверки.
 */
export function serializeMaster(m, { contacts = false } = {}) {
  const { user, rating, priceFrom, verificationNote, verifiedAt, ...rest } = m;
  const base = {
    ...rest,
    firstName: user.firstName,
    lastName: user.lastName,
    rating: toNumber(rating),
    priceFrom: toNumber(priceFrom),
  };
  if (!contacts) {
    delete base.verificationStatus;
    delete base.updatedAt;
    return base;
  }
  return {
    ...base,
    userId: user.id,
    email: user.email,
    phone: user.phone,
    isBlocked: user.isBlocked,
    registeredAt: user.createdAt,
    verificationNote,
    verifiedAt,
    checklist: profileChecklist(m),
  };
}

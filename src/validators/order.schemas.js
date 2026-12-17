import { z } from 'zod';
import { optionalText, pageQuery } from './cabinet.schemas.js';

const id = z.string().regex(/^[a-z0-9]{20,40}$/, 'Некорректный идентификатор');
const STATUSES = [
  'NEW',
  'UNDER_REVIEW',
  'MASTER_SELECTION',
  'AWAITING_MASTER',
  'NEGOTIATION',
  'AWAITING_CUSTOMER',
  'AWAITING_START',
  'IN_PROGRESS',
  'AWAITING_REVIEW',
  'COMPLETED',
  'CANCELLED',
];

/** Самая ранняя допустимая дата (YYYY-MM-DD): вчера по UTC — чтобы «сегодня» проходило в любом часовом поясе. */
const todayIso = () => new Date(Date.now() - 24 * 3600 * 1000).toISOString().slice(0, 10);

/** Дата без времени «YYYY-MM-DD» → Date (полночь UTC). Пусто → null. */
const dateOnly = (label) =>
  z
    .union([z.literal(''), z.null(), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, `${label}: укажите дату`)])
    .optional()
    .transform((v) => (v ? new Date(`${v}T00:00:00.000Z`) : null))
    .refine((d) => d == null || !Number.isNaN(d.getTime()), `${label}: некорректная дата`);

const money = (label, { required = false } = {}) =>
  z
    .union([z.literal(''), z.null(), z.coerce.number({ error: `${label}: укажите число` })])
    .optional()
    .transform((v) => (v === '' || v == null ? null : v))
    .refine((v) => !required || v != null, `Укажите: ${label.toLowerCase()}`)
    .refine((v) => v == null || (v > 0 && v <= 1_000_000_000), `${label}: от 1 до 1 000 000 000 сом`)
    .refine((v) => v == null || Math.abs(Math.round(v * 100) - v * 100) < 1e-6, `${label}: не больше двух знаков после запятой`);

const reason = (label = 'Причина') =>
  z
    .string({ error: `Укажите: ${label.toLowerCase()}` })
    .trim()
    .min(5, `${label}: минимум 5 символов`)
    .max(500, `${label}: максимум 500 символов`);

/** Новая заявка заказчика (multipart/form-data: все поля — строки). */
export const orderCreateSchema = z.object({
  title: z.string({ error: 'Укажите, что нужно сделать' }).trim().min(5, 'Название: минимум 5 символов').max(120, 'Название: максимум 120 символов'),
  description: z
    .string({ error: 'Опишите работы' })
    .trim()
    .min(20, 'Описание: минимум 20 символов — так менеджеру проще подобрать мастера')
    .max(3000, 'Описание: максимум 3000 символов'),
  categoryId: z.string({ error: 'Выберите вид работ' }).regex(/^[a-z0-9]{20,40}$/, 'Выберите вид работ'),
  city: z.string({ error: 'Укажите город' }).trim().min(2, 'Укажите город').max(80, 'Город: максимум 80 символов'),
  address: z.string({ error: 'Укажите адрес' }).trim().min(5, 'Укажите адрес объекта').max(200, 'Адрес: максимум 200 символов'),
  budget: money('Бюджет'),
  desiredStartDate: dateOnly('Желаемая дата начала').refine(
    (d) => d == null || d.toISOString().slice(0, 10) >= todayIso(),
    'Желаемая дата начала не может быть в прошлом',
  ),
  comments: optionalText(1000, 'Комментарий'),
});

export const orderListQuery = z.object({
  group: z.enum(['active', 'completed', 'cancelled']).optional(),
  status: z.enum(STATUSES).optional(),
  scope: z.enum(['mine', 'queue', 'unassigned']).optional(),
  q: z.string().trim().max(80).optional().transform((v) => v || undefined),
  ...pageQuery,
});

export const orderActionParams = z.object({
  id,
  action: z.string().regex(/^[a-zA-Z]{2,30}$/, 'Неизвестное действие'),
});

export const candidatesQuery = z.object({
  all: z.enum(['0', '1']).optional(),
  q: z.string().trim().max(80).optional().transform((v) => v || undefined),
});

/** Данные для каждого действия над заказом. Действия без данных принимают пустое тело. */
export const actionSchemas = {
  take: z.object({}),
  assignManager: z.object({ managerId: id }),
  startSelection: z.object({ comment: optionalText(500, 'Комментарий') }),
  offer: z.object({
    masterId: id,
    message: optionalText(1000, 'Сообщение мастеру'),
    proposedPrice: money('Предлагаемая цена'),
  }),
  withdrawOffer: z.object({ comment: optionalText(500, 'Комментарий') }),
  acceptOffer: z.object({}),
  declineOffer: z.object({ reason: reason('Причина отказа') }),
  proposeTerms: z
    .object({
      agreedPrice: money('Стоимость работ', { required: true }),
      agreedStartDate: dateOnly('Дата начала').refine((d) => d != null, 'Укажите дату начала'),
      agreedEndDate: dateOnly('Дата окончания').refine((d) => d != null, 'Укажите дату окончания'),
      agreedTerms: optionalText(2000, 'Условия'),
    })
    .refine((v) => v.agreedEndDate >= v.agreedStartDate, {
      message: 'Дата окончания не может быть раньше даты начала',
      path: ['agreedEndDate'],
    }),
  confirmTerms: z.object({}),
  rejectTerms: z.object({ reason: reason('Что не устраивает') }),
  replaceMaster: z.object({ reason: reason('Причина замены') }),
  start: z.object({ comment: optionalText(500, 'Комментарий') }),
  finish: z.object({ comment: optionalText(500, 'Комментарий') }),
  returnToWork: z.object({ reason: reason('Что нужно исправить') }),
  complete: z.object({ comment: optionalText(500, 'Комментарий') }),
  cancel: z.object({ reason: reason('Причина отмены') }),
};

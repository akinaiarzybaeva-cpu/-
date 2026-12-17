import { z } from 'zod';
import { personName, phone } from './common.js';

/** Необязательная строка: пустое значение сохраняется как null. */
export const optionalText = (max, label) =>
  z
    .string()
    .trim()
    .max(max, `${label}: максимум ${max} символов`)
    .nullish()
    .transform((v) => v || null);

const id = z.string().regex(/^[a-z0-9]{20,40}$/, 'Некорректный идентификатор');
export const idParams = z.object({ id });

/** Общие данные профиля (любая роль) + поля заказчика. */
export const profileSchema = z.object({
  firstName: personName('имя'),
  lastName: personName('фамилию'),
  phone,
  city: optionalText(80, 'Город'),
  address: optionalText(200, 'Адрес'),
});

export const masterProfileSchema = z.object({
  city: optionalText(80, 'Город'),
  experienceYears: z.coerce
    .number({ error: 'Укажите опыт числом' })
    .int('Опыт — целое число лет')
    .min(0, 'Опыт не может быть отрицательным')
    .max(60, 'Опыт: не больше 60 лет'),
  skills: optionalText(500, 'Навыки'),
  about: optionalText(2000, 'О себе'),
  priceFrom: z
    .union([z.literal(''), z.null(), z.coerce.number({ error: 'Укажите цену числом' })])
    .optional()
    .transform((v) => (v === '' || v == null ? null : v))
    .refine((v) => v == null || (v >= 0 && v <= 1_000_000_000), 'Цена: от 0 до 1 000 000 000'),
  priceUnit: optionalText(30, 'Единица цены'),
  schedule: optionalText(200, 'График'),
  isAvailable: z.boolean({ error: 'Укажите, принимаете ли вы заказы' }),
  specializationIds: z.array(id).max(10, 'Не больше 10 специализаций'),
});

export const portfolioSchema = z.object({
  title: z.string({ error: 'Укажите название работы' }).trim().min(2, 'Название: минимум 2 символа').max(120, 'Название: максимум 120 символов'),
  description: optionalText(1000, 'Описание'),
  categoryId: z
    .union([z.literal(''), id])
    .optional()
    .transform((v) => v || null),
});

// ─── Персонал и администратор ───

export const pageQuery = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};
const q = z.string().trim().max(80).optional().transform((v) => v || undefined);

export const contactListQuery = z.object({ status: z.enum(['NEW', 'PROCESSED']).optional(), ...pageQuery });
export const contactUpdateSchema = z.object({ status: z.enum(['NEW', 'PROCESSED'], { error: 'Некорректный статус' }) });

export const mastersStaffQuery = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  category: z.string().regex(/^[a-z0-9-]{1,80}$/).optional(),
  q,
  ...pageQuery,
});

export const usersQuery = z.object({
  role: z.enum(['CUSTOMER', 'MASTER', 'MANAGER', 'ADMIN']).optional(),
  status: z.enum(['active', 'blocked']).optional(),
  q,
  ...pageQuery,
});

export const blockSchema = z.object({
  blocked: z.boolean(),
  reason: optionalText(300, 'Причина'),
});

export const managerUpdateSchema = z.object({
  isActive: z.boolean().optional(),
  position: optionalText(80, 'Должность').optional(),
});

export const verificationSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED'], { error: 'Выберите решение' }),
  note: optionalText(500, 'Комментарий'),
});

const ICONS = ['House', 'Layers', 'Triangle', 'Building2', 'PaintRoller', 'Zap', 'Droplets', 'DoorOpen', 'Building', 'Trees', 'Hammer'];
const name = (label) => z.string({ error: `Укажите ${label}` }).trim().min(2, 'Минимум 2 символа').max(80, 'Максимум 80 символов');

export const categoryCreateSchema = z.object({
  name: name('название'),
  description: optionalText(500, 'Описание'),
  icon: z.enum(ICONS, { error: 'Выберите иконку' }).default('Hammer'),
  isActive: z.boolean().default(true),
});
export const categoryUpdateSchema = z.object({
  name: name('название').optional(),
  description: optionalText(500, 'Описание').optional(),
  icon: z.enum(ICONS, { error: 'Выберите иконку' }).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).max(1000).optional(),
});

const price = z
  .union([z.literal(''), z.null(), z.coerce.number({ error: 'Укажите цену числом' }).min(0, 'Цена не может быть отрицательной').max(1_000_000_000)])
  .optional()
  // не передано — не меняем; пусто — стираем цену
  .transform((v) => (v === undefined ? undefined : v === '' || v === null ? null : v));

export const serviceCreateSchema = z.object({
  name: name('название услуги'),
  description: optionalText(500, 'Описание'),
  priceFrom: price,
  priceUnit: optionalText(30, 'Единица цены'),
  isActive: z.boolean().default(true),
});
// Отдельно, без значений по умолчанию: частичное обновление не должно менять незаданные поля
export const serviceUpdateSchema = z.object({
  name: name('название услуги').optional(),
  description: optionalText(500, 'Описание').optional(),
  priceFrom: price,
  priceUnit: optionalText(30, 'Единица цены').optional(),
  isActive: z.boolean().optional(),
});

export const commissionSchema = z.object({
  ratePercent: z.coerce
    .number({ error: 'Укажите процент числом' })
    .min(0, 'Комиссия не может быть отрицательной')
    .max(50, 'Комиссия: не больше 50%')
    .refine((v) => Math.abs(Math.round(v * 100) - v * 100) < 1e-6, 'Не больше двух знаков после запятой'),
  note: optionalText(200, 'Комментарий'),
});

const url = (label) =>
  z
    .string()
    .trim()
    .max(300)
    .nullish()
    .transform((v) => v || null)
    .refine((v) => v == null || /^https:\/\/[^\s]+$/.test(v), `${label}: ссылка должна начинаться с https://`);

export const siteSettingsSchema = z.object({
  contacts: z.object({
    phone: optionalText(40, 'Телефон'),
    email: z
      .string()
      .trim()
      .max(120)
      .nullish()
      .transform((v) => v || null)
      .refine((v) => v == null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Укажите корректную почту'),
    address: optionalText(200, 'Адрес'),
    hours: optionalText(120, 'Режим работы'),
  }),
  socials: z.object({
    telegram: url('Telegram'),
    whatsapp: url('WhatsApp'),
    instagram: url('Instagram'),
    youtube: url('YouTube'),
  }),
});

export const logsQuery = z.object({ action: z.string().regex(/^[A-Z_]{2,40}$/).optional(), ...pageQuery });

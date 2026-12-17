import { z } from 'zod';

// Буквы русского, кыргызского и латинского алфавитов, пробел, дефис, апостроф
const NAME_RE = /^[A-Za-zА-Яа-яЁёҢңӨөҮү][A-Za-zА-Яа-яЁёҢңӨөҮү\s'-]*$/;

export const personName = (label) =>
  z
    .string({ error: `Укажите ${label}` })
    .trim()
    .min(2, `${label[0].toUpperCase()}${label.slice(1)}: минимум 2 символа`)
    .max(50, `${label[0].toUpperCase()}${label.slice(1)}: максимум 50 символов`)
    .regex(NAME_RE, `${label[0].toUpperCase()}${label.slice(1)}: используйте только буквы`);

/**
 * Приводит номер к международному виду. Местный кыргызский формат 0XXX XXX XXX → +996XXXXXXXXX,
 * 996… → +996…; остальные номера без «+» сохраняются как введены (без угадывания кода страны).
 */
export function normalizePhone(v) {
  if (v.startsWith('+')) return v;
  if (/^0\d{9}$/.test(v)) return `+996${v.slice(1)}`;
  if (/^996\d{9}$/.test(v)) return `+${v}`;
  return v;
}

/** Телефон: допускаются пробелы, скобки и дефисы. */
export const phone = z
  .string({ error: 'Укажите номер телефона' })
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ''))
  .pipe(z.string().regex(/^\+?\d{9,15}$/, 'Укажите корректный номер телефона, например +996 555 123 456'))
  .transform(normalizePhone);

export const email = z
  .string({ error: 'Укажите электронную почту' })
  .trim()
  .toLowerCase()
  .max(254, 'Слишком длинный адрес почты')
  .pipe(z.email('Укажите корректную электронную почту'));

/** Пароль: 8–72 символа (72 — ограничение bcrypt), минимум одна буква и одна цифра. */
export const password = z
  .string({ error: 'Укажите пароль' })
  .min(8, 'Пароль должен содержать минимум 8 символов')
  .max(72, 'Пароль должен содержать не более 72 символов')
  .refine((v) => /\p{L}/u.test(v) && /\d/.test(v), 'Пароль должен содержать хотя бы одну букву и одну цифру');

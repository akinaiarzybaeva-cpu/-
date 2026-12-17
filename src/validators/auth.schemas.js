import { z } from 'zod';
import { email, password, personName, phone } from './common.js';

const confirmMatches = (field) => (data, ctx) => {
  if (data[field] !== data.passwordConfirm) {
    ctx.addIssue({ code: 'custom', path: ['passwordConfirm'], message: 'Пароли не совпадают' });
  }
};

/** Самостоятельная регистрация возможна только как заказчик или мастер. */
export const registerSchema = z
  .object({
    firstName: personName('имя'),
    lastName: personName('фамилию'),
    phone,
    email,
    password,
    passwordConfirm: z.string({ error: 'Повторите пароль' }),
    role: z.enum(['CUSTOMER', 'MASTER'], { error: 'Выберите роль: заказчик или мастер' }),
  })
  .superRefine(confirmMatches('password'));

export const loginSchema = z.object({
  email: z.string({ error: 'Укажите электронную почту' }).trim().toLowerCase().min(1, 'Укажите электронную почту').max(254),
  password: z.string({ error: 'Укажите пароль' }).min(1, 'Укажите пароль').max(200),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    token: z.string({ error: 'Ссылка восстановления недействительна' }).min(20).max(200),
    password,
    passwordConfirm: z.string({ error: 'Повторите пароль' }),
  })
  .superRefine(confirmMatches('password'));

export const changePasswordSchema = z
  .object({
    currentPassword: z.string({ error: 'Укажите текущий пароль' }).min(1, 'Укажите текущий пароль').max(200),
    password,
    passwordConfirm: z.string({ error: 'Повторите пароль' }),
  })
  .superRefine(confirmMatches('password'));

export const createManagerSchema = z.object({
  firstName: personName('имя'),
  lastName: personName('фамилию'),
  phone,
  email,
  password,
  position: z.string().trim().max(80, 'Должность: максимум 80 символов').optional(),
});

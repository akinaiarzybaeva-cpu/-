import { z } from 'zod';
import { prisma } from '../config/prisma.js';

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Укажите имя (минимум 2 символа)').max(80, 'Имя слишком длинное'),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{7,20}$/, 'Укажите корректный номер телефона'),
  email: z
    .union([z.literal(''), z.string().trim().email('Укажите корректную электронную почту')])
    .optional()
    .transform((v) => v || null),
  message: z
    .string()
    .trim()
    .min(10, 'Опишите вопрос подробнее (минимум 10 символов)')
    .max(2000, 'Сообщение слишком длинное (максимум 2000 символов)'),
});

/** Обращение с формы «Контакты». Сохраняется в БД; менеджеры увидят его в CRM (этап 4). */
export async function createContactRequest(req, res) {
  const { name, phone, email, message } = req.valid.body;
  const request = await prisma.contactRequest.create({
    data: { name, phone, email, message, ip: req.ip },
    select: { id: true, createdAt: true },
  });
  res.status(201).json({ message: 'Спасибо! Мы свяжемся с вами в ближайшее время.', id: request.id });
}

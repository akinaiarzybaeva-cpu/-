import nodemailer from 'nodemailer';
import { env, isProduction } from '../config/env.js';

const configured = Boolean(env.SMTP_HOST && env.SMTP_FROM);

const transport = configured
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT ?? 587,
      secure: env.SMTP_SECURE,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    })
  : null;

/**
 * Можно ли отправлять письма.
 * В разработке без SMTP письма не отправляются, а выводятся в консоль API (см. sendMail).
 */
export const mailAvailable = configured || !isProduction;

export async function sendMail({ to, subject, text, html }) {
  if (transport) {
    await transport.sendMail({ from: env.SMTP_FROM, to, subject, text, html });
    return;
  }
  if (isProduction) throw new Error('SMTP не настроен');

  // Режим разработки без SMTP: письмо не отправляется, показываем его в консоли сервера
  console.log(
    [
      '',
      '──────── Письмо (SMTP не настроен, вывод только в консоль) ────────',
      `Кому: ${to}`,
      `Тема: ${subject}`,
      '',
      text,
      '────────────────────────────────────────────────────────────────────',
      '',
    ].join('\n'),
  );
}

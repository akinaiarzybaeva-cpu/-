import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { signAccessToken } from '../utils/jwt.js';
import { createResetToken, hashPassword, hashResetToken, verifyPassword } from '../utils/password.js';
import { mailAvailable, sendMail } from '../services/mail.service.js';
import { accessDeniedReason, findUserForAuth, toPublicUser, userAuthSelect } from '../services/user.service.js';

const RESET_TTL_MINUTES = 60;

const authResponse = (user) => ({ token: signAccessToken(user), user: toPublicUser(user) });

/** Регистрация заказчика или мастера. Профиль мастера создаётся со статусом «На проверке». */
export async function register(req, res) {
  const { firstName, lastName, phone, email, password, role } = req.valid.body;

  const exists = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (exists) throw AppError.conflict('Пользователь с такой электронной почтой уже зарегистрирован');

  const user = await prisma.user.create({
    data: {
      firstName,
      lastName,
      phone,
      email,
      role,
      passwordHash: await hashPassword(password),
      lastLoginAt: new Date(),
      ...(role === 'CUSTOMER' ? { customerProfile: { create: {} } } : { masterProfile: { create: {} } }),
    },
    select: userAuthSelect,
  });

  res.status(201).json(authResponse(user));
}

export async function login(req, res) {
  const { email, password } = req.valid.body;
  const user = await prisma.user.findUnique({ where: { email }, select: { ...userAuthSelect, passwordHash: true } });

  // Сравнение выполняется всегда (с заглушкой, если пользователя нет), чтобы время ответа было одинаковым
  const valid = await verifyPassword(password, user?.passwordHash);
  if (!user || !valid) throw AppError.unauthorized('Неверная электронная почта или пароль');

  const denied = accessDeniedReason(user);
  if (denied) throw AppError.forbidden(denied, 'ACCOUNT_DISABLED');

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  const { passwordHash: _omit, ...safeUser } = user;
  res.json(authResponse(safeUser));
}

export function me(req, res) {
  res.json({ user: toPublicUser(req.user) });
}

/** Выход на всех устройствах: все выданные ранее токены перестают действовать. */
export async function logoutAll(req, res) {
  await prisma.user.update({ where: { id: req.user.id }, data: { tokenVersion: { increment: 1 } } });
  res.json({ message: 'Вы вышли из аккаунта на всех устройствах' });
}

/**
 * Запрос ссылки для сброса пароля. Ответ одинаковый для любой почты,
 * чтобы по нему нельзя было узнать, зарегистрирован ли адрес.
 */
export async function forgotPassword(req, res) {
  if (!mailAvailable) {
    throw new AppError(503, 'Восстановление пароля временно недоступно. Обратитесь в поддержку через форму контактов.');
  }

  const { email } = req.valid.body;
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, firstName: true, isBlocked: true } });

  if (user && !user.isBlocked) {
    const { token, hash } = createResetToken();
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordResetTokenHash: hash, passwordResetExpiresAt: new Date(Date.now() + RESET_TTL_MINUTES * 60_000) },
    });

    const link = `${env.CLIENT_URL}/reset-password?token=${token}`;
    try {
      await sendMail({
        to: email,
        subject: 'BuildPro: восстановление пароля',
        text: [
          `Здравствуйте, ${user.firstName}!`,
          '',
          'Чтобы задать новый пароль, перейдите по ссылке:',
          link,
          '',
          `Ссылка действует ${RESET_TTL_MINUTES} минут и может быть использована один раз.`,
          'Если вы не запрашивали восстановление пароля, просто проигнорируйте это письмо.',
        ].join('\n'),
      });
    } catch (err) {
      console.error('Не удалось отправить письмо восстановления пароля:', err.message);
      throw new AppError(503, 'Не удалось отправить письмо. Попробуйте позже.');
    }
  }

  res.json({ message: 'Если этот адрес зарегистрирован, мы отправили на него ссылку для восстановления пароля.' });
}

export async function resetPassword(req, res) {
  const { token, password } = req.valid.body;
  const user = await prisma.user.findUnique({
    where: { passwordResetTokenHash: hashResetToken(token) },
    select: { id: true, passwordResetExpiresAt: true },
  });

  if (!user || !user.passwordResetExpiresAt || user.passwordResetExpiresAt < new Date()) {
    throw AppError.badRequest('Ссылка восстановления недействительна или устарела. Запросите новую.');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(password),
      passwordResetTokenHash: null,
      passwordResetExpiresAt: null,
      tokenVersion: { increment: 1 }, // выход на всех устройствах
    },
  });

  res.json({ message: 'Пароль изменён. Войдите с новым паролем.' });
}

/** Смена пароля из настроек. Остальные сеансы завершаются, текущий получает новый токен. */
export async function changePassword(req, res) {
  const { currentPassword, password } = req.valid.body;
  const { passwordHash } = await prisma.user.findUnique({ where: { id: req.user.id }, select: { passwordHash: true } });

  if (!(await verifyPassword(currentPassword, passwordHash))) {
    throw AppError.badRequest('Текущий пароль указан неверно', [{ field: 'currentPassword', message: 'Неверный пароль' }]);
  }

  await prisma.user.update({
    where: { id: req.user.id },
    data: { passwordHash: await hashPassword(password), tokenVersion: { increment: 1 } },
  });

  const user = await findUserForAuth({ id: req.user.id });
  res.json({ ...authResponse(user), message: 'Пароль изменён' });
}

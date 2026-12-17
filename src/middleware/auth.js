import { AppError } from '../utils/AppError.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { accessDeniedReason, findUserForAuth } from '../services/user.service.js';

function readBearer(req) {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');
  return scheme === 'Bearer' && token ? token : null;
}

/**
 * Требует действительный JWT. Пользователь каждый раз загружается из БД:
 * блокировка, отключение менеджера и смена пароля действуют сразу, а не после истечения токена.
 */
export async function authenticate(req, res, next) {
  const token = readBearer(req);
  if (!token) throw AppError.unauthorized('Войдите в аккаунт, чтобы продолжить');

  const payload = verifyAccessToken(token);
  if (!payload) throw AppError.unauthorized('Сеанс истёк. Войдите снова');

  const user = await findUserForAuth({ id: payload.sub });
  if (!user || user.tokenVersion !== payload.tv) throw AppError.unauthorized('Сеанс истёк. Войдите снова');

  const denied = accessDeniedReason(user);
  if (denied) throw AppError.forbidden(denied, 'ACCOUNT_DISABLED');

  req.user = user;
  next();
}

/** Пропускает только перечисленные роли (используется после authenticate). */
export const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) throw AppError.unauthorized();
    if (!roles.includes(req.user.role)) throw AppError.forbidden('Недостаточно прав для этого действия');
    next();
  };

import crypto from 'node:crypto';
import bcrypt from 'bcrypt';

const COST = 12;

export const hashPassword = (password) => bcrypt.hash(password, COST);

// Хеш-заглушка: сравниваем с ней, когда пользователь не найден, чтобы время ответа
// не выдавало, зарегистрирована ли почта.
const dummyHash = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), COST);

export const verifyPassword = (password, hash) => bcrypt.compare(password, hash ?? dummyHash);

/** Случайный токен для ссылки сброса пароля и его SHA-256 для хранения в БД. */
export function createResetToken() {
  const token = crypto.randomBytes(32).toString('base64url');
  return { token, hash: hashResetToken(token) };
}

export const hashResetToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

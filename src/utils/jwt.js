import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const options = { algorithm: 'HS256', issuer: 'buildpro-api', audience: 'buildpro-web' };

/** JWT содержит только id, роль и версию токена — права всё равно перепроверяются по БД. */
export function signAccessToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, tv: user.tokenVersion }, env.JWT_SECRET, {
    ...options,
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

/** Возвращает payload или null, если токен недействителен/истёк. */
export function verifyAccessToken(token) {
  try {
    return jwt.verify(token, env.JWT_SECRET, { ...options, algorithms: ['HS256'] });
  } catch {
    return null;
  }
}

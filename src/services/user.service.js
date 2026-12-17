import { prisma } from '../config/prisma.js';

/** Поля, нужные для проверки доступа и ответа клиенту. */
export const userAuthSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  phone: true,
  role: true,
  isBlocked: true,
  blockReason: true,
  tokenVersion: true,
  createdAt: true,
  customerProfile: { select: { id: true, city: true, address: true } },
  masterProfile: { select: { id: true, city: true, avatarUrl: true, verificationStatus: true, verificationNote: true } },
  managerProfile: { select: { id: true, position: true, isActive: true } },
};

export const findUserForAuth = (where) => prisma.user.findUnique({ where, select: userAuthSelect });

/**
 * Причина, по которой пользователь не может работать в системе, или null.
 * Проверяется и при входе, и при каждом запросе с токеном.
 */
export function accessDeniedReason(user) {
  if (user.isBlocked) {
    return user.blockReason
      ? `Аккаунт заблокирован администратором. Причина: ${user.blockReason}`
      : 'Аккаунт заблокирован администратором';
  }
  if (user.role === 'MANAGER' && !user.managerProfile?.isActive) {
    return 'Аккаунт менеджера отключён администратором';
  }
  return null;
}

/** Данные пользователя для клиента — без служебных полей. */
export function toPublicUser(user) {
  const profile =
    user.role === 'CUSTOMER'
      ? user.customerProfile
      : user.role === 'MASTER'
        ? user.masterProfile
        : user.role === 'MANAGER'
          ? user.managerProfile
          : null;

  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
    profile: profile ?? null,
  };
}

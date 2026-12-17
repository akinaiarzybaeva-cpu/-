export const ROLE_LABELS = {
  CUSTOMER: 'Заказчик',
  MASTER: 'Мастер',
  MANAGER: 'Менеджер',
  ADMIN: 'Администратор',
};

/** Адрес личного кабинета для каждой роли. */
export const CABINET_PATHS = {
  CUSTOMER: '/customer',
  MASTER: '/master',
  MANAGER: '/manager',
  ADMIN: '/admin',
};

export const cabinetPath = (user) => CABINET_PATHS[user?.role] ?? '/';

export const VERIFICATION_LABELS = {
  PENDING: 'На проверке',
  APPROVED: 'Подтверждён',
  REJECTED: 'Отклонён',
};

/**
 * Безопасный адрес возврата после входа: только пути внутри сайта.
 * «//evil.com» и «https://…» отбрасываются, чтобы ссылку входа нельзя было использовать для перенаправления.
 */
export function safeNextPath(next) {
  if (typeof next !== 'string' || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) {
    return null;
  }
  return next;
}

/** Инициалы для аватара. */
export const initials = (user) => `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase();

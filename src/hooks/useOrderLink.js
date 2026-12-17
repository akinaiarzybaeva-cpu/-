import { useAuth } from './useAuth.js';

/**
 * Адрес для «Оставить заявку»: заказчик сразу попадает в форму, гость — на регистрацию заказчика
 * с возвратом в форму. Мастеру, менеджеру и администратору заявку оставлять не нужно — null.
 * params — предзаполнение формы: { category: slug, master: id }.
 */
export function useOrderLink(params = {}) {
  const { status, user } = useAuth();
  const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
  const form = `/customer/orders/new${query ? `?${query}` : ''}`;
  // Пока вход проверяется, кнопку не показываем: иначе вошедший мастер на мгновение увидел бы ссылку для гостя
  if (status === 'loading') return null;
  if (status === 'authenticated') return user.role === 'CUSTOMER' ? form : null;
  return `/register?role=customer&next=${encodeURIComponent(form)}`;
}

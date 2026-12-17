// Проверка форм на клиенте — для быстрых подсказок. Те же правила повторно проверяет сервер (Zod).

const NAME_RE = /^[A-Za-zА-Яа-яЁёҢңӨөҮү][A-Za-zА-Яа-яЁёҢңӨөҮү\s'-]*$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateName(value, label) {
  const v = value.trim();
  if (!v) return `Укажите ${label}`;
  if (v.length < 2) return 'Минимум 2 символа';
  if (v.length > 50) return 'Максимум 50 символов';
  if (!NAME_RE.test(v)) return 'Используйте только буквы';
  return null;
}

export function validatePhone(value) {
  const v = value.replace(/[\s()-]/g, '');
  if (!v) return 'Укажите номер телефона';
  if (!/^\+?\d{9,15}$/.test(v)) return 'Укажите корректный номер, например +996 555 123 456';
  return null;
}

export function validateEmail(value) {
  const v = value.trim();
  if (!v) return 'Укажите электронную почту';
  if (!EMAIL_RE.test(v)) return 'Укажите корректную электронную почту';
  return null;
}

/** Требования к паролю — показываются списком под полем. */
export const passwordRules = [
  { label: 'Не меньше 8 символов', test: (v) => v.length >= 8 && v.length <= 72 },
  { label: 'Хотя бы одна буква', test: (v) => /\p{L}/u.test(v) },
  { label: 'Хотя бы одна цифра', test: (v) => /\d/.test(v) },
];

export function validatePassword(value) {
  if (!value) return 'Укажите пароль';
  if (value.length > 72) return 'Пароль должен содержать не более 72 символов';
  const failed = passwordRules.find((r) => !r.test(value));
  return failed ? `Пароль не соответствует требованию: ${failed.label.toLowerCase()}` : null;
}

export function validateConfirm(password, confirm) {
  if (!confirm) return 'Повторите пароль';
  return password === confirm ? null : 'Пароли не совпадают';
}

/** Оставляет только непустые ошибки: { field: message }. */
export const compact = (errors) => Object.fromEntries(Object.entries(errors).filter(([, v]) => v));

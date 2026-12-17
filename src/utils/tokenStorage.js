// JWT хранится в localStorage, чтобы вход сохранялся после обновления страницы.
// Сам токен ничего не разрешает на клиенте: все права проверяет сервер при каждом запросе.
const KEY = 'buildpro.token';

export const tokenStorage = {
  get: () => {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  },
  set: (token) => {
    try {
      localStorage.setItem(KEY, token);
    } catch {
      /* приватный режим браузера: вход сохранится только до обновления страницы */
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* нечего очищать */
    }
  },
  key: KEY,
};

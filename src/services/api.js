import axios from 'axios';
import { tokenStorage } from '../utils/tokenStorage.js';

// В разработке — относительный /api (через прокси Vite).
// В production задаётся VITE_API_URL, например https://api.buildpro.example/api
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
});

/** Событие: сервер отклонил токен (истёк, отозван, аккаунт заблокирован). Его слушает AuthProvider. */
export const AUTH_EXPIRED_EVENT = 'buildpro:auth-expired';

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const { response, config } = error;
    const hadToken = Boolean(config?.headers?.Authorization);
    const disabled = response?.status === 403 && response.data?.code === 'ACCOUNT_DISABLED';
    if (hadToken && (response?.status === 401 || disabled)) {
      tokenStorage.clear();
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT, { detail: { message: response.data?.message } }));
    }
    return Promise.reject(error);
  },
);

/** Понятный русский текст ошибки для показа пользователю. */
export function getErrorMessage(error) {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === 'ECONNABORTED') return 'Сервер не отвечает. Попробуйте позже.';
  if (!error?.response) return 'Нет связи с сервером. Проверьте подключение к интернету.';
  return 'Произошла ошибка. Попробуйте ещё раз.';
}

/** Ошибки полей с сервера: { field: message } (первая ошибка каждого поля). */
export function getFieldErrors(error) {
  const result = {};
  for (const { field, message } of error?.response?.data?.errors ?? []) {
    if (field && !result[field]) result[field] = message;
  }
  return result;
}

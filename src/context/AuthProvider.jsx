import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './auth-context.js';
import { AUTH_EXPIRED_EVENT } from '../services/api.js';
import { authService } from '../services/auth.service.js';
import { tokenStorage } from '../utils/tokenStorage.js';

/**
 * Состояние входа:
 *  loading       — токен есть, проверяем его на сервере (GET /auth/me);
 *  authenticated — сервер подтвердил токен, user загружен;
 *  guest         — не вошли;
 *  error         — сервер недоступен, проверить токен не удалось (можно повторить).
 */
export default function AuthProvider({ children }) {
  const [state, setState] = useState(() => ({
    status: tokenStorage.get() ? 'loading' : 'guest',
    user: null,
    notice: null, // сообщение, почему пользователь был разлогинен
    redirect: null, // куда уйти с защищённой страницы после намеренного выхода
  }));
  const [checkKey, setCheckKey] = useState(0);

  // Проверка сохранённого токена при загрузке (и по кнопке «Повторить»)
  useEffect(() => {
    if (!tokenStorage.get()) return;
    let cancelled = false;
    authService
      .me()
      .then((user) => !cancelled && setState({ status: 'authenticated', user, notice: null, redirect: null }))
      .catch((error) => {
        if (cancelled) return;
        // Отклонённый токен (401, заблокированный аккаунт) обрабатывает перехватчик api:
        // очищает токен и шлёт событие. Остальное (нет связи, ошибка сервера) — можно повторить.
        const { status, data } = error.response ?? {};
        if (status === 401 || data?.code === 'ACCOUNT_DISABLED') return;
        setState((s) => ({ ...s, status: 'error' }));
      });
    return () => {
      cancelled = true;
    };
  }, [checkKey]);

  // Сервер отклонил токен в любом запросе → выходим
  useEffect(() => {
    const onExpired = (e) =>
      setState({ status: 'guest', user: null, notice: e.detail?.message ?? null, redirect: null });
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  // Вход/выход в другой вкладке браузера
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== tokenStorage.key) return;
      if (!e.newValue) setState({ status: 'guest', user: null, notice: null, redirect: null });
      else {
        setState((s) => ({ ...s, status: 'loading' }));
        setCheckKey((k) => k + 1);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  /** Сохраняет ответ сервера { token, user } после входа, регистрации или смены пароля. */
  const applySession = useCallback(({ token, user }) => {
    tokenStorage.set(token);
    setState({ status: 'authenticated', user, notice: null, redirect: null });
    return user;
  }, []);

  const login = useCallback(
    (email, password) => authService.login(email, password).then(applySession),
    [applySession],
  );
  const register = useCallback((data) => authService.register(data).then(applySession), [applySession]);

  /**
   * Выход. redirect — куда перейти, если пользователь сейчас на защищённой странице
   * (по умолчанию на главную; переход выполняет RequireAuth, чтобы не было гонки с навигацией).
   */
  const logout = useCallback((redirect = { to: '/' }) => {
    tokenStorage.clear();
    // from — страница, с которой вышли: только там и сработает переход
    setState({ status: 'guest', user: null, notice: null, redirect: { ...redirect, from: window.location.pathname } });
  }, []);

  const retry = useCallback(() => {
    setState((s) => ({ ...s, status: 'loading' }));
    setCheckKey((k) => k + 1);
  }, []);

  /** Обновить данные пользователя в интерфейсе (после изменения профиля, аватара). */
  const setUser = useCallback((user) => setState((s) => ({ ...s, user })), []);
  const refreshUser = useCallback(() => authService.me().then(setUser), [setUser]);

  const clearNotice = useCallback(() => setState((s) => ({ ...s, notice: null })), []);

  const value = useMemo(
    () => ({ ...state, login, register, logout, applySession, retry, clearNotice, setUser, refreshUser }),
    [state, login, register, logout, applySession, retry, clearNotice, setUser, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

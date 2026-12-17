import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { CABINET_PATHS, cabinetPath, safeNextPath } from '../../utils/roles.js';
import { ErrorState, Spinner } from '../ui/States.jsx';
import ForbiddenPage from '../../pages/ForbiddenPage.jsx';

function SessionPending() {
  const { status, retry } = useAuth();
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-surface px-4 pt-18">
      {status === 'error' ? (
        <ErrorState message="Не удалось связаться с сервером, чтобы проверить вход." onRetry={retry} />
      ) : (
        <Spinner label="Проверяем вход…" />
      )}
    </div>
  );
}

/**
 * Пускает только вошедших пользователей (и только с указанными ролями).
 * Это удобство интерфейса: настоящая проверка прав выполняется сервером на каждом запросе.
 */
export function RequireAuth({ roles }) {
  const { status, user, redirect } = useAuth();
  const location = useLocation();

  if (status === 'loading' || status === 'error') return <SessionPending />;
  if (status !== 'authenticated') {
    // Намеренный выход — туда, куда попросили; истёкший сеанс — на вход с возвратом
    if (redirect?.from === location.pathname) return <Navigate to={redirect.to} state={redirect.state} replace />;
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if (roles && !roles.includes(user.role)) return <ForbiddenPage />;
  return <Outlet />;
}

/**
 * Страницы входа и регистрации: вошедшего пользователя отправляем на ?next (если это адрес сайта)
 * или в его кабинет. Так же срабатывает переход сразу после успешного входа.
 */
export function GuestOnly() {
  const { status, user } = useAuth();
  const [params] = useSearchParams();
  if (status === 'loading') return <SessionPending />;
  if (status === 'authenticated') {
    // Адрес возврата из кабинета другой роли (например, форма заявки после регистрации мастером) игнорируем
    const next = safeNextPath(params.get('next'));
    const foreign = next && Object.entries(CABINET_PATHS).some(([r, p]) => r !== user.role && (next === p || next.startsWith(`${p}/`)));
    return <Navigate to={next && !foreign ? next : cabinetPath(user)} replace />;
  }
  return <Outlet />;
}

/** /account → кабинет текущей роли. */
export function CabinetRedirect() {
  const { user } = useAuth();
  return <Navigate to={cabinetPath(user)} replace />;
}

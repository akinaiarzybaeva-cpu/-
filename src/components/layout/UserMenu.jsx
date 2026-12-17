import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, LayoutDashboard, LogOut } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { cabinetPath, initials, ROLE_LABELS } from '../../utils/roles.js';

/** Аватар вошедшего пользователя с выпадающим меню (кабинет, выход). */
export default function UserMenu() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const ref = useRef(null);
  // Меню привязано к текущему адресу и закрывается при переходе
  const [openKey, setOpenKey] = useState(null);
  const open = openKey === location.key;
  const close = () => setOpenKey(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => !ref.current?.contains(e.target) && setOpenKey(null);
    const onKey = (e) => e.key === 'Escape' && setOpenKey(null);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const signOut = () => {
    close();
    logout(); // с защищённой страницы RequireAuth переведёт на главную
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpenKey(open ? null : location.key)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Меню аккаунта"
        className="flex h-10 items-center gap-2 rounded-xl pr-2 pl-1 text-white/90 transition hover:bg-white/10"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-sm font-extrabold text-navy">
          {initials(user)}
        </span>
        <span className="hidden max-w-32 truncate text-[15px] font-semibold sm:block">{user.firstName}</span>
        <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl bg-white py-2 shadow-2xl ring-1 shadow-navy/20 ring-navy/5"
        >
          <div className="border-b border-navy/10 px-4 pt-1 pb-3">
            <p className="truncate font-bold text-navy">
              {user.firstName} {user.lastName}
            </p>
            <p className="truncate text-sm text-ink/55">{user.email}</p>
            <span className="mt-2 inline-block rounded-full bg-accent/15 px-2 py-0.5 text-xs font-bold text-accent-dark">
              {ROLE_LABELS[user.role]}
            </span>
          </div>
          <Link
            role="menuitem"
            to={cabinetPath(user)}
            className="flex items-center gap-3 px-4 py-2.5 font-semibold text-navy hover:bg-surface"
          >
            <LayoutDashboard size={18} /> Личный кабинет
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={signOut}
            className="flex w-full items-center gap-3 px-4 py-2.5 font-semibold text-red-600 hover:bg-red-50"
          >
            <LogOut size={18} /> Выйти
          </button>
        </div>
      )}
    </div>
  );
}

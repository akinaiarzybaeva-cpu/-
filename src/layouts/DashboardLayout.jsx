import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ArrowUpRight, LogOut, Menu, X } from 'lucide-react';
import Logo from '../components/ui/Logo.jsx';
import ScrollManager from '../components/layout/ScrollManager.jsx';
import { Avatar } from '../components/dashboard/ui.jsx';
import { cabinetNav } from '../components/dashboard/cabinetNav.js';
import { useAuth } from '../hooks/useAuth.js';
import { ROLE_LABELS } from '../utils/roles.js';

function Sidebar({ user, logout }) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5">
        <Logo />
      </div>
      <p className="px-5 text-xs font-bold tracking-widest text-white/40 uppercase">Кабинет · {ROLE_LABELS[user.role]}</p>
      <nav className="mt-3 flex-1 space-y-1 overflow-y-auto px-3" aria-label="Меню кабинета">
        {cabinetNav[user.role].map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold transition ${
                isActive ? 'bg-accent text-navy' : 'text-white/75 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <Icon size={19} /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 border-t border-white/10 p-3">
        <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white/60 hover:bg-white/5 hover:text-white">
          <ArrowUpRight size={18} /> Перейти на сайт
        </Link>
        <div className="flex items-center gap-3 rounded-xl px-3 py-2">
          <Avatar firstName={user.firstName} lastName={user.lastName} src={user.profile?.avatarUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white">
              {user.firstName} {user.lastName}
            </p>
            <p className="truncate text-xs text-white/50">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            title="Выйти"
            aria-label="Выйти"
            className="rounded-lg p-2 text-white/60 transition hover:bg-red-500/15 hover:text-red-300"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

/** Каркас личного кабинета: боковое меню (на телефоне — выезжающее) и содержимое раздела. */
export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  // Меню на телефоне привязано к адресу: закрывается при переходе
  const [openKey, setOpenKey] = useState(null);
  const open = openKey === location.key;

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <div className="min-h-screen bg-surface">
      <ScrollManager />
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-68 bg-navy lg:block">
        <Sidebar user={user} logout={logout} />
      </aside>

      {/* Верхняя панель на телефоне */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between bg-navy px-4 lg:hidden">
        <Logo />
        <button
          type="button"
          onClick={() => setOpenKey(open ? null : location.key)}
          aria-label={open ? 'Закрыть меню' : 'Открыть меню кабинета'}
          aria-expanded={open}
          className="rounded-xl p-2 text-white hover:bg-white/10"
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy/60" onClick={() => setOpenKey(null)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-navy shadow-2xl">
            <Sidebar user={user} logout={logout} />
          </aside>
        </div>
      )}

      <main className="px-4 py-6 sm:px-6 lg:ml-68 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

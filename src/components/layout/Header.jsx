import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, LogIn, LogOut, Menu, X } from 'lucide-react';
import Container from '../ui/Container.jsx';
import Logo from '../ui/Logo.jsx';
import Button from '../ui/Button.jsx';
import UserMenu from './UserMenu.jsx';
import { mainNav } from './navigation.js';
import { useAuth } from '../../hooks/useAuth.js';
import { cabinetPath } from '../../utils/roles.js';

function isActive(item, location) {
  const [path, hash] = item.to.split('#');
  if (hash) return location.pathname === '/' && location.hash === `#${hash}`;
  if (path === '/') return location.pathname === '/' && !location.hash;
  return location.pathname.startsWith(path);
}

export default function Header() {
  const location = useLocation();
  const { status, user, logout } = useAuth();
  const authed = status === 'authenticated';
  const [scrolled, setScrolled] = useState(() => window.scrollY > 24);
  // Меню «привязано» к текущему адресу: при переходе на другую страницу или якорь оно закрывается само
  const [menuKey, setMenuKey] = useState(null);
  const menuOpen = menuKey === location.key;
  const toggleMenu = () => setMenuKey(menuOpen ? null : location.key);
  // На главной шапка прозрачная поверх баннера, пока страница не прокручена
  const transparent = location.pathname === '/' && !scrolled && !menuOpen;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Блокируем прокрутку страницы под открытым мобильным меню
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        transparent ? 'bg-transparent' : 'bg-navy/95 shadow-lg shadow-black/10 backdrop-blur-md'
      }`}
    >
      <Container className="flex h-18 items-center justify-between gap-4">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Главное меню">
          {mainNav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`relative rounded-lg px-3 py-2 text-[15px] font-semibold transition-colors ${
                isActive(item, location) ? 'text-accent' : 'text-white/80 hover:text-white'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {authed && <UserMenu />}
          {/* Пока проверяется сохранённый вход, кнопки не показываем, чтобы не мигали */}
          {(status === 'guest' || status === 'error') && (
            <>
              <Link
                to="/login"
                className="hidden h-10 items-center gap-2 rounded-xl px-3 text-[15px] font-semibold text-white/90 transition hover:bg-white/10 hover:text-white sm:flex"
              >
                <LogIn size={18} /> Войти
              </Link>
              {/* Обёртка: у Button свой display (inline-flex), поэтому скрываем контейнер */}
              <span className="hidden sm:block">
                <Button to="/register" size="sm" className="h-10">
                  Регистрация
                </Button>
              </span>
            </>
          )}
          <button
            type="button"
            onClick={toggleMenu}
            aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
            aria-expanded={menuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-white transition hover:bg-white/10 lg:hidden"
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </Container>

      {/* Мобильное меню */}
      <div
        className={`overflow-y-auto bg-navy transition-[max-height] duration-300 lg:hidden ${
          menuOpen ? 'max-h-[calc(100dvh-4.5rem)] border-t border-white/10' : 'max-h-0'
        }`}
      >
        <Container className="py-4">
          <nav className="flex flex-col" aria-label="Мобильное меню">
            {mainNav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`rounded-xl px-4 py-3.5 text-base font-semibold ${
                  isActive(item, location) ? 'bg-white/5 text-accent' : 'text-white/85 hover:bg-white/5'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
            {authed ? (
              <>
                <Button to={cabinetPath(user)} size="lg">
                  <LayoutDashboard size={18} /> Кабинет
                </Button>
                <Button variant="outline" size="lg" onClick={() => logout()}>
                  <LogOut size={18} /> Выйти
                </Button>
              </>
            ) : (
              <>
                <Button to="/login" variant="outline" size="lg">
                  Войти
                </Button>
                <Button to="/register" size="lg">
                  Регистрация
                </Button>
              </>
            )}
          </div>
        </Container>
      </div>
    </header>
  );
}

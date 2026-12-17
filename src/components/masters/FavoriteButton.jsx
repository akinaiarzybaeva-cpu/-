import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Heart, LoaderCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { customerService } from '../../services/cabinet.service.js';
import { getErrorMessage } from '../../services/api.js';

/**
 * «В избранное» на карточке мастера. Гостя отправляет на вход, у других ролей не показывается.
 * active/onChange — состояние хранит родитель (список id избранных).
 */
export default function FavoriteButton({ masterId, active, onChange, variant = 'icon' }) {
  const { status, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);

  if (status === 'authenticated' && user.role !== 'CUSTOMER') return null;

  async function toggle(e) {
    e.preventDefault();
    e.stopPropagation();
    if (status !== 'authenticated') {
      navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    setBusy(true);
    try {
      if (active) await customerService.removeFavorite(masterId);
      else await customerService.addFavorite(masterId);
      onChange(!active);
    } catch (err) {
      window.alert(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const label = active ? 'Убрать из избранного' : 'Добавить в избранное';
  const icon = busy ? <LoaderCircle size={18} className="animate-spin" /> : <Heart size={18} className={active ? 'fill-red-500 text-red-500' : ''} />;

  if (variant === 'button') {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={active}
        className="inline-flex h-11 items-center gap-2 rounded-xl border border-navy/15 bg-white px-5 font-bold text-navy transition hover:border-navy/40 disabled:opacity-60"
      >
        {icon} {active ? 'В избранном' : 'В избранное'}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className="relative z-10 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-ink/50 ring-1 ring-navy/10 transition hover:text-red-500 disabled:opacity-60"
    >
      {icon}
    </button>
  );
}

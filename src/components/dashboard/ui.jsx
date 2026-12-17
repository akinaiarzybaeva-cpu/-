import { useEffect, useId, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

/** Заголовок страницы кабинета с необязательными действиями справа. */
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-extrabold text-navy sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-ink/60">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Белая карточка-раздел. */
export function Panel({ title, actions, children, className = '' }) {
  return (
    <section className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-navy/5 sm:p-6 ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="text-lg font-extrabold text-navy">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

/** Плитка с числом. to — ссылка на раздел. */
export function StatCard({ icon: Icon, label, value, hint, to, accent = false }) {
  const body = (
    <>
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
          accent ? 'bg-accent text-navy' : 'bg-surface text-navy/70'
        }`}
      >
        <Icon size={22} />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-ink/60">{label}</p>
        <p className="text-2xl font-extrabold text-navy">{value ?? '—'}</p>
        {hint && <p className="text-xs text-ink/50">{hint}</p>}
      </div>
    </>
  );
  const cls = 'flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-navy/5';
  return to ? (
    <Link to={to} className={`${cls} transition hover:ring-accent/50`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

const badgeTones = {
  gray: 'bg-navy/5 text-ink/70',
  green: 'bg-success/10 text-success',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-red-50 text-red-600',
  accent: 'bg-accent/15 text-accent-dark',
  navy: 'bg-navy text-white',
};

export function Badge({ tone = 'gray', children }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${badgeTones[tone]}`}>
      {children}
    </span>
  );
}

/** Вкладки-фильтры: items = [{ value, label, count? }]. */
export function Tabs({ items, value, onChange }) {
  return (
    <div className="mb-5 flex flex-wrap gap-2" role="tablist">
      {items.map((t) => (
        <button
          key={t.value}
          type="button"
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
            value === t.value ? 'bg-navy text-white' : 'bg-white text-ink/70 ring-1 ring-navy/10 hover:ring-navy/25'
          }`}
        >
          {t.label}
          {t.count != null && <span className={`ml-2 ${value === t.value ? 'text-accent' : 'text-ink/40'}`}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  const btn =
    'flex h-10 w-10 items-center justify-center rounded-xl bg-white ring-1 ring-navy/10 transition hover:ring-navy/30 disabled:opacity-40';
  return (
    <nav className="mt-6 flex items-center justify-center gap-3" aria-label="Страницы">
      <button type="button" className={btn} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Предыдущая страница">
        <ChevronLeft size={18} />
      </button>
      <span className="text-sm font-semibold text-ink/70">
        {page} из {pages}
      </span>
      <button type="button" className={btn} disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Следующая страница">
        <ChevronRight size={18} />
      </button>
    </nav>
  );
}

export const inputClass =
  'h-12 w-full rounded-xl border border-navy/15 bg-white px-4 text-base text-ink outline-none transition placeholder:text-ink/35 focus:border-accent focus:ring-4 focus:ring-accent/15';

/** Выпадающий список с подписью. */
export function SelectField({ label, error, children, className = '', ...props }) {
  const id = useId();
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-navy">
          {label}
        </label>
      )}
      <select id={id} className={`${inputClass} ${error ? 'border-red-400' : ''}`} aria-invalid={!!error} {...props}>
        {children}
      </select>
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </div>
  );
}

/** Переключатель (вкл/выкл). */
export function Toggle({ checked, onChange, label, description, disabled }) {
  return (
    <label className={`flex items-start gap-3 ${disabled ? 'opacity-60' : 'cursor-pointer'}`}>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="h-6 w-11 rounded-full bg-navy/20 transition peer-checked:bg-success peer-focus-visible:ring-4 peer-focus-visible:ring-accent/30" />
        <span className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
      <span>
        <span className="block font-semibold text-navy">{label}</span>
        {description && <span className="block text-sm text-ink/60">{description}</span>}
      </span>
    </label>
  );
}

/** Модальное окно. Закрывается по Esc и по клику на фон. */
export function Dialog({ open, title, onClose, children }) {
  const ref = useRef(null);
  // Последний onClose без перезапуска эффекта: иначе фокус прыгал бы на первое поле при каждой отрисовке
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', onKey);
    ref.current?.querySelector('input, textarea, select')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-navy/60 p-4 backdrop-blur-sm sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-xl font-extrabold text-navy">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Закрыть" className="rounded-lg p-1 text-ink/50 hover:bg-surface hover:text-navy">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Аватар: фото или инициалы. */
export function Avatar({ src, firstName, lastName, size = 'md' }) {
  const sizes = { sm: 'h-10 w-10 text-sm rounded-xl', md: 'h-14 w-14 text-lg rounded-2xl', lg: 'h-24 w-24 text-3xl rounded-3xl' };
  return src ? (
    <img src={src} alt="" className={`${sizes[size]} shrink-0 object-cover`} />
  ) : (
    <span className={`${sizes[size]} flex shrink-0 items-center justify-center bg-navy font-extrabold text-accent`}>
      {`${firstName?.[0] ?? ''}${lastName?.[0] ?? ''}`.toUpperCase()}
    </span>
  );
}

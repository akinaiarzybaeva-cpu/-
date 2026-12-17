import { Link } from 'react-router-dom';
import { Check, ChevronRight, Images, MapPin, X } from 'lucide-react';
import { Badge } from '../dashboard/ui.jsx';
import { ORDER_STAGES, ORDER_STATUSES, formatDateTime, statusLabel } from '../../utils/orders.js';
import { formatDate, formatMoney } from '../../utils/format.js';

export function OrderStatusBadge({ status }) {
  return <Badge tone={ORDER_STATUSES[status]?.tone ?? 'gray'}>{statusLabel(status)}</Badge>;
}

/** Полоса этапов: пройденные, текущий, впереди. Для отменённого заказа — отдельная плашка. */
export function StageProgress({ status }) {
  if (status === 'CANCELLED') {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
        <X size={18} /> Заказ отменён
      </div>
    );
  }
  const current = ORDER_STAGES.findIndex((s) => s.statuses.includes(status));
  return (
    <ol className="grid grid-cols-5 gap-1.5 sm:gap-2" aria-label="Этапы заказа">
      {ORDER_STAGES.map((stage, i) => {
        const done = i < current || status === 'COMPLETED';
        const active = i === current && status !== 'COMPLETED';
        return (
          <li key={stage.label} aria-current={active ? 'step' : undefined}>
            <div className={`h-1.5 rounded-full ${done ? 'bg-success' : active ? 'bg-accent' : 'bg-navy/10'}`} />
            <p className={`mt-2 hidden text-xs font-bold sm:block ${done ? 'text-success' : active ? 'text-navy' : 'text-ink/40'}`}>
              {done && <Check size={12} className="mr-0.5 inline" />}
              {stage.label}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

/** История изменений заказа: кто, когда, что и с каким комментарием. */
export function OrderTimeline({ history }) {
  if (!history?.length) return <p className="text-sm text-ink/55">История появится после первых изменений.</p>;
  return (
    <ol className="relative space-y-5 border-l-2 border-navy/10 pl-5">
      {[...history].reverse().map((h) => (
        <li key={h.id} className="relative">
          <span className="absolute top-1 -left-[27px] h-3 w-3 rounded-full border-2 border-white bg-accent ring-2 ring-accent/30" />
          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={h.toStatus} />
            <span className="text-xs text-ink/50">{formatDateTime(h.createdAt)}</span>
          </div>
          {h.comment && <p className="mt-1.5 text-sm text-ink/80">{h.comment}</p>}
          <p className="mt-1 text-xs text-ink/50">
            {h.actor.roleLabel}
            {h.actor.name ? ` · ${h.actor.name}` : ''}
          </p>
        </li>
      ))}
    </ol>
  );
}

/** Строка списка заказов. Ссылка растянута на всю карточку. */
export function OrderListItem({ order, to, showCustomer = false, showMaster = false }) {
  return (
    <li className="relative flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5 transition hover:ring-accent/50 sm:flex-row sm:items-center sm:p-5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-ink/45">№{order.number}</span>
          <OrderStatusBadge status={order.status} />
        </div>
        <Link to={to} className="mt-1.5 block truncate text-lg font-extrabold text-navy after:absolute after:inset-0">
          {order.title}
        </Link>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink/60">
          <span>{order.category.name}</span>
          <span className="inline-flex items-center gap-1">
            <MapPin size={14} /> {order.city}
          </span>
          {order.photos > 0 && (
            <span className="inline-flex items-center gap-1">
              <Images size={14} /> {order.photos}
            </span>
          )}
          <span>от {formatDate(order.createdAt)}</span>
        </p>
        {(showCustomer || showMaster) && (
          <p className="mt-1 text-sm text-ink/60">
            {showCustomer && order.customer && <>Заказчик: {order.customer.name} · </>}
            {showMaster && <>Мастер: {order.master?.name ?? 'не назначен'}</>}
            {showCustomer && <> · Менеджер: {order.manager ?? 'не назначен'}</>}
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <div className="text-left sm:text-right">
          {order.price != null ? (
            <>
              <p className="text-xs text-ink/50">Стоимость</p>
              <p className="font-extrabold text-navy">{formatMoney(order.price)}</p>
            </>
          ) : order.budget != null ? (
            <>
              <p className="text-xs text-ink/50">Бюджет</p>
              <p className="font-bold text-ink/70">{formatMoney(order.budget)}</p>
            </>
          ) : null}
        </div>
        <ChevronRight size={20} className="shrink-0 text-ink/30" />
      </div>
    </li>
  );
}

/** Фото заявки: открываются в полном размере в новой вкладке. */
export function PhotoGrid({ photos }) {
  if (!photos?.length) return null;
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {photos.map((p, i) => (
        <a key={p.id} href={p.url} target="_blank" rel="noreferrer" className="group block overflow-hidden rounded-xl">
          <img src={p.url} alt={`Фото ${i + 1}`} loading="lazy" className="aspect-square w-full object-cover transition group-hover:scale-105" />
        </a>
      ))}
    </div>
  );
}

/** Пара «подпись — значение» для карточки заказа. */
export function Field({ label, children }) {
  if (children == null || children === '' || children === false) return null;
  return (
    <div>
      <dt className="text-sm text-ink/55">{label}</dt>
      <dd className="mt-0.5 font-semibold break-words text-navy">{children}</dd>
    </div>
  );
}

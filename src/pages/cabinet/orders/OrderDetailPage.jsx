import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, Star } from 'lucide-react';
import { Avatar, Badge, PageHeader, Panel } from '../../../components/dashboard/ui.jsx';
import OrderActions from '../../../components/orders/OrderActions.jsx';
import { Field, OrderStatusBadge, OrderTimeline, PhotoGrid, StageProgress } from '../../../components/orders/OrderParts.jsx';
import Alert from '../../../components/ui/Alert.jsx';
import { ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { orderService } from '../../../services/order.service.js';
import { formatDate, formatMoney } from '../../../utils/format.js';
import { ORDERS_BASE, formatDateTime, formatDay, statusHint } from '../../../utils/orders.js';

const OFFER_LABELS = {
  PENDING: { label: 'Ждёт ответа', tone: 'amber' },
  ACCEPTED: { label: 'Принято', tone: 'green' },
  DECLINED: { label: 'Отказ', tone: 'red' },
  WITHDRAWN: { label: 'Отозвано', tone: 'gray' },
};

function ContactLine({ phone, email }) {
  return (
    <div className="mt-1 space-y-0.5 text-sm">
      {phone && (
        <a href={`tel:${phone}`} className="flex items-center gap-1.5 font-semibold text-accent-dark hover:underline">
          <Phone size={14} /> {phone}
        </a>
      )}
      {email && (
        <a href={`mailto:${email}`} className="flex items-center gap-1.5 break-all text-ink/70 hover:underline">
          <Mail size={14} /> {email}
        </a>
      )}
    </div>
  );
}

function Person({ title, children }) {
  return (
    <div className="border-b border-navy/5 pb-4 last:border-0 last:pb-0">
      <p className="text-xs font-bold tracking-wide text-ink/45 uppercase">{title}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

/** Участники заказа. Заказчик и мастер не видят контакты друг друга — связь только через менеджера. */
function People({ order, role }) {
  const staff = role === 'MANAGER' || role === 'ADMIN';
  const base = role === 'ADMIN' ? '/admin' : '/manager';
  return (
    <Panel title="Участники">
      <div className="space-y-4">
        {role !== 'CUSTOMER' && order.customer && (
          <Person title="Заказчик">
            <p className="font-bold text-navy">{order.customer.name}</p>
            {staff ? <ContactLine phone={order.customer.phone} email={order.customer.email} /> : <p className="text-sm text-ink/55">Связь с заказчиком — через менеджера.</p>}
          </Person>
        )}
        <Person title="Менеджер">
          {order.manager ? (
            <>
              <p className="font-bold text-navy">{order.manager.name}</p>
              <ContactLine phone={order.manager.phone} email={order.manager.email} />
            </>
          ) : (
            <p className="text-sm text-ink/60">Ещё не назначен</p>
          )}
        </Person>
        {role !== 'MASTER' && (
          <Person title="Мастер">
            {order.master ? (
              <div className="flex items-start gap-3">
                <Avatar src={order.master.avatarUrl} firstName={order.master.name.split(' ')[0]} lastName={order.master.name.split(' ')[1]} size="sm" />
                <div className="min-w-0">
                  <Link to={staff ? `${base}/masters/${order.master.id}` : `/masters/${order.master.id}`} className="font-bold text-navy hover:text-accent-dark">
                    {order.master.name}
                  </Link>
                  <p className="flex items-center gap-1 text-sm text-ink/60">
                    <Star size={13} className="fill-accent text-accent" /> {order.master.rating.toFixed(1)} · выполнено {order.master.completedCount}
                  </p>
                  {staff ? <ContactLine phone={order.master.phone} email={order.master.email} /> : <p className="text-sm text-ink/55">Вопросы мастеру передаёт менеджер.</p>}
                </div>
              </div>
            ) : (
              <p className="text-sm text-ink/60">Подбирается менеджером</p>
            )}
          </Person>
        )}
      </div>
    </Panel>
  );
}

function Terms({ order, role }) {
  const a = order.agreed;
  if (!a) return null;
  const f = order.finance;
  return (
    <Panel title="Согласованные условия">
      <dl className="grid gap-4 sm:grid-cols-3">
        <Field label="Стоимость работ">{formatMoney(a.price)}</Field>
        <Field label="Начало">{formatDay(a.startDate)}</Field>
        <Field label="Окончание">{formatDay(a.endDate)}</Field>
      </dl>
      {a.terms && <p className="mt-4 whitespace-pre-line text-ink/80">{a.terms}</p>}
      <p className="mt-4 text-sm text-ink/55">
        {a.customerConfirmedAt ? `Заказчик подтвердил условия ${formatDateTime(a.customerConfirmedAt)}` : 'Заказчик ещё не подтвердил условия'}
      </p>
      {f && role !== 'CUSTOMER' && (
        <dl className="mt-4 grid gap-4 rounded-xl bg-surface p-4 sm:grid-cols-3">
          <Field label="Комиссия платформы">{`${f.commissionRate}% · ${formatMoney(f.commissionAmount)}`}</Field>
          <Field label={role === 'MASTER' ? 'Ваша выплата' : 'Выплата мастеру'}>{formatMoney(f.masterPayout)}</Field>
          <Field label="Оплата">Не оплачено</Field>
        </dl>
      )}
    </Panel>
  );
}

function Offers({ order }) {
  if (!order.assignments?.length) return null;
  return (
    <Panel title="Предложения мастерам">
      <ul className="space-y-3">
        {order.assignments.map((a) => (
          <li key={a.id} className="rounded-xl bg-surface p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-navy">{a.master.name}</span>
              <Badge tone={OFFER_LABELS[a.status].tone}>{OFFER_LABELS[a.status].label}</Badge>
            </div>
            <p className="mt-1 text-ink/60">
              {formatDateTime(a.createdAt)}
              {a.proposedPrice != null && ` · ${formatMoney(a.proposedPrice)}`}
            </p>
            {a.message && <p className="mt-1 text-ink/75">«{a.message}»</p>}
            {a.declineReason && <p className="mt-1 text-red-600">Причина отказа: {a.declineReason}</p>}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const role = user.role;
  const location = useLocation();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(() => orderService.get(id), [id]);
  const [override, setOverride] = useState(null);
  const [message, setMessage] = useState(location.state?.message ?? null);
  const order = override?.id === id ? override : data;
  useDocumentTitle(order ? `Заказ №${order.number}` : 'Заказ');

  const list = ORDERS_BASE[role];
  if (loading && !override) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!order) return null;

  function onDone(result) {
    if (!result.order) {
      // Заказ стал недоступен (например, мастер отказался от предложения)
      navigate(role === 'MASTER' ? '/master/offers' : list, { state: { message: result.message } });
      return;
    }
    setOverride(result.order);
    setMessage(result.message);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const offerOnly = role === 'MASTER' && order.offer;
  const hint = statusHint(role, order.status);

  return (
    <>
      <Link to={offerOnly ? '/master/offers' : list} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink/60 hover:text-navy">
        <ArrowLeft size={16} /> {offerOnly ? 'К предложениям' : 'К списку заказов'}
      </Link>
      <PageHeader
        title={order.title}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <span>Заказ №{order.number} от {formatDate(order.createdAt)}</span>
            <OrderStatusBadge status={order.status} />
          </span>
        }
      />

      <div className="mb-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-navy/5">
        <StageProgress status={order.status} />
        {hint && <p className="mt-4 text-sm text-ink/70">{hint}</p>}
        {order.cancelReason && <p className="mt-2 text-sm text-red-600">Причина: {order.cancelReason}</p>}
      </div>
      {message && (
        <Alert type="success" className="mb-6">
          {message}
        </Alert>
      )}

      {/* На телефоне действия идут первыми, на широком экране — справа над участниками */}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        {order.actions.length > 0 && (
          <Panel title="Действия" className="lg:col-start-2 lg:row-start-1">
            <OrderActions order={order} onDone={onDone} base={role === 'ADMIN' ? '/admin' : '/manager'} />
          </Panel>
        )}
        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          {offerOnly && (
            <Panel title="Предложение от менеджера" className="ring-2 ring-accent/40">
              {order.offer.message && <p className="whitespace-pre-line text-ink/80">«{order.offer.message}»</p>}
              <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                <Field label="Предварительная цена">{order.offer.proposedPrice != null && formatMoney(order.offer.proposedPrice)}</Field>
                <Field label="Отправлено">{formatDateTime(order.offer.createdAt)}</Field>
              </dl>
              <p className="mt-3 text-sm text-ink/55">Точный адрес объекта откроется после принятия заказа. Окончательные стоимость и сроки согласует менеджер.</p>
            </Panel>
          )}
          <Panel title="Заявка">
            <p className="whitespace-pre-line text-ink/80">{order.description}</p>
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Вид работ">{order.category.name}</Field>
              <Field label="Город">{order.city}</Field>
              <Field label="Адрес объекта">{order.address ?? (offerOnly ? 'Откроется после принятия заказа' : null)}</Field>
              <Field label="Бюджет заказчика">{order.budget != null && formatMoney(order.budget)}</Field>
              <Field label="Желаемая дата начала">{order.desiredStartDate && formatDay(order.desiredStartDate)}</Field>
            </dl>
            {order.comments && (
              <div className="mt-4">
                <p className="text-sm text-ink/55">Комментарий</p>
                <p className="mt-0.5 whitespace-pre-line text-ink/80">{order.comments}</p>
              </div>
            )}
            {order.photos.length > 0 && (
              <div className="mt-5">
                <PhotoGrid photos={order.photos} />
              </div>
            )}
          </Panel>
          <Terms order={order} role={role} />
          <Offers order={order} />
        </div>

        <aside className="space-y-6 lg:col-start-2">
          {!offerOnly && <People order={order} role={role} />}
          {!offerOnly && (
            <Panel title="История заказа">
              <OrderTimeline history={order.history} />
            </Panel>
          )}
        </aside>
      </div>
    </>
  );
}

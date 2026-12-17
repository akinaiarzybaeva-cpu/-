import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ClipboardList, Plus, Search, X } from 'lucide-react';
import { PageHeader, Pagination, Tabs, inputClass } from '../../../components/dashboard/ui.jsx';
import { OrderListItem } from '../../../components/orders/OrderParts.jsx';
import Button from '../../../components/ui/Button.jsx';
import { EmptyState, ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { orderService } from '../../../services/order.service.js';
import { ORDERS_BASE, ORDER_STATUSES, statusLabel } from '../../../utils/orders.js';

const GROUPS = [
  { value: 'active', label: 'Активные' },
  { value: 'completed', label: 'Завершённые' },
  { value: 'cancelled', label: 'Отменённые' },
  { value: 'all', label: 'Все' },
];

const TEXT = {
  CUSTOMER: { title: 'Мои заказы', subtitle: 'Заявки и заказы на работы. Откройте заказ, чтобы увидеть статус и историю.' },
  MASTER: { title: 'Мои заказы', subtitle: 'Заказы, которые вы приняли. Новые предложения — в разделе «Предложения».' },
  MANAGER: { title: 'Заказы', subtitle: 'Ваши заказы и новые заявки, которые ещё никто не взял.' },
  ADMIN: { title: 'Все заказы', subtitle: 'Заказы всех менеджеров. Заявки без менеджера можно передать менеджеру.' },
};

const EMPTY = {
  CUSTOMER: 'Здесь появятся ваши заявки. Опишите задачу — менеджер подберёт мастера.',
  MASTER: 'Когда вы примете предложение менеджера, заказ появится здесь.',
  MANAGER: 'Возьмите новую заявку из очереди — она появится в ваших заказах.',
  ADMIN: 'Заказов по этому фильтру нет.',
};

export default function OrdersListPage() {
  const { user } = useAuth();
  const role = user.role;
  const staff = role === 'MANAGER' || role === 'ADMIN';
  useDocumentTitle(TEXT[role].title);
  const [params, setParams] = useSearchParams();
  const scope = params.get('scope') ?? 'mine';
  const group = params.get('group') ?? (scope === 'queue' ? 'all' : 'active');
  const page = Number(params.get('page')) || 1;
  const q = params.get('q') ?? '';
  const status = ORDER_STATUSES[params.get('status')] ? params.get('status') : null;
  const [search, setSearch] = useState(q);

  const { data, loading, error, reload } = useAsync(
    () =>
      orderService.list({
        group: status || group === 'all' ? undefined : group,
        status: status ?? undefined,
        scope: staff && scope !== 'mine' ? scope : undefined,
        q: q || undefined,
        page,
      }),
    [group, scope, q, page, status],
  );

  const set = (patch) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!('page' in patch)) next.delete('page');
    setParams(next);
  };

  const scopes =
    role === 'MANAGER'
      ? [
          { value: 'mine', label: 'Мои заказы' },
          { value: 'queue', label: 'Новые заявки без менеджера' },
        ]
      : role === 'ADMIN'
        ? [
            { value: 'mine', label: 'Все заказы' },
            { value: 'unassigned', label: 'Без менеджера' },
          ]
        : null;

  return (
    <>
      <PageHeader
        title={TEXT[role].title}
        subtitle={TEXT[role].subtitle}
        actions={
          role === 'CUSTOMER' && (
            <Button to="/customer/orders/new">
              <Plus size={18} /> Новая заявка
            </Button>
          )
        }
      />

      {scopes && <Tabs items={scopes} value={scope} onChange={(v) => set({ scope: v === 'mine' ? null : v, group: null })} />}

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        {status && (
          <button
            type="button"
            onClick={() => set({ status: null })}
            className="inline-flex items-center gap-2 self-start rounded-lg bg-navy px-3 py-1.5 text-sm font-semibold text-white"
          >
            Статус: {statusLabel(status)} <X size={14} />
          </button>
        )}
        {scope !== 'queue' && !status && (
          <div className="flex flex-wrap gap-2">
            {GROUPS.map((g) => (
              <button
                key={g.value}
                type="button"
                onClick={() => set({ group: g.value === 'active' ? null : g.value })}
                aria-pressed={group === g.value}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                  group === g.value ? 'bg-accent text-navy' : 'text-ink/65 hover:bg-white'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        )}
        <form
          className="relative lg:ml-auto lg:w-80"
          onSubmit={(e) => {
            e.preventDefault();
            set({ q: search.trim() });
          }}
        >
          <Search size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink/40" />
          <input
            type="search"
            className={`${inputClass} pl-11`}
            placeholder="Номер или название заказа"
            aria-label="Поиск заказа"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
      </div>

      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data &&
        (data.items.length ? (
          <>
            <p className="mb-3 text-sm text-ink/55">Найдено: {data.total}</p>
            <ul className="space-y-3">
              {data.items.map((o) => (
                <OrderListItem key={o.id} order={o} to={`${ORDERS_BASE[role]}/${o.id}`} showCustomer={staff} showMaster={role !== 'MASTER'} />
              ))}
            </ul>
            <Pagination page={data.page} pages={data.pages} onChange={(p) => set({ page: String(p) })} />
          </>
        ) : (
          <EmptyState
            icon={ClipboardList}
            title={q ? 'Ничего не найдено' : scope === 'queue' ? 'Новых заявок нет' : 'Заказов пока нет'}
            text={q ? 'Попробуйте другой номер или слово из названия.' : scope === 'queue' ? 'Все заявки уже разобраны менеджерами.' : EMPTY[role]}
            action={
              role === 'CUSTOMER' &&
              !q && (
                <Button to="/customer/orders/new">
                  <Plus size={18} /> Оставить заявку
                </Button>
              )
            }
          />
        ))}
    </>
  );
}

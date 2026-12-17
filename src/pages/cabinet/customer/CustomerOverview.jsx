import { CheckCheck, Heart, PackageSearch, Plus } from 'lucide-react';
import { PageHeader, Panel, StatCard } from '../../../components/dashboard/ui.jsx';
import { OrderListItem } from '../../../components/orders/OrderParts.jsx';
import Button from '../../../components/ui/Button.jsx';
import { ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { customerService } from '../../../services/cabinet.service.js';
import { orderService } from '../../../services/order.service.js';

const steps = [
  'Вы описываете задачу: что сделать, где, бюджет и сроки.',
  'Менеджер изучает заявку и подбирает проверенного мастера.',
  'Менеджер согласует стоимость и сроки, вы подтверждаете условия.',
  'Мастер выполняет работы, менеджер контролирует ход и качество.',
];

export default function CustomerOverview() {
  useDocumentTitle('Кабинет заказчика');
  const { user } = useAuth();
  const { data: favorites } = useAsync(() => customerService.favorites());
  const stats = useAsync(() => orderService.stats());
  const active = useAsync(() => orderService.list({ group: 'active', limit: 5 }));

  return (
    <>
      <PageHeader
        title={`Здравствуйте, ${user.firstName}!`}
        subtitle="Ваши заказы, их статусы и история — в одном месте."
        actions={
          <Button to="/customer/orders/new">
            <Plus size={18} /> Новая заявка
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={PackageSearch} label="Активные заказы" value={stats.data?.active} to="/customer/orders" accent />
        <StatCard icon={CheckCheck} label="Завершённые" value={stats.data?.completed} to="/customer/orders?group=completed" />
        <StatCard icon={Heart} label="Избранные мастера" value={favorites?.length} to="/customer/favorites" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <Panel
          title="Активные заказы"
          actions={
            active.data?.total > 5 && (
              <Button to="/customer/orders" variant="ghost" size="sm">
                Все заказы
              </Button>
            )
          }
        >
          {active.loading && <Spinner />}
          {active.error && <ErrorState message={active.error} onRetry={active.reload} />}
          {active.data &&
            (active.data.items.length ? (
              <ul className="space-y-3">
                {active.data.items.map((o) => (
                  <OrderListItem key={o.id} order={o} to={`/customer/orders/${o.id}`} showMaster />
                ))}
              </ul>
            ) : (
              <div className="rounded-xl bg-surface p-5">
                <p className="text-ink/70">Активных заказов нет. Опишите задачу — менеджер подберёт проверенного мастера и согласует с вами условия.</p>
                <Button to="/customer/orders/new" variant="dark" className="mt-4">
                  <Plus size={18} /> Оставить заявку
                </Button>
              </div>
            ))}
        </Panel>
        <Panel title="Как проходит заказ">
          <ol className="space-y-3">
            {steps.map((s, i) => (
              <li key={s} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-sm font-extrabold text-accent-dark">
                  {i + 1}
                </span>
                <span className="text-ink/75">{s}</span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </>
  );
}

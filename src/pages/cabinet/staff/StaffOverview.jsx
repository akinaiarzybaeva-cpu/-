import { BadgeCheck, CheckCheck, ClipboardList, FilePlus2, HardHat, House, PackageSearch, Percent, ShieldAlert, ShieldCheck, UserCog } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader, Panel, StatCard } from '../../../components/dashboard/ui.jsx';
import { ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { staffService } from '../../../services/cabinet.service.js';
import { orderService } from '../../../services/order.service.js';
import { ORDER_STATUSES } from '../../../utils/orders.js';

/** Обзор кабинета менеджера и администратора: только реальные данные из базы. */
export default function StaffOverview() {
  const { user } = useAuth();
  const isAdmin = user.role === 'ADMIN';
  useDocumentTitle(isAdmin ? 'Панель администратора' : 'Кабинет менеджера');
  const { data: s, loading, error, reload } = useAsync(() => staffService.stats());
  const orders = useAsync(() => orderService.stats());
  const o = orders.data;
  const base = isAdmin ? '/admin' : '/manager';

  return (
    <>
      <PageHeader
        title={`Здравствуйте, ${user.firstName}!`}
        subtitle={isAdmin ? 'Заказы, пользователи, мастера, услуги и настройки платформы.' : 'Новые заявки, ваши заказы и проверенные мастера для подбора исполнителей.'}
      />
      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {s && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={FilePlus2} label="Новые заявки без менеджера" value={o?.queue} to={`${base}/orders?scope=${isAdmin ? 'unassigned' : 'queue'}`} accent={o?.queue > 0} />
            <StatCard icon={PackageSearch} label={isAdmin ? 'Активные заказы' : 'Мои активные заказы'} value={o?.active} to={`${base}/orders`} />
            <StatCard icon={CheckCheck} label="Завершённые заказы" value={o?.completed} to={`${base}/orders?group=completed`} />
            <StatCard icon={ClipboardList} label="Новые обращения" value={s.newContactRequests} to={`${base}/requests`} accent={s.newContactRequests > 0} />
            <StatCard icon={BadgeCheck} label="Подтверждённые мастера" value={s.masters.APPROVED} to={`${base}/masters`} />
            {isAdmin && <StatCard icon={ShieldAlert} label="Анкеты на проверке" value={s.masters.PENDING} to="/admin/masters" accent={s.masters.PENDING > 0} />}
            {isAdmin && <StatCard icon={Percent} label="Комиссия платформы" value={s.commissionPercent != null ? `${s.commissionPercent}%` : '—'} to="/admin/commission" />}
          </div>

          {isAdmin && (
            <Panel title="Пользователи" className="mt-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard icon={House} label="Заказчики" value={s.users.CUSTOMER} to="/admin/users?role=CUSTOMER" />
                <StatCard icon={HardHat} label="Мастера" value={s.users.MASTER} hint={`отклонено: ${s.masters.REJECTED}`} to="/admin/users?role=MASTER" />
                <StatCard icon={UserCog} label="Менеджеры" value={s.users.MANAGER} to="/admin/managers" />
                <StatCard icon={ShieldCheck} label="Заблокированы" value={s.users.blocked} to="/admin/users?status=blocked" />
              </div>
            </Panel>
          )}

          {o && o.active > 0 && (
            <Panel title={isAdmin ? 'Заказы по статусам' : 'Мои заказы по статусам'} className="mt-6">
              <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {Object.entries(o.byStatus)
                  .filter(([status, n]) => n > 0 && status !== 'COMPLETED' && status !== 'CANCELLED')
                  .map(([status, n]) => (
                    <li key={status}>
                      <Link to={`${base}/orders?status=${status}`} className="flex items-center justify-between rounded-xl bg-surface px-4 py-3 font-semibold text-navy transition hover:bg-accent/10">
                        {ORDER_STATUSES[status].label}
                        <span className="text-lg font-extrabold">{n}</span>
                      </Link>
                    </li>
                  ))}
              </ul>
            </Panel>
          )}
        </>
      )}
    </>
  );
}

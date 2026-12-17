import { Link, useLocation } from 'react-router-dom';
import { CalendarDays, Images, Inbox, MapPin } from 'lucide-react';
import { PageHeader } from '../../../components/dashboard/ui.jsx';
import Alert from '../../../components/ui/Alert.jsx';
import Button from '../../../components/ui/Button.jsx';
import { EmptyState, ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { orderService } from '../../../services/order.service.js';
import { formatMoney } from '../../../utils/format.js';
import { formatDateTime, formatDay } from '../../../utils/orders.js';

/** Предложения заказов от менеджеров, ожидающие ответа мастера. */
export default function MasterOffersPage() {
  useDocumentTitle('Предложения заказов');
  const { user } = useAuth();
  const location = useLocation();
  const { data, loading, error, reload } = useAsync(() => orderService.offers());
  const approved = user.profile?.verificationStatus === 'APPROVED';

  return (
    <>
      <PageHeader
        title="Предложения"
        subtitle="Заказы, которые менеджеры предлагают вам. Откройте предложение, чтобы принять его или отказаться."
      />
      {location.state?.message && (
        <Alert type="success" className="mb-5">
          {location.state.message}
        </Alert>
      )}
      {!approved && (
        <Alert className="mb-5">
          Предложения приходят только подтверждённым мастерам. Заполните анкету — после проверки администратором менеджеры смогут
          предлагать вам заказы.
        </Alert>
      )}
      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data &&
        (data.length ? (
          <ul className="grid gap-4 xl:grid-cols-2">
            {data.map((o) => (
              <li key={o.id} className="flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-2 ring-accent/30">
                <p className="text-sm text-ink/50">
                  Заказ №{o.order.number} · {o.order.category.name} · {formatDateTime(o.createdAt)}
                </p>
                <h2 className="mt-1 text-lg font-extrabold text-navy">{o.order.title}</h2>
                <p className="mt-2 line-clamp-3 text-sm text-ink/75">{o.order.description}</p>
                <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink/60">
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={14} /> {o.order.city}
                  </span>
                  {o.order.desiredStartDate && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={14} /> с {formatDay(o.order.desiredStartDate)}
                    </span>
                  )}
                  {o.order.photos > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Images size={14} /> {o.order.photos} фото
                    </span>
                  )}
                </p>
                {o.message && <p className="mt-3 rounded-xl bg-surface p-3 text-sm text-ink/80">«{o.message}» — {o.manager}</p>}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
                  <span className="font-extrabold text-navy">{o.proposedPrice != null ? formatMoney(o.proposedPrice) : 'Цена по согласованию'}</span>
                  <Button to={`/master/orders/${o.order.id}`} size="sm">
                    Открыть предложение
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={Inbox}
            title="Новых предложений нет"
            text={
              <>
                Когда менеджер предложит вам заказ, он появится здесь. Принятые заказы — в разделе{' '}
                <Link to="/master/orders" className="font-bold text-accent-dark hover:underline">
                  «Мои заказы»
                </Link>
                .
              </>
            }
          />
        ))}
    </>
  );
}

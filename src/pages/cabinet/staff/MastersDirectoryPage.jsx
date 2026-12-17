import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, MapPin, Search, Star, UserRoundSearch } from 'lucide-react';
import { Avatar, Badge, inputClass, PageHeader, Pagination, Tabs } from '../../../components/dashboard/ui.jsx';
import { EmptyState, ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { staffService } from '../../../services/cabinet.service.js';
import { VERIFICATION_LABELS } from '../../../utils/roles.js';

const tone = { PENDING: 'amber', APPROVED: 'green', REJECTED: 'red' };

/**
 * Мастера для персонала (с контактами).
 * Менеджер — справочник подтверждённых мастеров; администратор — проверка анкет по статусам.
 */
export default function MastersDirectoryPage() {
  const { user } = useAuth();
  const isAdmin = user.role === 'ADMIN';
  useDocumentTitle(isAdmin ? 'Проверка мастеров' : 'Мастера');
  const [status, setStatus] = useState(isAdmin ? 'PENDING' : 'APPROVED');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useAsync(
    () => staffService.masters({ status: isAdmin ? status || undefined : undefined, q: query || undefined, page, limit: 20 }),
    [status, query, page],
  );
  const base = isAdmin ? '/admin/masters' : '/manager/masters';

  return (
    <>
      <PageHeader
        title={isAdmin ? 'Проверка мастеров' : 'Мастера'}
        subtitle={
          isAdmin
            ? 'Проверьте анкету и подтвердите мастера — только после этого он появится в каталоге и сможет получать заказы.'
            : 'Подтверждённые мастера с контактами — для подбора исполнителей. Контакты мастеров заказчикам не передаются.'
        }
      />
      {isAdmin && (
        <Tabs
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          items={[
            { value: 'PENDING', label: 'На проверке' },
            { value: 'APPROVED', label: 'Подтверждённые' },
            { value: 'REJECTED', label: 'Отклонённые' },
            { value: '', label: 'Все' },
          ]}
        />
      )}
      <form
        className="relative mb-5 max-w-md"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(q.trim());
          setPage(1);
        }}
      >
        <Search size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-ink/40" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Имя, почта, телефон или город"
          aria-label="Поиск мастера"
          className={`${inputClass} pl-11`}
          maxLength={80}
        />
      </form>

      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data?.items.length === 0 && (
        <EmptyState
          icon={UserRoundSearch}
          title={query ? 'Ничего не найдено' : isAdmin && status === 'PENDING' ? 'Нет анкет на проверке' : 'Мастеров пока нет'}
          text={query ? 'Попробуйте изменить запрос.' : 'Мастера регистрируются сами на странице регистрации.'}
        />
      )}
      {data?.items.length > 0 && (
        <ul className="divide-y divide-navy/5 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-navy/5">
          {data.items.map((m) => (
            <li key={m.id}>
              <Link to={`${base}/${m.id}`} className="flex items-center gap-4 px-5 py-4 transition hover:bg-surface">
                <Avatar src={m.avatarUrl} firstName={m.firstName} lastName={m.lastName} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-navy">
                      {m.firstName} {m.lastName}
                    </span>
                    {isAdmin && <Badge tone={tone[m.verificationStatus]}>{VERIFICATION_LABELS[m.verificationStatus]}</Badge>}
                    {m.isBlocked && <Badge tone="red">Заблокирован</Badge>}
                    {!m.isAvailable && <Badge>Не принимает заказы</Badge>}
                  </div>
                  <p className="mt-0.5 truncate text-sm text-ink/60">
                    {m.phone} · {m.email}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-ink/55">
                    <span className="flex items-center gap-1">
                      <Star size={12} className="fill-accent text-accent" /> {m.rating.toFixed(1)}
                    </span>
                    {m.city && (
                      <span className="flex items-center gap-1">
                        <MapPin size={12} /> {m.city}
                      </span>
                    )}
                    <span>{m.specializations.map((s) => s.name).join(', ') || 'Специализации не указаны'}</span>
                  </div>
                </div>
                <ChevronRight size={18} className="shrink-0 text-ink/30" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
    </>
  );
}

import { useState } from 'react';
import { ScrollText } from 'lucide-react';
import { PageHeader, Pagination, SelectField } from '../../../components/dashboard/ui.jsx';
import { EmptyState, ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { adminPanelService } from '../../../services/cabinet.service.js';
import { ROLE_LABELS } from '../../../utils/roles.js';

const ACTION_LABELS = {
  MANAGER_CREATED: 'Создан менеджер',
  MANAGER_UPDATED: 'Изменён менеджер',
  USER_BLOCKED: 'Пользователь заблокирован',
  USER_UNBLOCKED: 'Пользователь разблокирован',
  MASTER_APPROVED: 'Мастер подтверждён',
  MASTER_REJECTED: 'Анкета мастера отклонена',
  CATEGORY_CREATED: 'Создана категория',
  CATEGORY_UPDATED: 'Изменена категория',
  SERVICE_CREATED: 'Создана услуга',
  SERVICE_UPDATED: 'Изменена услуга',
  COMMISSION_CHANGED: 'Изменена комиссия',
  SETTINGS_UPDATED: 'Изменены контакты сайта',
  CONTACT_REQUEST_PROCESSED: 'Обращение обработано',
  CONTACT_REQUEST_REOPENED: 'Обращение возвращено в новые',
};

const dateTime = (v) => new Date(v).toLocaleString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Краткое описание подробностей действия (без служебных полей). */
function describe(details) {
  if (!details || typeof details !== 'object') return null;
  const labels = { email: 'почта', reason: 'причина', note: 'комментарий', name: 'название', ratePercent: 'ставка, %', isActive: 'активен', position: 'должность' };
  const parts = Object.entries(details)
    .filter(([k, v]) => labels[k] && v != null && v !== '')
    .map(([k, v]) => `${labels[k]}: ${typeof v === 'boolean' ? (v ? 'да' : 'нет') : v}`);
  return parts.join(' · ') || null;
}

export default function LogsPage() {
  useDocumentTitle('Журнал действий');
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useAsync(() => adminPanelService.logs({ action: action || undefined, page, limit: 30 }), [action, page]);

  return (
    <>
      <PageHeader title="Журнал действий" subtitle="Кто и когда менял пользователей, мастеров, услуги и настройки." />
      <SelectField
        aria-label="Тип действия"
        className="mb-5 max-w-xs"
        value={action}
        onChange={(e) => {
          setAction(e.target.value);
          setPage(1);
        }}
      >
        <option value="">Все действия</option>
        {Object.entries(ACTION_LABELS).map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </SelectField>
      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data?.items.length === 0 && <EmptyState icon={ScrollText} title="Записей нет" />}
      {data?.items.length > 0 && (
        <ul className="divide-y divide-navy/5 rounded-2xl bg-white shadow-sm ring-1 ring-navy/5">
          {data.items.map((l) => (
            <li key={l.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3">
              <div>
                <p className="font-semibold text-navy">{ACTION_LABELS[l.action] ?? l.action}</p>
                {describe(l.details) && <p className="text-sm text-ink/60">{describe(l.details)}</p>}
                <p className="text-xs text-ink/45">
                  {l.actor.firstName} {l.actor.lastName} ({ROLE_LABELS[l.actor.role]?.toLowerCase()})
                </p>
              </div>
              <span className="text-xs text-ink/50">{dateTime(l.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}
      {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
    </>
  );
}

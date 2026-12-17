import { useState } from 'react';
import { Check, ClipboardList, Mail, Phone, RotateCcw } from 'lucide-react';
import { Badge, PageHeader, Pagination, Tabs } from '../../../components/dashboard/ui.jsx';
import Button from '../../../components/ui/Button.jsx';
import { EmptyState, ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { getErrorMessage } from '../../../services/api.js';
import { staffService } from '../../../services/cabinet.service.js';

const dateTime = (v) => new Date(v).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Обращения с формы «Контакты» на сайте (менеджер и администратор). */
export default function ContactRequestsPage() {
  useDocumentTitle('Обращения');
  const [status, setStatus] = useState('NEW');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useAsync(
    () => staffService.contactRequests({ status: status || undefined, page, limit: 20 }),
    [status, page],
  );
  const [changed, setChanged] = useState({});
  const [busyId, setBusyId] = useState(null);

  async function setItemStatus(id, next) {
    setBusyId(id);
    try {
      await staffService.updateContactRequest(id, next);
      setChanged((c) => ({ ...c, [id]: next }));
    } catch (err) {
      window.alert(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Обращения с сайта"
        subtitle="Сообщения из формы «Контакты». Свяжитесь с человеком и отметьте обращение обработанным."
      />
      <Tabs
        value={status}
        onChange={(v) => {
          setStatus(v);
          setPage(1);
          setChanged({});
        }}
        items={[
          { value: 'NEW', label: 'Новые' },
          { value: 'PROCESSED', label: 'Обработанные' },
          { value: '', label: 'Все' },
        ]}
      />
      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data?.items.length === 0 && <EmptyState icon={ClipboardList} title="Обращений нет" text="Здесь появятся сообщения, отправленные через форму на сайте." />}
      {data?.items.length > 0 && (
        <ul className="space-y-3">
          {data.items.map((r) => {
            const current = changed[r.id] ?? r.status;
            return (
              <li key={r.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-navy/5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-navy">{r.name}</p>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      <a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`} className="flex items-center gap-1 text-accent-dark hover:underline">
                        <Phone size={14} /> {r.phone}
                      </a>
                      {r.email && (
                        <a href={`mailto:${r.email}`} className="flex items-center gap-1 text-accent-dark hover:underline">
                          <Mail size={14} /> {r.email}
                        </a>
                      )}
                      <span className="text-ink/50">{dateTime(r.createdAt)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={current === 'NEW' ? 'amber' : 'green'}>{current === 'NEW' ? 'Новое' : 'Обработано'}</Badge>
                    {current === 'NEW' ? (
                      <Button size="sm" variant="dark" onClick={() => setItemStatus(r.id, 'PROCESSED')} disabled={busyId === r.id}>
                        <Check size={16} /> Обработано
                      </Button>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => setItemStatus(r.id, 'NEW')} disabled={busyId === r.id}>
                        <RotateCcw size={16} /> Вернуть в новые
                      </Button>
                    )}
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-line text-ink/75">{r.message}</p>
              </li>
            );
          })}
        </ul>
      )}
      {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
    </>
  );
}

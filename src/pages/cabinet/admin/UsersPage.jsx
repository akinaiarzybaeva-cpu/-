import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Ban, LoaderCircle, Search, ShieldCheck, Users } from 'lucide-react';
import { Badge, Dialog, inputClass, PageHeader, Pagination, SelectField } from '../../../components/dashboard/ui.jsx';
import FormField from '../../../components/ui/FormField.jsx';
import Button from '../../../components/ui/Button.jsx';
import Alert from '../../../components/ui/Alert.jsx';
import { EmptyState, ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { getErrorMessage } from '../../../services/api.js';
import { adminPanelService } from '../../../services/cabinet.service.js';
import { formatDate } from '../../../utils/format.js';
import { ROLE_LABELS, VERIFICATION_LABELS } from '../../../utils/roles.js';

function BlockDialog({ user, onClose, onDone }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const blocking = !user.isBlocked;

  async function submit() {
    if (blocking && reason.trim().length < 3) return setError('Укажите причину — пользователь увидит её при входе');
    setBusy(true);
    setError(null);
    try {
      onDone(await adminPanelService.setBlocked(user.id, blocking, blocking ? reason.trim() : null));
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Dialog open title={blocking ? 'Заблокировать пользователя' : 'Разблокировать пользователя'} onClose={onClose}>
      <p className="mb-4 text-ink/70">
        {user.firstName} {user.lastName} · {user.email}
        <br />
        {blocking
          ? 'Пользователь сразу потеряет доступ к кабинету на всех устройствах.'
          : `Причина блокировки: ${user.blockReason ?? 'не указана'}. После разблокировки пользователь снова сможет войти.`}
      </p>
      {blocking && <FormField label="Причина блокировки" textarea value={reason} onChange={(e) => setReason(e.target.value)} error={error} maxLength={300} />}
      {!blocking && error && <Alert type="error">{error}</Alert>}
      <div className="mt-4 flex gap-3">
        <Button variant={blocking ? 'dark' : 'primary'} onClick={submit} disabled={busy}>
          {busy && <LoaderCircle size={18} className="animate-spin" />}
          {blocking ? 'Заблокировать' : 'Разблокировать'}
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Отмена
        </Button>
      </div>
    </Dialog>
  );
}

export default function UsersPage() {
  useDocumentTitle('Пользователи');
  const [params, setParams] = useSearchParams();
  const role = params.get('role') ?? '';
  const status = params.get('status') ?? '';
  const query = params.get('q') ?? '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [q, setQ] = useState(query);
  const { data, loading, error, reload } = useAsync(
    () => adminPanelService.users({ role: role || undefined, status: status || undefined, q: query || undefined, page, limit: 20 }),
    [role, status, query, page],
  );
  const [changed, setChanged] = useState({});
  const [dialogUser, setDialogUser] = useState(null);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };

  return (
    <>
      <PageHeader title="Пользователи" subtitle="Поиск, просмотр и блокировка аккаунтов. Администраторов заблокировать нельзя." />
      <div className="mb-5 grid gap-3 md:grid-cols-[1fr_200px_200px]">
        <form
          className="relative"
          onSubmit={(e) => {
            e.preventDefault();
            setFilter('q', q.trim());
          }}
        >
          <Search size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-ink/40" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Имя, почта или телефон" aria-label="Поиск пользователя" className={`${inputClass} pl-11`} maxLength={80} />
        </form>
        <SelectField aria-label="Роль" value={role} onChange={(e) => setFilter('role', e.target.value)}>
          <option value="">Все роли</option>
          {Object.entries(ROLE_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </SelectField>
        <SelectField aria-label="Статус" value={status} onChange={(e) => setFilter('status', e.target.value)}>
          <option value="">Любой статус</option>
          <option value="active">Активные</option>
          <option value="blocked">Заблокированные</option>
        </SelectField>
      </div>

      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data?.items.length === 0 && <EmptyState icon={Users} title="Пользователи не найдены" text="Измените условия поиска." />}
      {data?.items.length > 0 && (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-navy/5">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-navy/10 text-xs tracking-wide text-ink/50 uppercase">
              <tr>
                <th className="px-5 py-3 font-semibold">Пользователь</th>
                <th className="px-5 py-3 font-semibold">Роль</th>
                <th className="px-5 py-3 font-semibold">Регистрация</th>
                <th className="px-5 py-3 font-semibold">Статус</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/5">
              {data.items.map((raw) => {
                const u = { ...raw, ...changed[raw.id] };
                return (
                  <tr key={u.id}>
                    <td className="px-5 py-3">
                      <p className="font-bold text-navy">
                        {u.firstName} {u.lastName}
                      </p>
                      <p className="text-ink/55">
                        {u.email} · {u.phone}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap gap-1">
                        <Badge tone={u.role === 'ADMIN' ? 'navy' : 'gray'}>{ROLE_LABELS[u.role]}</Badge>
                        {u.masterProfile && (
                          <Link to={`/admin/masters/${u.masterProfile.id}`}>
                            <Badge tone={{ PENDING: 'amber', APPROVED: 'green', REJECTED: 'red' }[u.masterProfile.verificationStatus]}>
                              {VERIFICATION_LABELS[u.masterProfile.verificationStatus]}
                            </Badge>
                          </Link>
                        )}
                        {u.managerProfile && !u.managerProfile.isActive && <Badge tone="red">Отключён</Badge>}
                      </div>
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap text-ink/65">{formatDate(u.createdAt)}</td>
                    <td className="px-5 py-3">
                      {u.isBlocked ? (
                        <span title={u.blockReason ?? ''}>
                          <Badge tone="red">Заблокирован</Badge>
                        </span>
                      ) : (
                        <Badge tone="green">Активен</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {u.role !== 'ADMIN' && (
                        <Button size="sm" variant={u.isBlocked ? 'outline-dark' : 'ghost'} onClick={() => setDialogUser(u)}>
                          {u.isBlocked ? <ShieldCheck size={16} /> : <Ban size={16} />}
                          {u.isBlocked ? 'Разблокировать' : 'Заблокировать'}
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination page={data.page} pages={data.pages} onChange={(p) => setFilter('page', String(p))} />}

      {dialogUser && (
        <BlockDialog
          user={dialogUser}
          onClose={() => setDialogUser(null)}
          onDone={(res) => {
            setChanged((c) => ({ ...c, [res.id]: { isBlocked: res.isBlocked, blockReason: res.blockReason } }));
            setDialogUser(null);
          }}
        />
      )}
    </>
  );
}

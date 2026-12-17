import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarClock, Check, LoaderCircle, Mail, MapPin, Phone, Wallet, X } from 'lucide-react';
import { Avatar, Badge, Dialog, Panel } from '../../../components/dashboard/ui.jsx';
import { Checklist, VerificationBanner } from '../../../components/masters/VerificationStatus.jsx';
import FormField from '../../../components/ui/FormField.jsx';
import Button from '../../../components/ui/Button.jsx';
import Alert from '../../../components/ui/Alert.jsx';
import { ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { getErrorMessage } from '../../../services/api.js';
import { adminPanelService, staffService } from '../../../services/cabinet.service.js';
import { formatDate, formatMoney, plural } from '../../../utils/format.js';

/** Решение администратора по анкете: подтвердить или отклонить с причиной. */
function VerificationActions({ master, onChange }) {
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function decide(status) {
    if (status === 'REJECTED' && note.trim().length < 5) return setError('Опишите причину (минимум 5 символов) — мастер увидит её');
    setBusy(true);
    setError(null);
    try {
      onChange(await adminPanelService.verifyMaster(master.id, status, status === 'REJECTED' ? note.trim() : null));
      setRejecting(false);
      setNote('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Решение по анкете">
      {error && !rejecting && <Alert type="error" className="mb-3">{error}</Alert>}
      <div className="flex flex-wrap gap-3">
        {master.verificationStatus !== 'APPROVED' && (
          <Button onClick={() => decide('APPROVED')} disabled={busy}>
            {busy ? <LoaderCircle size={18} className="animate-spin" /> : <Check size={18} />} Подтвердить мастера
          </Button>
        )}
        <Button variant="outline-dark" onClick={() => setRejecting(true)} disabled={busy}>
          <X size={18} /> {master.verificationStatus === 'APPROVED' ? 'Снять подтверждение' : 'Отклонить'}
        </Button>
      </div>
      {!master.checklist.every((c) => c.done) && master.verificationStatus !== 'APPROVED' && (
        <p className="mt-3 text-sm text-amber-700">Анкета заполнена не полностью — проверьте перед подтверждением.</p>
      )}
      <Dialog open={rejecting} title="Причина отклонения" onClose={() => setRejecting(false)}>
        <p className="mb-3 text-sm text-ink/65">Мастер увидит этот текст в кабинете и сможет исправить анкету.</p>
        <FormField label="Причина" textarea value={note} onChange={(e) => setNote(e.target.value)} error={error} maxLength={500} />
        <div className="mt-4 flex gap-3">
          <Button variant="dark" onClick={() => decide('REJECTED')} disabled={busy}>
            {busy && <LoaderCircle size={18} className="animate-spin" />} Отклонить анкету
          </Button>
          <Button variant="ghost" onClick={() => setRejecting(false)}>
            Отмена
          </Button>
        </div>
      </Dialog>
    </Panel>
  );
}

/** Анкета мастера для менеджера и администратора — с контактами. */
export default function MasterDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const isAdmin = user.role === 'ADMIN';
  const { data, loading, error, reload } = useAsync(() => staffService.master(id), [id]);
  const [override, setOverride] = useState(null);
  const m = override?.id === id ? override : data;
  useDocumentTitle(m ? `${m.firstName} ${m.lastName}` : 'Мастер');

  const back = (
    <Link to={isAdmin ? '/admin/masters' : '/manager/masters'} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink/60 hover:text-navy">
      <ArrowLeft size={16} /> К списку мастеров
    </Link>
  );
  if (loading) return <Spinner />;
  if (error) return (<>{back}<ErrorState message={error} onRetry={reload} /></>);

  return (
    <>
      {back}
      <div className="mb-6 flex flex-wrap items-center gap-5">
        <Avatar src={m.avatarUrl} firstName={m.firstName} lastName={m.lastName} size="lg" />
        <div>
          <h1 className="text-2xl font-extrabold text-navy sm:text-3xl">
            {m.firstName} {m.lastName}
          </h1>
          <div className="mt-2 flex flex-wrap gap-2">
            {m.isBlocked && <Badge tone="red">Аккаунт заблокирован</Badge>}
            <Badge tone={m.isAvailable ? 'green' : 'gray'}>{m.isAvailable ? 'Принимает заказы' : 'Не принимает заказы'}</Badge>
            <Badge>Зарегистрирован {formatDate(m.registeredAt)}</Badge>
          </div>
        </div>
      </div>

      <VerificationBanner status={m.verificationStatus} note={m.verificationNote} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Panel title="Анкета">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-ink/55">Специализации</dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {m.specializations.length ? m.specializations.map((s) => <Badge key={s.id}>{s.name}</Badge>) : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-ink/55">Опыт</dt>
                <dd className="mt-1 font-semibold text-navy">
                  {m.experienceYears} {plural(m.experienceYears, ['год', 'года', 'лет'])}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-ink/55">Навыки</dt>
                <dd className="mt-1 text-ink/80">{m.skills || '—'}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink/55">Рейтинг и заказы</dt>
                <dd className="mt-1 text-ink/80">
                  ★ {m.rating.toFixed(1)} ({m.reviewsCount} отз.) · выполнено {m.completedCount}
                </dd>
              </div>
            </dl>
            <h3 className="mt-5 text-sm text-ink/55">О себе</h3>
            <p className="mt-1 whitespace-pre-line text-ink/80">{m.about || 'Не заполнено'}</p>
          </Panel>

          <Panel title={`Портфолио (${m.portfolio.length})`}>
            {m.portfolio.length === 0 ? (
              <p className="text-ink/60">Работ пока нет.</p>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {m.portfolio.map((p) => (
                  <li key={p.id} className="overflow-hidden rounded-xl ring-1 ring-navy/10">
                    {p.photos[0] && <img src={p.photos[0].url} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />}
                    <div className="p-3">
                      <p className="font-semibold text-navy">{p.title}</p>
                      <p className="text-xs text-ink/50">
                        {p.category?.name ?? 'Без направления'} · {p.photos.length} фото
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Контакты">
            <ul className="space-y-3 text-ink/80">
              <li className="flex items-center gap-2">
                <Phone size={16} className="text-navy/40" />
                <a href={`tel:${m.phone}`} className="font-semibold text-accent-dark hover:underline">{m.phone}</a>
              </li>
              <li className="flex items-center gap-2 break-all">
                <Mail size={16} className="shrink-0 text-navy/40" />
                <a href={`mailto:${m.email}`} className="hover:underline">{m.email}</a>
              </li>
              <li className="flex items-center gap-2"><MapPin size={16} className="text-navy/40" /> {m.city || 'Город не указан'}</li>
              <li className="flex items-center gap-2">
                <Wallet size={16} className="text-navy/40" />
                {m.priceFrom != null ? `от ${formatMoney(m.priceFrom)} ${m.priceUnit ?? ''}` : 'Цена не указана'}
              </li>
              <li className="flex items-center gap-2"><CalendarClock size={16} className="text-navy/40" /> {m.schedule || 'График не указан'}</li>
            </ul>
          </Panel>
          <Panel title="Заполненность">
            <Checklist items={m.checklist} />
          </Panel>
          {isAdmin && <VerificationActions master={m} onChange={setOverride} />}
        </div>
      </div>
    </>
  );
}

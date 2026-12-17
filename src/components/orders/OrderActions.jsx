import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ban,
  Check,
  CheckCheck,
  Flag,
  Hand,
  HandCoins,
  LoaderCircle,
  Play,
  RotateCcw,
  Search,
  Send,
  Star,
  ThumbsDown,
  Undo2,
  UserRoundCog,
  UserRoundX,
} from 'lucide-react';
import { Avatar, Dialog, SelectField, inputClass } from '../dashboard/ui.jsx';
import Button from '../ui/Button.jsx';
import FormField from '../ui/FormField.jsx';
import Alert from '../ui/Alert.jsx';
import { ErrorState, Spinner } from '../ui/States.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getErrorMessage, getFieldErrors } from '../../services/api.js';
import { orderService } from '../../services/order.service.js';
import { adminService } from '../../services/auth.service.js';
import { formatMoney } from '../../utils/format.js';
import { toDateInput, todayInput } from '../../utils/orders.js';

/** Действия одной кнопкой (без ввода данных). */
const SIMPLE = {
  take: { label: 'Взять заявку в работу', icon: Hand },
  startSelection: { label: 'Перейти к подбору мастера', icon: Search },
  acceptOffer: { label: 'Принять заказ', icon: Check },
  confirmTerms: { label: 'Подтвердить условия', icon: Check },
  start: { label: 'Начать работы', icon: Play },
  finish: { label: 'Работы выполнены', icon: Flag },
  complete: { label: 'Принять работы и завершить', icon: CheckCheck },
  withdrawOffer: { label: 'Отозвать предложение', icon: Undo2, variant: 'outline-dark' },
};

/** Действия с обязательной причиной: открывают окно с полем. */
const REASON = {
  declineOffer: {
    label: 'Отказаться',
    icon: ThumbsDown,
    title: 'Отказ от заказа',
    field: 'Причина отказа',
    hint: 'Менеджер увидит причину и предложит заказ другому мастеру.',
    submit: 'Отказаться от заказа',
  },
  rejectTerms: {
    label: 'Не устраивают условия',
    icon: ThumbsDown,
    title: 'Что не устраивает в условиях?',
    field: 'Что не устраивает',
    hint: 'Менеджер получит ваш ответ и предложит новые условия.',
    submit: 'Отправить менеджеру',
  },
  replaceMaster: {
    label: 'Заменить мастера',
    icon: UserRoundX,
    title: 'Замена мастера',
    field: 'Причина замены',
    hint: 'Мастер будет снят с заказа, согласованные условия сбросятся, заказ вернётся к подбору мастера.',
    submit: 'Снять мастера',
  },
  returnToWork: {
    label: 'Вернуть на доработку',
    icon: RotateCcw,
    title: 'Вернуть на доработку',
    field: 'Что нужно исправить',
    hint: 'Мастер увидит этот комментарий в заказе.',
    submit: 'Вернуть мастеру',
  },
  cancel: {
    label: 'Отменить заказ',
    icon: Ban,
    title: 'Отмена заказа',
    field: 'Причина отмены',
    hint: 'Отменённый заказ нельзя вернуть. При необходимости можно оставить новую заявку.',
    submit: 'Отменить заказ',
  },
};

const ORDER = ['take', 'assignManager', 'startSelection', 'offer', 'acceptOffer', 'declineOffer', 'withdrawOffer', 'proposeTerms', 'confirmTerms', 'rejectTerms', 'start', 'finish', 'complete', 'returnToWork', 'replaceMaster', 'cancel'];

/** Общая логика отправки действия: ошибки полей и общие ошибки. */
function useSubmit(order, action, onDone) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  async function submit(payload) {
    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      onDone(await orderService.act(order.id, action, payload));
    } catch (err) {
      setFieldErrors(getFieldErrors(err));
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }
  return { busy, error, fieldErrors, submit, setError };
}

function ReasonDialog({ order, action, onDone, onClose }) {
  const cfg = REASON[action];
  const [reason, setReason] = useState('');
  const { busy, error, fieldErrors, submit, setError } = useSubmit(order, action, onDone);
  return (
    <Dialog open title={cfg.title} onClose={onClose}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (reason.trim().length < 5) return setError('Опишите подробнее: минимум 5 символов');
          submit({ reason: reason.trim() });
        }}
      >
        <p className="mb-3 text-sm text-ink/65">{cfg.hint}</p>
        <FormField label={cfg.field} textarea value={reason} onChange={(e) => setReason(e.target.value)} error={fieldErrors.reason ?? error} maxLength={500} />
        <div className="mt-4 flex flex-wrap gap-3">
          <Button type="submit" variant={action === 'cancel' ? 'dark' : 'primary'} disabled={busy}>
            {busy && <LoaderCircle size={18} className="animate-spin" />} {cfg.submit}
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Назад
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** Подбор мастера: кандидаты подходящей специализации, город заказа — первыми. */
function OfferDialog({ order, onDone, onClose, base }) {
  const [all, setAll] = useState(false);
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState(null);
  const [message, setMessage] = useState('');
  const [price, setPrice] = useState(order.budget ? String(order.budget) : '');
  const candidates = useAsync(() => orderService.candidates(order.id, { all: all ? '1' : undefined, q: query || undefined }), [all, query]);
  const { busy, error, fieldErrors, submit, setError } = useSubmit(order, 'offer', onDone);

  return (
    <Dialog open title="Предложить заказ мастеру" onClose={onClose}>
      <p className="mb-3 text-sm text-ink/65">
        Показаны подтверждённые мастера, которые принимают заказы{all ? '' : ` по направлению «${order.category.name}»`}. Мастера
        из города «{order.city}» — первыми. Отказавшиеся от этого заказа не показываются.
      </p>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <form
          className="flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(q.trim());
          }}
        >
          <input type="search" className={inputClass} placeholder="Имя или город, Enter — найти" aria-label="Поиск мастера" value={q} onChange={(e) => setQ(e.target.value)} />
        </form>
        <label className="flex items-center gap-2 text-sm font-semibold text-navy">
          <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} className="h-4 w-4 accent-accent" />
          Все направления
        </label>
      </div>

      <div className="max-h-72 overflow-y-auto rounded-xl ring-1 ring-navy/10">
        {candidates.loading && <Spinner />}
        {candidates.error && <ErrorState message={candidates.error} onRetry={candidates.reload} />}
        {candidates.data && !candidates.data.items.length && (
          <p className="p-4 text-sm text-ink/60">
            Подходящих мастеров не нашлось.{!all && ' Попробуйте отметить «Все направления».'}
          </p>
        )}
        {candidates.data?.items.map((m) => (
          <label key={m.id} className={`flex cursor-pointer items-start gap-3 border-b border-navy/5 p-3 last:border-0 ${picked === m.id ? 'bg-accent/10' : 'hover:bg-surface'}`}>
            <input type="radio" name="master" className="mt-3 h-4 w-4 accent-accent" checked={picked === m.id} onChange={() => setPicked(m.id)} />
            <Avatar src={m.avatarUrl} firstName={m.name.split(' ')[0]} lastName={m.name.split(' ')[1]} size="sm" />
            <span className="min-w-0 flex-1 text-sm">
              <span className="block font-bold text-navy">{m.name}</span>
              <span className="block text-ink/60">
                {m.city ?? 'Город не указан'}
                {m.sameCity && <b className="text-success"> · тот же город</b>} · {m.experienceYears} лет опыта
              </span>
              <span className="flex flex-wrap items-center gap-x-2 text-ink/60">
                <span className="inline-flex items-center gap-0.5">
                  <Star size={12} className="fill-accent text-accent" /> {m.rating.toFixed(1)} ({m.reviewsCount})
                </span>
                <span>выполнено {m.completedCount}</span>
                <span>сейчас в работе {m.activeOrders}</span>
                {m.priceFrom != null && <span>от {formatMoney(m.priceFrom)} {m.priceUnit}</span>}
              </span>
              {!m.matchesCategory && <span className="block text-amber-700">Нет специализации «{order.category.name}»</span>}
              <Link to={`${base}/masters/${m.id}`} target="_blank" className="font-semibold text-accent-dark hover:underline">
                Анкета мастера ↗
              </Link>
            </span>
          </label>
        ))}
      </div>

      <form
        className="mt-4 space-y-3"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!picked) return setError('Выберите мастера из списка');
          submit({ masterId: picked, message: message.trim(), proposedPrice: price });
        }}
      >
        <FormField label="Сообщение мастеру (необязательно)" textarea value={message} onChange={(e) => setMessage(e.target.value)} error={fieldErrors.message} maxLength={1000} placeholder="Объём работ, сроки, на что обратить внимание" />
        <FormField label="Предварительная цена, сом (необязательно)" type="number" min="1" value={price} onChange={(e) => setPrice(e.target.value)} error={fieldErrors.proposedPrice} />
        {error && !Object.keys(fieldErrors).length && <Alert type="error">{error}</Alert>}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={busy}>
            {busy ? <LoaderCircle size={18} className="animate-spin" /> : <Send size={18} />} Отправить предложение
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Отмена
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function TermsDialog({ order, onDone, onClose }) {
  const a = order.agreed;
  const [form, setForm] = useState({
    agreedPrice: a?.price != null ? String(a.price) : order.budget ? String(order.budget) : '',
    agreedStartDate: toDateInput(a?.startDate ?? order.desiredStartDate),
    agreedEndDate: toDateInput(a?.endDate),
    agreedTerms: a?.terms ?? '',
  });
  const { busy, error, fieldErrors, submit } = useSubmit(order, 'proposeTerms', onDone);
  const [local, setLocal] = useState({});
  const errors = { ...fieldErrors, ...local };
  const update = (f) => (e) => {
    setForm((s) => ({ ...s, [f]: e.target.value }));
    setLocal((s) => ({ ...s, [f]: null }));
  };

  return (
    <Dialog open title={a ? 'Изменить условия' : 'Условия заказа'} onClose={onClose}>
      <form
        noValidate
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const found = {};
          if (!(Number(form.agreedPrice) > 0)) found.agreedPrice = 'Укажите стоимость работ';
          if (!form.agreedStartDate) found.agreedStartDate = 'Укажите дату начала';
          if (!form.agreedEndDate) found.agreedEndDate = 'Укажите дату окончания';
          else if (form.agreedStartDate && form.agreedEndDate < form.agreedStartDate) found.agreedEndDate = 'Окончание не может быть раньше начала';
          setLocal(found);
          if (!Object.keys(found).length) submit(form);
        }}
      >
        <p className="text-sm text-ink/65">Заказчик увидит стоимость, сроки и условия и подтвердит их в кабинете. Комиссия платформы рассчитается автоматически по действующей ставке.</p>
        <FormField label="Стоимость работ, сом" type="number" min="1" value={form.agreedPrice} onChange={update('agreedPrice')} error={errors.agreedPrice} />
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Начало работ" type="date" min={todayInput()} value={form.agreedStartDate} onChange={update('agreedStartDate')} error={errors.agreedStartDate} />
          <FormField label="Окончание работ" type="date" min={form.agreedStartDate || todayInput()} value={form.agreedEndDate} onChange={update('agreedEndDate')} error={errors.agreedEndDate} />
        </div>
        <FormField label="Условия (необязательно)" textarea value={form.agreedTerms} onChange={update('agreedTerms')} error={errors.agreedTerms} maxLength={2000} placeholder="Что входит в стоимость, чьи материалы, порядок оплаты, гарантия" />
        {error && !Object.keys(fieldErrors).length && <Alert type="error">{error}</Alert>}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={busy}>
            {busy ? <LoaderCircle size={18} className="animate-spin" /> : <Send size={18} />} Отправить заказчику
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Отмена
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function AssignManagerDialog({ order, onDone, onClose }) {
  const managers = useAsync(() => adminService.managers());
  const [managerId, setManagerId] = useState('');
  const { busy, error, submit, setError } = useSubmit(order, 'assignManager', onDone);
  const active = (managers.data ?? []).filter((m) => m.profile?.isActive && m.profile.id !== order.manager?.id);
  return (
    <Dialog open title={order.manager ? 'Передать другому менеджеру' : 'Назначить менеджера'} onClose={onClose}>
      {managers.loading && <Spinner />}
      {managers.error && <ErrorState message={managers.error} onRetry={managers.reload} />}
      {managers.data &&
        (active.length ? (
          <form
            noValidate
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!managerId) return setError('Выберите менеджера');
              submit({ managerId });
            }}
          >
            <SelectField label="Менеджер" value={managerId} onChange={(e) => setManagerId(e.target.value)} error={error}>
              <option value="">Выберите…</option>
              {active.map((m) => (
                <option key={m.id} value={m.profile.id}>
                  {m.firstName} {m.lastName}
                  {m.profile.position ? ` — ${m.profile.position}` : ''}
                </option>
              ))}
            </SelectField>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={busy}>
                {busy && <LoaderCircle size={18} className="animate-spin" />} Назначить
              </Button>
              <Button variant="ghost" onClick={onClose} disabled={busy}>
                Отмена
              </Button>
            </div>
          </form>
        ) : (
          <Alert>
            Нет других активных менеджеров. Создайте менеджера в разделе{' '}
            <Link to="/admin/managers" className="font-bold underline">
              «Менеджеры»
            </Link>
            .
          </Alert>
        ))}
    </Dialog>
  );
}

/**
 * Кнопки действий с заказом. Показываются только действия из order.actions —
 * их список вычисляет сервер, и он же повторно проверяет каждое действие.
 */
export default function OrderActions({ order, onDone, base }) {
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const actions = ORDER.filter((a) => order.actions.includes(a));
  if (!actions.length) return null;

  const done = (result) => {
    setOpen(null);
    setBusy(null);
    setError(null);
    onDone(result);
  };

  async function runSimple(action) {
    setBusy(action);
    setError(null);
    try {
      done(await orderService.act(order.id, action));
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(null);
    }
  }

  const custom = {
    offer: { label: 'Предложить мастеру', icon: Send },
    proposeTerms: { label: order.agreed ? 'Изменить условия' : 'Согласовать условия', icon: HandCoins },
    assignManager: { label: order.manager ? 'Передать другому менеджеру' : 'Назначить менеджера', icon: UserRoundCog, variant: 'outline-dark' },
  };

  return (
    <div>
      {error && (
        <Alert type="error" className="mb-3">
          {error}
        </Alert>
      )}
      <div className="flex flex-col gap-2">
        {actions.map((a) => {
          const cfg = SIMPLE[a] ?? custom[a] ?? REASON[a];
          const Icon = cfg.icon;
          const secondary = a in REASON || cfg.variant;
          return (
            <Button
              key={a}
              variant={cfg.variant ?? (secondary ? (a === 'cancel' ? 'ghost' : 'outline-dark') : 'primary')}
              className={`w-full ${a === 'cancel' ? 'text-red-600 hover:bg-red-50' : ''}`}
              disabled={!!busy}
              onClick={() => (a in SIMPLE ? runSimple(a) : setOpen(a))}
            >
              {busy === a ? <LoaderCircle size={18} className="animate-spin" /> : <Icon size={18} />} {cfg.label}
            </Button>
          );
        })}
      </div>
      {open && open in REASON && <ReasonDialog order={order} action={open} onDone={done} onClose={() => setOpen(null)} />}
      {open === 'offer' && <OfferDialog order={order} onDone={done} onClose={() => setOpen(null)} base={base} />}
      {open === 'proposeTerms' && <TermsDialog order={order} onDone={done} onClose={() => setOpen(null)} />}
      {open === 'assignManager' && <AssignManagerDialog order={order} onDone={done} onClose={() => setOpen(null)} />}
    </div>
  );
}

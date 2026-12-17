import { useState } from 'react';
import { LoaderCircle, Percent } from 'lucide-react';
import { PageHeader, Panel } from '../../../components/dashboard/ui.jsx';
import FormField from '../../../components/ui/FormField.jsx';
import Button from '../../../components/ui/Button.jsx';
import Alert from '../../../components/ui/Alert.jsx';
import { ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { getErrorMessage, getFieldErrors } from '../../../services/api.js';
import { adminPanelService } from '../../../services/cabinet.service.js';
import { formatMoney } from '../../../utils/format.js';

const dateTime = (v) => new Date(v).toLocaleString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function CommissionPage() {
  useDocumentTitle('Комиссия');
  const { data, loading, error, reload } = useAsync(() => adminPanelService.commission());
  const [form, setForm] = useState({ ratePercent: '', note: '' });
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);

  const rate = Number(form.ratePercent.replace(',', '.'));
  const valid = form.ratePercent.trim() !== '' && rate >= 0 && rate <= 50;

  async function onSubmit(e) {
    e.preventDefault();
    if (!valid) return setErrors({ ratePercent: 'Укажите процент от 0 до 50' });
    setSaving(true);
    setErrors({});
    try {
      const { message } = await adminPanelService.setCommission({ ratePercent: rate, note: form.note });
      setResult({ type: 'success', text: message });
      setForm({ ratePercent: '', note: '' });
      reload();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setResult({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  const example = 100000;
  const exampleRate = valid ? rate : data?.current?.ratePercent ?? 0;

  return (
    <>
      <PageHeader
        title="Комиссия платформы"
        subtitle="Процент, который BuildPro удерживает с согласованной стоимости заказа. Новая ставка применяется к заказам, условия которых согласованы после её установки."
      />
      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Текущая ставка">
            <p className="text-5xl font-extrabold text-navy">{data.current ? `${data.current.ratePercent}%` : 'не задана'}</p>
            <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
              {result && <Alert type={result.type}>{result.text}</Alert>}
              <FormField
                label="Новая ставка, %"
                inputMode="decimal"
                placeholder="10"
                value={form.ratePercent}
                onChange={(e) => {
                  setForm((f) => ({ ...f, ratePercent: e.target.value }));
                  setResult(null);
                }}
                error={errors.ratePercent}
              />
              <FormField label="Комментарий (необязательно)" placeholder="Причина изменения" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} maxLength={200} />
              <p className="rounded-xl bg-surface px-4 py-3 text-sm text-ink/70">
                Пример: заказ на {formatMoney(example)} → комиссия {formatMoney((example * exampleRate) / 100)}, мастеру{' '}
                {formatMoney(example - (example * exampleRate) / 100)}.
              </p>
              <Button type="submit" disabled={saving}>
                {saving ? <LoaderCircle size={18} className="animate-spin" /> : <Percent size={18} />} Установить ставку
              </Button>
            </form>
          </Panel>
          <Panel title="История изменений">
            <ul className="divide-y divide-navy/5">
              {data.history.map((c, i) => (
                <li key={c.id} className="flex items-start justify-between gap-4 py-3">
                  <div>
                    <p className="font-bold text-navy">
                      {c.ratePercent}% {i === 0 && <span className="ml-1 text-xs font-semibold text-success">действует</span>}
                    </p>
                    <p className="text-sm text-ink/55">
                      {c.setBy ? `${c.setBy.firstName} ${c.setBy.lastName}` : 'Установлено при запуске'}
                      {c.note && ` · ${c.note}`}
                    </p>
                  </div>
                  <span className="text-right text-xs text-ink/50">{dateTime(c.validFrom)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}
    </>
  );
}

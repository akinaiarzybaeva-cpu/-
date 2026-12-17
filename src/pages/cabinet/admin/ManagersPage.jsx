import { useState } from 'react';
import { PageHeader, Panel, Toggle } from '../../../components/dashboard/ui.jsx';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { adminPanelService } from '../../../services/cabinet.service.js';
import { LoaderCircle, UserPlus, Users } from 'lucide-react';
import FormField from '../../../components/ui/FormField.jsx';
import PasswordField from '../../../components/ui/PasswordField.jsx';
import PasswordRules from '../../../components/auth/PasswordRules.jsx';
import Button from '../../../components/ui/Button.jsx';
import Alert from '../../../components/ui/Alert.jsx';
import { EmptyState, ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { getErrorMessage, getFieldErrors } from '../../../services/api.js';
import { adminService } from '../../../services/auth.service.js';
import { formatDate } from '../../../utils/format.js';
import { compact, validateEmail, validateName, validatePassword, validatePhone } from '../../../utils/validation.js';

const empty = { firstName: '', lastName: '', phone: '', email: '', password: '', position: '' };

/** Включение/отключение менеджера: отключённый не может войти, действующие сеансы прекращаются. */
function ManagerActive({ manager }) {
  const [active, setActive] = useState(manager.profile?.isActive ?? false);
  const [busy, setBusy] = useState(false);
  async function change(next) {
    setBusy(true);
    try {
      await adminPanelService.updateManager(manager.id, { isActive: next });
      setActive(next);
    } catch (err) {
      window.alert(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return <Toggle checked={active} onChange={change} disabled={busy} label={active ? 'Активен' : 'Отключён'} />;
}

/** Администратор: список менеджеров, создание аккаунта, включение/отключение. */
export default function ManagersPage() {
  useDocumentTitle('Менеджеры');
  const { data: managers, loading, error, reload } = useAsync(() => adminService.managers(), []);
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: null }));
  };

  async function onSubmit(e) {
    e.preventDefault();
    const found = compact({
      firstName: validateName(form.firstName, 'имя'),
      lastName: validateName(form.lastName, 'фамилию'),
      phone: validatePhone(form.phone),
      email: validateEmail(form.email),
      password: validatePassword(form.password),
    });
    setErrors(found);
    setResult(null);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const user = await adminService.createManager({ ...form, position: form.position.trim() || undefined });
      setForm(empty);
      setResult({
        type: 'success',
        text: `Менеджер ${user.firstName} ${user.lastName} создан. Передайте менеджеру почту ${user.email} и пароль лично (не через открытые каналы).`,
      });
      reload();
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      if (err.response?.status === 409) fieldErrors.email = err.response.data.message;
      setErrors(fieldErrors);
      setResult({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader title="Менеджеры" subtitle="Аккаунты менеджеров создаёт только администратор. Отключённый менеджер не может войти в систему." />
      <Panel>
        <div className="grid gap-8 xl:grid-cols-[1fr_1.1fr]">
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <h3 className="text-lg font-bold text-navy">Новый менеджер</h3>
            {result && <Alert type={result.type}>{result.text}</Alert>}
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Имя" value={form.firstName} onChange={update('firstName')} error={errors.firstName} />
              <FormField label="Фамилия" value={form.lastName} onChange={update('lastName')} error={errors.lastName} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Телефон"
                type="tel"
                placeholder="+996 555 123 456"
                value={form.phone}
                onChange={update('phone')}
                error={errors.phone}
              />
              <FormField
                label="Должность (необязательно)"
                placeholder="Менеджер проектов"
                value={form.position}
                onChange={update('position')}
                error={errors.position}
              />
            </div>
            <FormField
              label="Электронная почта"
              type="email"
              autoComplete="off"
              value={form.email}
              onChange={update('email')}
              error={errors.email}
            />
            <PasswordField
              label="Начальный пароль"
              autoComplete="new-password"
              value={form.password}
              onChange={update('password')}
              error={errors.password}
              hint={<PasswordRules value={form.password} />}
            />
            <Button type="submit" disabled={submitting}>
              {submitting ? <LoaderCircle className="animate-spin" size={18} /> : <UserPlus size={18} />}
              Создать менеджера
            </Button>
          </form>

          <div>
            <h3 className="text-lg font-bold text-navy">Менеджеры</h3>
            <div className="mt-4">
              {loading && <Spinner />}
              {error && <ErrorState message={error} onRetry={reload} />}
              {managers?.length === 0 && (
                <EmptyState icon={Users} title="Менеджеров пока нет" text="Создайте первого менеджера с помощью формы." />
              )}
              {managers?.length > 0 && (
                <ul className="divide-y divide-navy/10 rounded-2xl border border-navy/10">
                  {managers.map((m) => (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                      <div>
                        <p className="font-semibold text-navy">
                          {m.firstName} {m.lastName}
                        </p>
                        <p className="text-sm text-ink/60">
                          {m.email} · {m.phone}
                          {m.profile?.position && ` · ${m.profile.position}`}
                        </p>
                      </div>
                      <div className="text-right text-xs text-ink/50">
                        <ManagerActive manager={m} />
                        <p className="mt-1">с {formatDate(m.createdAt)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </Panel>
    </>
  );
}

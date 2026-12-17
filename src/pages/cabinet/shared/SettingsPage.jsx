import { useState } from 'react';
import { LoaderCircle, LogOut, MonitorSmartphone, Save } from 'lucide-react';
import { PageHeader, Panel } from '../../../components/dashboard/ui.jsx';
import FormField from '../../../components/ui/FormField.jsx';
import Button from '../../../components/ui/Button.jsx';
import Alert from '../../../components/ui/Alert.jsx';
import ChangePasswordForm from '../ChangePasswordForm.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { getErrorMessage, getFieldErrors } from '../../../services/api.js';
import { authService } from '../../../services/auth.service.js';
import { profileService } from '../../../services/cabinet.service.js';
import { formatDate } from '../../../utils/format.js';
import { ROLE_LABELS } from '../../../utils/roles.js';
import { compact, validateName, validatePhone } from '../../../utils/validation.js';

function ProfileForm() {
  const { user, setUser } = useAuth();
  const isCustomer = user.role === 'CUSTOMER';
  const [form, setForm] = useState({
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    city: user.profile?.city ?? '',
    address: user.profile?.address ?? '',
  });
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: null }));
    setResult(null);
  };

  async function onSubmit(e) {
    e.preventDefault();
    const found = compact({
      firstName: validateName(form.firstName, 'имя'),
      lastName: validateName(form.lastName, 'фамилию'),
      phone: validatePhone(form.phone),
    });
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const payload = { firstName: form.firstName, lastName: form.lastName, phone: form.phone };
      if (isCustomer) Object.assign(payload, { city: form.city, address: form.address });
      const { user: updated, message } = await profileService.update(payload);
      setUser(updated);
      setResult({ type: 'success', text: message });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setResult({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {result && <Alert type={result.type}>{result.text}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Имя" autoComplete="given-name" value={form.firstName} onChange={update('firstName')} error={errors.firstName} />
        <FormField label="Фамилия" autoComplete="family-name" value={form.lastName} onChange={update('lastName')} error={errors.lastName} />
      </div>
      <FormField label="Телефон" type="tel" autoComplete="tel" value={form.phone} onChange={update('phone')} error={errors.phone} />
      {isCustomer && (
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Город" autoComplete="address-level2" value={form.city} onChange={update('city')} error={errors.city} />
          <FormField label="Адрес (необязательно)" autoComplete="street-address" value={form.address} onChange={update('address')} error={errors.address} />
        </div>
      )}
      <Button type="submit" disabled={saving}>
        {saving ? <LoaderCircle className="animate-spin" size={18} /> : <Save size={18} />}
        Сохранить
      </Button>
    </form>
  );
}

function SessionActions() {
  const { logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function signOutEverywhere() {
    setBusy(true);
    setError(null);
    try {
      const { message } = await authService.logoutAll();
      logout({ to: '/login', state: { message } });
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-ink/70">
        «Выйти на всех устройствах» завершает вход везде, где вы входили в аккаунт, включая это устройство.
      </p>
      {error && <Alert type="error">{error}</Alert>}
      <div className="flex flex-wrap gap-3">
        <Button variant="outline-dark" onClick={() => logout()}>
          <LogOut size={18} /> Выйти
        </Button>
        <Button variant="ghost" onClick={signOutEverywhere} disabled={busy}>
          {busy ? <LoaderCircle className="animate-spin" size={18} /> : <MonitorSmartphone size={18} />}
          Выйти на всех устройствах
        </Button>
      </div>
    </div>
  );
}

/** Настройки аккаунта — общие для всех ролей. */
export default function SettingsPage() {
  useDocumentTitle('Настройки');
  const { user } = useAuth();
  return (
    <>
      <PageHeader
        title="Настройки"
        subtitle={`${ROLE_LABELS[user.role]} · ${user.email} · с ${formatDate(user.createdAt)}. Почту изменить нельзя — она используется для входа.`}
      />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Личные данные">
          <ProfileForm />
        </Panel>
        <Panel title="Смена пароля">
          <ChangePasswordForm />
        </Panel>
        <Panel title="Сеанс" className="xl:col-span-2">
          <SessionActions />
        </Panel>
      </div>
    </>
  );
}

import { useState } from 'react';
import { KeyRound, LoaderCircle } from 'lucide-react';
import PasswordField from '../../components/ui/PasswordField.jsx';
import PasswordRules from '../../components/auth/PasswordRules.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { getErrorMessage, getFieldErrors } from '../../services/api.js';
import { authService } from '../../services/auth.service.js';
import { compact, validateConfirm, validatePassword } from '../../utils/validation.js';

const empty = { currentPassword: '', password: '', passwordConfirm: '' };

export default function ChangePasswordForm() {
  const { applySession } = useAuth();
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: null }));
    setResult(null);
  };

  async function onSubmit(e) {
    e.preventDefault();
    const found = compact({
      currentPassword: !form.currentPassword && 'Укажите текущий пароль',
      password: validatePassword(form.password),
      passwordConfirm: validateConfirm(form.password, form.passwordConfirm),
    });
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const data = await authService.changePassword(form);
      applySession(data); // сервер выдал новый токен, старые сеансы завершены
      setForm(empty);
      setResult({ type: 'success', text: 'Пароль изменён. На других устройствах потребуется войти заново.' });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setResult({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {result && <Alert type={result.type}>{result.text}</Alert>}
      <PasswordField
        label="Текущий пароль"
        autoComplete="current-password"
        value={form.currentPassword}
        onChange={update('currentPassword')}
        error={errors.currentPassword}
      />
      <PasswordField
        label="Новый пароль"
        autoComplete="new-password"
        value={form.password}
        onChange={update('password')}
        error={errors.password}
        hint={<PasswordRules value={form.password} />}
      />
      <PasswordField
        label="Повторите новый пароль"
        autoComplete="new-password"
        value={form.passwordConfirm}
        onChange={update('passwordConfirm')}
        error={errors.passwordConfirm}
      />
      <Button type="submit" variant="dark" disabled={submitting}>
        {submitting ? <LoaderCircle className="animate-spin" size={18} /> : <KeyRound size={18} />}
        Изменить пароль
      </Button>
    </form>
  );
}

import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, LoaderCircle } from 'lucide-react';
import AuthCard from '../../components/auth/AuthCard.jsx';
import PasswordRules from '../../components/auth/PasswordRules.jsx';
import PasswordField from '../../components/ui/PasswordField.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { getErrorMessage, getFieldErrors } from '../../services/api.js';
import { authService } from '../../services/auth.service.js';
import { compact, validateConfirm, validatePassword } from '../../utils/validation.js';

export default function ResetPasswordPage() {
  useDocumentTitle('Новый пароль');
  const [params] = useSearchParams();
  const token = params.get('token');
  const navigate = useNavigate();
  const { status, logout } = useAuth();
  const [form, setForm] = useState({ password: '', passwordConfirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const requestNew = (
    <Link to="/forgot-password" className="font-bold text-accent-dark hover:underline">
      Запросить новую ссылку
    </Link>
  );

  if (!token) {
    return (
      <AuthCard title="Ссылка недействительна" footer={requestNew}>
        <Alert type="error">
          В ссылке нет кода восстановления. Откройте ссылку из письма полностью или запросите новую.
        </Alert>
      </AuthCard>
    );
  }

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: null }));
  };

  async function onSubmit(e) {
    e.preventDefault();
    const found = compact({
      password: validatePassword(form.password),
      passwordConfirm: validateConfirm(form.password, form.passwordConfirm),
    });
    setErrors(found);
    setServerError(null);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const { message } = await authService.resetPassword({ token, ...form });
      // Сервер завершил все сеансы этого аккаунта — выходим и здесь
      if (status === 'authenticated') logout();
      navigate('/login', { replace: true, state: { message } });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <AuthCard
      title="Новый пароль"
      subtitle="Придумайте новый пароль. После сохранения вход на других устройствах будет завершён."
      footer={requestNew}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {serverError && <Alert type="error">{serverError}</Alert>}
        <PasswordField
          label="Новый пароль"
          name="password"
          autoComplete="new-password"
          value={form.password}
          onChange={update('password')}
          error={errors.password}
          hint={<PasswordRules value={form.password} />}
        />
        <PasswordField
          label="Повторите пароль"
          name="passwordConfirm"
          autoComplete="new-password"
          value={form.passwordConfirm}
          onChange={update('passwordConfirm')}
          error={errors.passwordConfirm}
        />
        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? <LoaderCircle className="animate-spin" size={20} /> : <KeyRound size={20} />}
          {submitting ? 'Сохраняем…' : 'Сохранить пароль'}
        </Button>
      </form>
    </AuthCard>
  );
}

import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { LoaderCircle, LogIn } from 'lucide-react';
import AuthCard from '../../components/auth/AuthCard.jsx';
import FormField from '../../components/ui/FormField.jsx';
import PasswordField from '../../components/ui/PasswordField.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { getErrorMessage } from '../../services/api.js';
import { compact } from '../../utils/validation.js';

export default function LoginPage() {
  useDocumentTitle('Вход');
  const { login, notice, clearNotice } = useAuth();
  const location = useLocation();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ email: location.state?.email ?? '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Сообщение после сброса пароля / из-за чего завершился сеанс
  const info = location.state?.message ?? notice;
  const fromProtected = params.get('next') && !info;

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: null }));
  };

  async function onSubmit(e) {
    e.preventDefault();
    const found = compact({
      email: !form.email.trim() && 'Укажите электронную почту',
      password: !form.password && 'Укажите пароль',
    });
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    setServerError(null);
    clearNotice();
    try {
      // После успешного входа GuestOnly сам переведёт на ?next или в кабинет
      await login(form.email, form.password);
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <AuthCard
      title="Вход в личный кабинет"
      subtitle="Для заказчиков, мастеров, менеджеров и администраторов"
      footer={
        <>
          Нет аккаунта?{' '}
          <Link to={params.get('next') ? `/register?next=${encodeURIComponent(params.get('next'))}` : '/register'} className="font-bold text-accent-dark hover:underline">
            Зарегистрироваться
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {info && <Alert type={location.state?.message ? 'success' : 'info'}>{info}</Alert>}
        {fromProtected && <Alert>Войдите, чтобы открыть эту страницу.</Alert>}
        {serverError && <Alert type="error">{serverError}</Alert>}

        <FormField
          label="Электронная почта"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="name@example.com"
          value={form.email}
          onChange={update('email')}
          error={errors.email}
        />
        <div>
          <PasswordField
            label="Пароль"
            name="password"
            autoComplete="current-password"
            value={form.password}
            onChange={update('password')}
            error={errors.password}
          />
          <div className="mt-2 text-right">
            <Link to="/forgot-password" className="text-sm font-semibold text-accent-dark hover:underline">
              Забыли пароль?
            </Link>
          </div>
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? <LoaderCircle className="animate-spin" size={20} /> : <LogIn size={20} />}
          {submitting ? 'Входим…' : 'Войти'}
        </Button>
      </form>
    </AuthCard>
  );
}

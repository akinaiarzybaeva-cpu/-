import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { HardHat, House, LoaderCircle, UserPlus } from 'lucide-react';
import AuthCard from '../../components/auth/AuthCard.jsx';
import PasswordRules from '../../components/auth/PasswordRules.jsx';
import FormField from '../../components/ui/FormField.jsx';
import PasswordField from '../../components/ui/PasswordField.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { getErrorMessage, getFieldErrors } from '../../services/api.js';
import {
  compact,
  validateConfirm,
  validateEmail,
  validateName,
  validatePassword,
  validatePhone,
} from '../../utils/validation.js';

// Самостоятельно можно зарегистрироваться только заказчиком или мастером
const roles = [
  { value: 'CUSTOMER', param: 'customer', icon: House, title: 'Я заказчик', text: 'Хочу заказать ремонт или строительство' },
  { value: 'MASTER', param: 'master', icon: HardHat, title: 'Я мастер', text: 'Хочу получать заказы от BuildPro' },
];

const empty = { firstName: '', lastName: '', phone: '', email: '', password: '', passwordConfirm: '' };

export default function RegisterPage() {
  useDocumentTitle('Регистрация');
  const { register } = useAuth();
  const [params, setParams] = useSearchParams();
  const role = params.get('role') === 'master' ? 'MASTER' : 'CUSTOMER';
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Роль меняется без потери ?next (адреса, куда вернуться после регистрации)
  const selectRole = (r) =>
    setParams(
      (p) => {
        const nextParams = new URLSearchParams(p);
        nextParams.set('role', r.param);
        return nextParams;
      },
      { replace: true },
    );
  const next = params.get('next');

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
      passwordConfirm: validateConfirm(form.password, form.passwordConfirm),
    });
    setErrors(found);
    setServerError(null);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      await register({ ...form, role }); // после успеха GuestOnly переведёт в кабинет
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      if (err.response?.status === 409) fieldErrors.email = err.response.data.message;
      setErrors(fieldErrors);
      setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <AuthCard
      title="Регистрация"
      subtitle="Создайте аккаунт за минуту — это бесплатно"
      footer={
        <>
          Уже есть аккаунт?{' '}
          <Link to={next ? `/login?next=${encodeURIComponent(next)}` : '/login'} className="font-bold text-accent-dark hover:underline">
            Войти
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-navy">Кто вы?</legend>
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup">
            {roles.map((r) => {
              const active = role === r.value;
              const Icon = r.icon;
              return (
                <button
                  key={r.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => selectRole(r)}
                  className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition ${
                    active ? 'border-accent bg-accent/5' : 'border-navy/10 hover:border-navy/25'
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      active ? 'bg-accent text-navy' : 'bg-surface text-navy/60'
                    }`}
                  >
                    <Icon size={20} />
                  </span>
                  <span>
                    <span className="block font-bold text-navy">{r.title}</span>
                    <span className="block text-sm leading-snug text-ink/60">{r.text}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {role === 'MASTER' && (
            <p className="mt-3 text-sm text-ink/65">
              После регистрации заполните профиль: администратор проверит его, и только после этого менеджеры смогут
              назначать вам заказы.
            </p>
          )}
        </fieldset>

        {serverError && <Alert type="error">{serverError}</Alert>}

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            label="Имя"
            name="firstName"
            autoComplete="given-name"
            value={form.firstName}
            onChange={update('firstName')}
            error={errors.firstName}
          />
          <FormField
            label="Фамилия"
            name="lastName"
            autoComplete="family-name"
            value={form.lastName}
            onChange={update('lastName')}
            error={errors.lastName}
          />
        </div>
        <FormField
          label="Телефон"
          type="tel"
          name="phone"
          autoComplete="tel"
          inputMode="tel"
          placeholder="+996 555 123 456"
          value={form.phone}
          onChange={update('phone')}
          error={errors.phone}
        />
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
        <PasswordField
          label="Пароль"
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
          {submitting ? <LoaderCircle className="animate-spin" size={20} /> : <UserPlus size={20} />}
          {submitting ? 'Создаём аккаунт…' : 'Зарегистрироваться'}
        </Button>
        <p className="text-center text-xs text-ink/50">
          Аккаунты менеджеров создаёт администратор — зарегистрироваться менеджером самостоятельно нельзя.
        </p>
      </form>
    </AuthCard>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LoaderCircle, MailCheck, Send } from 'lucide-react';
import AuthCard from '../../components/auth/AuthCard.jsx';
import FormField from '../../components/ui/FormField.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { getErrorMessage, getFieldErrors } from '../../services/api.js';
import { authService } from '../../services/auth.service.js';
import { validateEmail } from '../../utils/validation.js';

export default function ForgotPasswordPage() {
  useDocumentTitle('Восстановление пароля');
  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);
  const [serverError, setServerError] = useState(null);
  const [sent, setSent] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const found = validateEmail(email);
    setError(found);
    setServerError(null);
    if (found) return;

    setSubmitting(true);
    try {
      const { message } = await authService.forgotPassword(email);
      setSent(message);
    } catch (err) {
      setError(getFieldErrors(err).email ?? null);
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  const back = (
    <Link to="/login" className="font-bold text-accent-dark hover:underline">
      Вернуться ко входу
    </Link>
  );

  if (sent) {
    return (
      <AuthCard title="Проверьте почту" footer={back}>
        <div className="flex flex-col items-center text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-success/10 text-success">
            <MailCheck size={32} />
          </span>
          <p className="mt-4 text-ink/75">{sent}</p>
          <p className="mt-2 text-sm text-ink/55">Ссылка действует 60 минут. Не забудьте проверить папку «Спам».</p>
          {import.meta.env.DEV && (
            <Alert className="mt-5 text-left">
              Режим разработки: если SMTP не настроен в backend/.env, письмо не отправляется, а ссылка выводится в окне
              «BuildPro API».
            </Alert>
          )}
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Восстановление пароля"
      subtitle="Укажите почту, с которой вы регистрировались, — мы отправим ссылку для создания нового пароля."
      footer={back}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {serverError && <Alert type="error">{serverError}</Alert>}
        <FormField
          label="Электронная почта"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="name@example.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(null);
          }}
          error={error}
        />
        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? <LoaderCircle className="animate-spin" size={20} /> : <Send size={20} />}
          {submitting ? 'Отправляем…' : 'Отправить ссылку'}
        </Button>
      </form>
    </AuthCard>
  );
}

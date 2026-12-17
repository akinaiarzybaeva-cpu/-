import { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessagesSquare, Phone, Send } from 'lucide-react';
import Container from '../ui/Container.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';
import Button from '../ui/Button.jsx';
import FormField from '../ui/FormField.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { publicService } from '../../services/public.service.js';
import { getErrorMessage } from '../../services/api.js';
import OrderButton from '../orders/OrderButton.jsx';

const initial = { name: '', phone: '', email: '', message: '' };

// Та же проверка, что и на сервере (сервер проверяет повторно и является источником истины)
function validate(form) {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = 'Укажите имя (минимум 2 символа)';
  if (!/^\+?[\d\s()-]{7,20}$/.test(form.phone.trim())) errors.phone = 'Укажите корректный номер телефона';
  if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
    errors.email = 'Укажите корректную электронную почту';
  if (form.message.trim().length < 10) errors.message = 'Опишите вопрос подробнее (минимум 10 символов)';
  return errors;
}

function ContactForm() {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ sending: false, success: '', error: '' });

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setStatus({ sending: true, success: '', error: '' });
    try {
      const result = await publicService.sendContact(form);
      setForm(initial);
      setStatus({ sending: false, success: result.message, error: '' });
    } catch (error) {
      const fieldErrors = Object.fromEntries((error.response?.data?.errors ?? []).map((x) => [x.field, x.message]));
      setErrors(fieldErrors);
      setStatus({ sending: false, success: '', error: getErrorMessage(error) });
    }
  };

  if (status.success) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 rounded-3xl bg-white p-10 text-center shadow-xl shadow-navy/5" role="status">
        <CheckCircle2 size={56} className="text-success" />
        <h3 className="text-2xl font-extrabold text-navy">Обращение отправлено</h3>
        <p className="max-w-sm text-ink/70">{status.success}</p>
        <Button variant="outline-dark" onClick={() => setStatus({ sending: false, success: '', error: '' })}>
          Отправить ещё одно
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="rounded-3xl bg-white p-6 shadow-xl shadow-navy/5 sm:p-8">
      <h3 className="text-xl font-extrabold text-navy">Напишите нам</h3>
      <p className="mt-1 text-ink/60">Ответим на вопросы о платформе, услугах и сотрудничестве.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <FormField label="Имя" name="name" autoComplete="name" value={form.name} onChange={update('name')} error={errors.name} placeholder="Как к вам обращаться" />
        <FormField label="Телефон" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={update('phone')} error={errors.phone} placeholder="+996 555 123 456" />
        <FormField
          className="sm:col-span-2"
          label="Электронная почта (необязательно)"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={update('email')}
          error={errors.email}
          placeholder="name@example.com"
        />
        <FormField
          className="sm:col-span-2"
          textarea
          label="Сообщение"
          name="message"
          value={form.message}
          onChange={update('message')}
          error={errors.message}
          placeholder="Опишите ваш вопрос"
          maxLength={2000}
        />
      </div>
      {status.error && (
        <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {status.error}
        </p>
      )}
      <Button type="submit" size="lg" className="mt-6 w-full sm:w-auto" disabled={status.sending}>
        <Send size={18} /> {status.sending ? 'Отправляем…' : 'Отправить сообщение'}
      </Button>
      <p className="mt-3 text-xs text-ink/45">Нажимая кнопку, вы соглашаетесь на обработку указанных данных для ответа на обращение.</p>
    </form>
  );
}

function InfoRow({ icon: Icon, label, children }) {
  return (
    <li className="flex items-start gap-4">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-accent">
        <Icon size={22} />
      </span>
      <span>
        <span className="block text-sm text-white/55">{label}</span>
        <span className="block font-semibold text-white">{children}</span>
      </span>
    </li>
  );
}

export default function Contacts() {
  const { data: settings } = useAsync(() => publicService.settings());
  const contacts = settings?.contacts;
  const hasContacts = contacts && (contacts.phone || contacts.email || contacts.address || contacts.hours);

  return (
    <section id="contacts" className="py-20 lg:py-28">
      <Container className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <div className="flex flex-col rounded-3xl bg-navy p-8 text-white sm:p-10">
          <SectionHeading
            light
            align="left"
            eyebrow="Контакты"
            title="Свяжитесь с нами"
            subtitle="Заказчикам удобнее всего оставить заявку в личном кабинете — так её сразу получит менеджер."
          />
          {hasContacts ? (
            <ul className="mt-8 space-y-5">
              {contacts.phone && (
                <InfoRow icon={Phone} label="Телефон">
                  <a href={`tel:${contacts.phone.replace(/[^\d+]/g, '')}`} className="hover:text-accent">
                    {contacts.phone}
                  </a>
                </InfoRow>
              )}
              {contacts.email && (
                <InfoRow icon={Mail} label="Электронная почта">
                  <a href={`mailto:${contacts.email}`} className="hover:text-accent">
                    {contacts.email}
                  </a>
                </InfoRow>
              )}
              {contacts.address && <InfoRow icon={MapPin} label="Адрес">{contacts.address}</InfoRow>}
              {contacts.hours && <InfoRow icon={Clock} label="Режим работы">{contacts.hours}</InfoRow>}
            </ul>
          ) : (
            <ul className="mt-8 space-y-5">
              <InfoRow icon={MessagesSquare} label="Онлайн">Форма обратной связи на этой странице</InfoRow>
              <InfoRow icon={Clock} label="Ответ">Менеджер свяжется с вами по указанному телефону</InfoRow>
            </ul>
          )}
          <div className="mt-auto pt-10">
            <OrderButton size="lg" className="w-full">
              Оставить заявку на работы
            </OrderButton>
          </div>
        </div>
        <ContactForm />
      </Container>
    </section>
  );
}

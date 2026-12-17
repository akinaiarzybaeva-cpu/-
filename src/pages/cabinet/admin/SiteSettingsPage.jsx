import { useState } from 'react';
import { LoaderCircle, Save } from 'lucide-react';
import { PageHeader, Panel } from '../../../components/dashboard/ui.jsx';
import FormField from '../../../components/ui/FormField.jsx';
import Button from '../../../components/ui/Button.jsx';
import Alert from '../../../components/ui/Alert.jsx';
import { ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { getErrorMessage, getFieldErrors } from '../../../services/api.js';
import { adminPanelService } from '../../../services/cabinet.service.js';
import { invalidatePublicCache } from '../../../services/public.service.js';

const contactFields = [
  { key: 'phone', label: 'Телефон', placeholder: '+996 555 123 456' },
  { key: 'email', label: 'Электронная почта', placeholder: 'info@buildpro.kg' },
  { key: 'address', label: 'Адрес офиса', placeholder: 'г. Бишкек, ул. …' },
  { key: 'hours', label: 'Режим работы', placeholder: 'Пн–Пт 9:00–18:00' },
];
const socialFields = [
  { key: 'telegram', label: 'Telegram', placeholder: 'https://t.me/…' },
  { key: 'whatsapp', label: 'WhatsApp', placeholder: 'https://wa.me/996…' },
  { key: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/…' },
  { key: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@…' },
];

function SettingsForm({ initial }) {
  const fill = (fields, src) => Object.fromEntries(fields.map((f) => [f.key, src?.[f.key] ?? '']));
  const [contacts, setContacts] = useState(() => fill(contactFields, initial.contacts));
  const [socials, setSocials] = useState(() => fill(socialFields, initial.socials));
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const found = {};
    for (const f of socialFields) {
      if (socials[f.key].trim() && !/^https:\/\/\S+$/.test(socials[f.key].trim())) found[`socials.${f.key}`] = 'Ссылка должна начинаться с https://';
    }
    setErrors(found);
    setResult(null);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const { message } = await adminPanelService.saveSettings({ contacts, socials });
      invalidatePublicCache('settings');
      setResult({ type: 'success', text: `${message}. Изменения уже видны на сайте.` });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setResult({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Контакты">
          <p className="mb-4 text-sm text-ink/60">Показываются в разделе «Контакты» на главной и в подвале сайта. Пустые поля скрываются.</p>
          <div className="space-y-4">
            {contactFields.map((f) => (
              <FormField
                key={f.key}
                label={f.label}
                placeholder={f.placeholder}
                value={contacts[f.key]}
                onChange={(e) => setContacts((c) => ({ ...c, [f.key]: e.target.value }))}
                error={errors[`contacts.${f.key}`]}
              />
            ))}
          </div>
        </Panel>
        <Panel title="Социальные сети">
          <p className="mb-4 text-sm text-ink/60">Иконки появятся в подвале сайта только для заполненных ссылок.</p>
          <div className="space-y-4">
            {socialFields.map((f) => (
              <FormField
                key={f.key}
                label={f.label}
                placeholder={f.placeholder}
                inputMode="url"
                value={socials[f.key]}
                onChange={(e) => setSocials((s) => ({ ...s, [f.key]: e.target.value }))}
                error={errors[`socials.${f.key}`]}
              />
            ))}
          </div>
        </Panel>
      </div>
      {result && <Alert type={result.type}>{result.text}</Alert>}
      <Button type="submit" size="lg" disabled={saving}>
        {saving ? <LoaderCircle size={20} className="animate-spin" /> : <Save size={20} />} Сохранить
      </Button>
    </form>
  );
}

export default function SiteSettingsPage() {
  useDocumentTitle('Контакты сайта');
  const { data, loading, error, reload } = useAsync(() => adminPanelService.settings());
  return (
    <>
      <PageHeader title="Контакты и соцсети сайта" subtitle="Данные, которые видят все посетители BuildPro." />
      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && <SettingsForm initial={data} />}
    </>
  );
}

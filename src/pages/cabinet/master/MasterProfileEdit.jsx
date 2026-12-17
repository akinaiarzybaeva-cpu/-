import { useRef, useState } from 'react';
import { Camera, LoaderCircle, Save, Trash2 } from 'lucide-react';
import { Avatar, PageHeader, Panel, Toggle } from '../../../components/dashboard/ui.jsx';
import FormField from '../../../components/ui/FormField.jsx';
import Button from '../../../components/ui/Button.jsx';
import Alert from '../../../components/ui/Alert.jsx';
import { ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { CategoryIcon } from '../../../utils/icons.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { getErrorMessage, getFieldErrors } from '../../../services/api.js';
import { masterService } from '../../../services/cabinet.service.js';
import { publicService } from '../../../services/public.service.js';

const MAX_MB = 5;

function AvatarUploader({ profile }) {
  const { refreshUser } = useAuth();
  const input = useRef(null);
  const [url, setUrl] = useState(profile.avatarUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) return setError(`Файл больше ${MAX_MB} МБ`);
    setBusy(true);
    setError(null);
    try {
      const { avatarUrl } = await masterService.uploadAvatar(file);
      setUrl(avatarUrl);
      refreshUser().catch(() => {});
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await masterService.deleteAvatar();
      setUrl(null);
      refreshUser().catch(() => {});
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-5">
      <Avatar src={url} firstName={profile.firstName} lastName={profile.lastName} size="lg" />
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onFile} />
          <Button variant="dark" size="sm" onClick={() => input.current.click()} disabled={busy}>
            {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Camera size={16} />}
            {url ? 'Заменить фото' : 'Загрузить фото'}
          </Button>
          {url && (
            <Button variant="ghost" size="sm" onClick={remove} disabled={busy}>
              <Trash2 size={16} /> Удалить
            </Button>
          )}
        </div>
        <p className="text-xs text-ink/50">JPG, PNG или WebP, до {MAX_MB} МБ. Лицо крупным планом, без логотипов.</p>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}

function ProfileForm({ profile, categories }) {
  const [form, setForm] = useState({
    city: profile.city ?? '',
    experienceYears: String(profile.experienceYears ?? 0),
    skills: profile.skills ?? '',
    about: profile.about ?? '',
    priceFrom: profile.priceFrom != null ? String(profile.priceFrom) : '',
    priceUnit: profile.priceUnit ?? '',
    schedule: profile.schedule ?? '',
    isAvailable: profile.isAvailable,
    specializationIds: profile.specializations.map((s) => s.id),
  });
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((er) => ({ ...er, [field]: null }));
    setResult(null);
  };
  const update = (field) => (e) => set(field, e.target.value);
  const toggleSpec = (id) =>
    set(
      'specializationIds',
      form.specializationIds.includes(id) ? form.specializationIds.filter((x) => x !== id) : [...form.specializationIds, id],
    );

  async function onSubmit(e) {
    e.preventDefault();
    const found = {};
    if (!/^\d{1,2}$/.test(form.experienceYears.trim()) || Number(form.experienceYears) > 60) found.experienceYears = 'Целое число от 0 до 60';
    if (form.priceFrom.trim() && !(Number(form.priceFrom) >= 0)) found.priceFrom = 'Укажите цену числом';
    if (form.specializationIds.length > 10) found.specializationIds = 'Не больше 10 специализаций';
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const { message } = await masterService.updateProfile({
        ...form,
        experienceYears: Number(form.experienceYears),
        priceFrom: form.priceFrom.trim() === '' ? null : Number(form.priceFrom),
      });
      setResult({ type: 'success', text: message });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setResult({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Panel title="Специализации">
        <p className="mb-3 text-sm text-ink/60">Выберите направления, в которых вы работаете (до 10).</p>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((c) => {
            const on = form.specializationIds.includes(c.id);
            return (
              <label
                key={c.id}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 px-3 py-2.5 transition ${
                  on ? 'border-accent bg-accent/5' : 'border-navy/10 hover:border-navy/25'
                }`}
              >
                <input type="checkbox" className="sr-only" checked={on} onChange={() => toggleSpec(c.id)} />
                <CategoryIcon name={c.icon} size={18} className={on ? 'text-accent-dark' : 'text-navy/40'} />
                <span className="text-sm font-semibold text-navy">{c.name}</span>
              </label>
            );
          })}
        </div>
        {errors.specializationIds && <p className="mt-2 text-sm text-red-600">{errors.specializationIds}</p>}
      </Panel>

      <Panel title="О работе">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Город" placeholder="Бишкек" value={form.city} onChange={update('city')} error={errors.city} />
          <FormField label="Опыт работы, лет" inputMode="numeric" value={form.experienceYears} onChange={update('experienceYears')} error={errors.experienceYears} />
        </div>
        <FormField
          className="mt-4"
          label="О себе"
          textarea
          placeholder="Чем занимаетесь, какие объекты выполняли, чем отличается ваша работа"
          value={form.about}
          onChange={update('about')}
          error={errors.about}
          maxLength={2000}
        />
        <FormField
          className="mt-4"
          label="Навыки"
          placeholder="Например: монолит, кладка газоблока, гидроизоляция"
          value={form.skills}
          onChange={update('skills')}
          error={errors.skills}
          maxLength={500}
        />
      </Panel>

      <Panel title="Цены и график">
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Цена от, сом" inputMode="decimal" value={form.priceFrom} onChange={update('priceFrom')} error={errors.priceFrom} />
          <FormField label="За что" placeholder="за м², за час, за объект" value={form.priceUnit} onChange={update('priceUnit')} error={errors.priceUnit} />
          <FormField label="График работы" placeholder="Пн–Сб, 9:00–19:00" value={form.schedule} onChange={update('schedule')} error={errors.schedule} />
        </div>
        <div className="mt-5">
          <Toggle
            checked={form.isAvailable}
            onChange={(v) => set('isAvailable', v)}
            label="Принимаю новые заказы"
            description="Если выключить, менеджеры не будут предлагать вам новые заказы."
          />
        </div>
      </Panel>

      {result && <Alert type={result.type}>{result.text}</Alert>}
      <Button type="submit" size="lg" disabled={saving}>
        {saving ? <LoaderCircle size={20} className="animate-spin" /> : <Save size={20} />}
        Сохранить анкету
      </Button>
    </form>
  );
}

export default function MasterProfileEdit() {
  useDocumentTitle('Анкета мастера');
  const profile = useAsync(() => masterService.profile());
  const categories = useAsync(() => publicService.categories());

  if (profile.loading || categories.loading) return <Spinner />;
  if (profile.error || categories.error) {
    return <ErrorState message={profile.error ?? categories.error} onRetry={() => {
          profile.reload();
          categories.reload();
        }} />;
  }

  return (
    <>
      <PageHeader title="Анкета мастера" subtitle="Эти данные видят заказчики в каталоге (кроме телефона и почты) и менеджеры при подборе мастера." />
      <Panel title="Фото профиля" className="mb-6">
        <AvatarUploader profile={profile.data} />
      </Panel>
      <ProfileForm profile={profile.data} categories={categories.data} />
    </>
  );
}

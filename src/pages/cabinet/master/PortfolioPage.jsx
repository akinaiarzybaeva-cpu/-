import { useState } from 'react';
import { Images, LoaderCircle, Plus, Trash2 } from 'lucide-react';
import { Badge, Dialog, PageHeader, SelectField } from '../../../components/dashboard/ui.jsx';
import FormField from '../../../components/ui/FormField.jsx';
import Button from '../../../components/ui/Button.jsx';
import Alert from '../../../components/ui/Alert.jsx';
import PhotoPicker from '../../../components/ui/PhotoPicker.jsx';
import { EmptyState, ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { getErrorMessage, getFieldErrors } from '../../../services/api.js';
import { masterService } from '../../../services/cabinet.service.js';
import { publicService } from '../../../services/public.service.js';
import { formatDate } from '../../../utils/format.js';

function AddWorkForm({ categories, onCreated, onCancel }) {
  const [form, setForm] = useState({ title: '', description: '', categoryId: '' });
  const [photos, setPhotos] = useState([]);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: null }));
  };

  async function onSubmit(e) {
    e.preventDefault();
    const found = {};
    if (form.title.trim().length < 2) found.title = 'Название: минимум 2 символа';
    if (!photos.length) found.photos = 'Добавьте хотя бы одно фото';
    setErrors(found);
    setServerError(null);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      onCreated(await masterService.createPortfolio({ ...form, photos }));
    } catch (err) {
      setErrors(getFieldErrors(err));
      setServerError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {serverError && <Alert type="error">{serverError}</Alert>}
      <FormField label="Название работы" placeholder="Ремонт ванной комнаты, 6 м²" value={form.title} onChange={update('title')} error={errors.title} maxLength={120} />
      <SelectField label="Направление" value={form.categoryId} onChange={update('categoryId')}>
        <option value="">Не указано</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </SelectField>
      <FormField label="Описание (необязательно)" textarea value={form.description} onChange={update('description')} maxLength={1000} />
      <PhotoPicker
        files={photos}
        onChange={(next) => {
          setPhotos(next);
          setErrors((er) => ({ ...er, photos: null }));
        }}
        error={errors.photos}
        onError={(msg) => setErrors((er) => ({ ...er, photos: msg }))}
      />
      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={saving}>
          {saving ? <LoaderCircle size={18} className="animate-spin" /> : <Plus size={18} />}
          {saving ? 'Загружаем…' : 'Добавить работу'}
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={saving}>
          Отмена
        </Button>
      </div>
    </form>
  );
}

export default function PortfolioPage() {
  useDocumentTitle('Портфолио');
  const profile = useAsync(() => masterService.profile());
  const categories = useAsync(() => publicService.categories());
  const [added, setAdded] = useState([]);
  const [deleted, setDeleted] = useState(() => new Set());
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState(null);

  if (profile.loading || categories.loading) return <Spinner />;
  if (profile.error || categories.error) return <ErrorState message={profile.error ?? categories.error} onRetry={profile.reload} />;

  const items = [...added, ...profile.data.portfolio].filter((p) => !deleted.has(p.id));

  async function remove(item) {
    if (!window.confirm(`Удалить «${item.title}» из портфолио? Фотографии будут удалены.`)) return;
    setBusyId(item.id);
    try {
      await masterService.deletePortfolio(item.id);
      setDeleted((s) => new Set(s).add(item.id));
    } catch (err) {
      window.alert(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  const addButton = (
    <Button onClick={() => setAdding(true)}>
      <Plus size={18} /> Добавить работу
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Портфолио"
        subtitle="Фото выполненных работ. После подтверждения анкеты они появятся на вашей странице и в разделе «Последние проекты» на главной."
        actions={items.length > 0 && addButton}
      />
      {items.length === 0 ? (
        <EmptyState icon={Images} title="Портфолио пока пустое" text="Добавьте 2–3 работы с фотографиями — так менеджеру проще выбрать вас." action={addButton} />
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <li key={item.id} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-navy/5">
              <div className="grid grid-cols-3 gap-0.5">
                {item.photos.slice(0, 3).map((p, i) => (
                  <img key={p.id} src={p.url} alt="" className={`aspect-square w-full object-cover ${i === 0 ? 'col-span-3 aspect-[4/3]' : ''}`} loading="lazy" />
                ))}
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-navy">{item.title}</h3>
                  <button
                    type="button"
                    onClick={() => remove(item)}
                    disabled={busyId === item.id}
                    aria-label={`Удалить «${item.title}»`}
                    className="rounded-lg p-1.5 text-ink/40 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                  >
                    {busyId === item.id ? <LoaderCircle size={16} className="animate-spin" /> : <Trash2 size={16} />}
                  </button>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink/50">
                  {item.category && <Badge>{item.category.name}</Badge>}
                  <span>{item.photos.length} фото · {formatDate(item.createdAt)}</span>
                </div>
                {item.description && <p className="mt-2 line-clamp-3 text-sm text-ink/65">{item.description}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={adding} title="Новая работа" onClose={() => setAdding(false)}>
        <AddWorkForm
          categories={categories.data}
          onCancel={() => setAdding(false)}
          onCreated={(item) => {
            setAdded((a) => [item, ...a]);
            setAdding(false);
          }}
        />
      </Dialog>
    </>
  );
}

import { useState } from 'react';
import { ChevronDown, LoaderCircle, Pencil, Plus } from 'lucide-react';
import { Badge, Dialog, PageHeader, SelectField, Toggle } from '../../../components/dashboard/ui.jsx';
import FormField from '../../../components/ui/FormField.jsx';
import Button from '../../../components/ui/Button.jsx';
import Alert from '../../../components/ui/Alert.jsx';
import { ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { CategoryIcon } from '../../../utils/icons.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { getErrorMessage, getFieldErrors } from '../../../services/api.js';
import { adminPanelService } from '../../../services/cabinet.service.js';
import { invalidatePublicCache } from '../../../services/public.service.js';
import { formatMoney } from '../../../utils/format.js';

const ICONS = [
  ['House', 'Дом'],
  ['Layers', 'Слои / фундамент'],
  ['Triangle', 'Кровля'],
  ['Building2', 'Квартира'],
  ['PaintRoller', 'Отделка'],
  ['Zap', 'Электрика'],
  ['Droplets', 'Сантехника'],
  ['DoorOpen', 'Окна и двери'],
  ['Building', 'Фасад'],
  ['Trees', 'Участок'],
  ['Hammer', 'Инструменты'],
];

/** Форма категории: создание (category = null) или редактирование. */
function CategoryForm({ category, onSaved, onCancel }) {
  const [form, setForm] = useState({
    name: category?.name ?? '',
    description: category?.description ?? '',
    icon: category?.icon ?? 'Hammer',
    isActive: category?.isActive ?? true,
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    if (form.name.trim().length < 2) return setErrors({ name: 'Минимум 2 символа' });
    setSaving(true);
    setServerError(null);
    try {
      const saved = category ? await adminPanelService.updateCategory(category.id, form) : await adminPanelService.createCategory(form);
      invalidatePublicCache('categories');
      onSaved(saved);
    } catch (err) {
      setErrors(getFieldErrors(err));
      setServerError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {serverError && <Alert type="error">{serverError}</Alert>}
      <FormField label="Название" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} error={errors.name} maxLength={80} />
      <FormField label="Описание" textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} error={errors.description} maxLength={500} />
      <div className="flex items-end gap-3">
        <SelectField label="Иконка" className="flex-1" value={form.icon} onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}>
          {ICONS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </SelectField>
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-accent-dark">
          <CategoryIcon name={form.icon} size={22} />
        </span>
      </div>
      <Toggle checked={form.isActive} onChange={(v) => setForm((f) => ({ ...f, isActive: v }))} label="Показывать на сайте" description="Скрытая категория не видна в каталоге и не выбирается мастерами." />
      {category && <p className="text-xs text-ink/50">Адрес страницы: /services/{category.slug} (не меняется, чтобы не ломать ссылки).</p>}
      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={saving}>
          {saving && <LoaderCircle size={18} className="animate-spin" />} {category ? 'Сохранить' : 'Создать категорию'}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Отмена
        </Button>
      </div>
    </form>
  );
}

/** Форма услуги внутри категории. */
function ServiceForm({ categoryId, service, onSaved, onCancel }) {
  const [form, setForm] = useState({
    name: service?.name ?? '',
    description: service?.description ?? '',
    priceFrom: service?.priceFrom != null ? String(service.priceFrom) : '',
    priceUnit: service?.priceUnit ?? '',
    isActive: service?.isActive ?? true,
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    const found = {};
    if (form.name.trim().length < 2) found.name = 'Минимум 2 символа';
    if (form.priceFrom.trim() && !(Number(form.priceFrom) >= 0)) found.priceFrom = 'Укажите цену числом';
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    setServerError(null);
    try {
      const payload = { ...form, priceFrom: form.priceFrom.trim() === '' ? null : Number(form.priceFrom) };
      const saved = service ? await adminPanelService.updateService(service.id, payload) : await adminPanelService.createService(categoryId, payload);
      onSaved(saved);
    } catch (err) {
      setErrors(getFieldErrors(err));
      setServerError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {serverError && <Alert type="error">{serverError}</Alert>}
      <FormField label="Название услуги" value={form.name} onChange={set('name')} error={errors.name} maxLength={80} />
      <FormField label="Описание (необязательно)" textarea value={form.description} onChange={set('description')} maxLength={500} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Цена от, сом (необязательно)" inputMode="decimal" value={form.priceFrom} onChange={set('priceFrom')} error={errors.priceFrom} />
        <FormField label="За что" placeholder="за м²" value={form.priceUnit} onChange={set('priceUnit')} maxLength={30} />
      </div>
      <Toggle checked={form.isActive} onChange={(v) => setForm((f) => ({ ...f, isActive: v }))} label="Показывать на сайте" />
      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={saving}>
          {saving && <LoaderCircle size={18} className="animate-spin" />} {service ? 'Сохранить' : 'Добавить услугу'}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Отмена
        </Button>
      </div>
    </form>
  );
}

export default function CatalogPage() {
  useDocumentTitle('Услуги');
  const { data, loading, error, reload } = useAsync(() => adminPanelService.categories());
  const [local, setLocal] = useState(null); // изменённая копия списка
  const [openId, setOpenId] = useState(null);
  const [dialog, setDialog] = useState(null); // { type: 'category'|'service', category?, service? }

  const categories = local ?? data;
  const close = () => setDialog(null);

  const upsertCategory = (saved) => {
    setLocal((list) => {
      const base = list ?? data;
      return base.some((c) => c.id === saved.id) ? base.map((c) => (c.id === saved.id ? saved : c)) : [...base, saved];
    });
    close();
  };
  const upsertService = (categoryId, saved) => {
    setLocal((list) =>
      (list ?? data).map((c) =>
        c.id !== categoryId
          ? c
          : {
              ...c,
              services: c.services.some((s) => s.id === saved.id) ? c.services.map((s) => (s.id === saved.id ? saved : s)) : [...c.services, saved],
            },
      ),
    );
    invalidatePublicCache('categories');
    close();
  };

  return (
    <>
      <PageHeader
        title="Категории и услуги"
        subtitle="Направления работ на сайте и виды работ внутри них. Удаления нет — скрывайте ненужное, чтобы не потерять связанные заказы и анкеты."
        actions={
          <Button onClick={() => setDialog({ type: 'category' })}>
            <Plus size={18} /> Новая категория
          </Button>
        }
      />
      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {categories && (
        <ul className="space-y-3">
          {categories.map((c) => {
            const open = openId === c.id;
            return (
              <li key={c.id} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-navy/5">
                <div className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${c.isActive ? 'bg-accent/15 text-accent-dark' : 'bg-navy/5 text-ink/40'}`}>
                    <CategoryIcon name={c.icon} size={22} />
                  </span>
                  <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOpenId(open ? null : c.id)} aria-expanded={open}>
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-navy">{c.name}</span>
                      {!c.isActive && <Badge tone="red">Скрыта</Badge>}
                    </span>
                    <span className="block text-sm text-ink/55">
                      Услуг: {c.services.length} · мастеров: {c.mastersCount} · заказов: {c.ordersCount}
                    </span>
                  </button>
                  <Button size="sm" variant="ghost" onClick={() => setDialog({ type: 'category', category: c })}>
                    <Pencil size={16} /> Изменить
                  </Button>
                  <button type="button" onClick={() => setOpenId(open ? null : c.id)} aria-label={open ? 'Свернуть' : 'Показать услуги'} className="rounded-lg p-2 text-ink/50 hover:bg-surface">
                    <ChevronDown size={18} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
                  </button>
                </div>
                {open && (
                  <div className="border-t border-navy/5 bg-surface/60 px-5 py-4">
                    {c.services.length === 0 && <p className="mb-3 text-sm text-ink/55">Услуг пока нет.</p>}
                    <ul className="space-y-2">
                      {c.services.map((s) => (
                        <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-4 py-3">
                          <div>
                            <p className="font-semibold text-navy">
                              {s.name} {!s.isActive && <Badge tone="red">Скрыта</Badge>}
                            </p>
                            <p className="text-sm text-ink/55">{s.priceFrom != null ? `от ${formatMoney(s.priceFrom)} ${s.priceUnit ?? ''}` : 'Цена не указана'}</p>
                          </div>
                          <Button size="sm" variant="ghost" onClick={() => setDialog({ type: 'service', category: c, service: s })}>
                            <Pencil size={16} /> Изменить
                          </Button>
                        </li>
                      ))}
                    </ul>
                    <Button size="sm" variant="outline-dark" className="mt-3" onClick={() => setDialog({ type: 'service', category: c })}>
                      <Plus size={16} /> Добавить услугу
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={dialog?.type === 'category'} title={dialog?.category ? 'Изменить категорию' : 'Новая категория'} onClose={close}>
        {dialog?.type === 'category' && <CategoryForm key={dialog.category?.id ?? 'new'} category={dialog.category} onSaved={upsertCategory} onCancel={close} />}
      </Dialog>
      <Dialog open={dialog?.type === 'service'} title={dialog?.service ? 'Изменить услугу' : `Новая услуга: ${dialog?.category?.name ?? ''}`} onClose={close}>
        {dialog?.type === 'service' && (
          <ServiceForm
            key={dialog.service?.id ?? 'new'}
            categoryId={dialog.category.id}
            service={dialog.service}
            onSaved={(saved) => upsertService(dialog.category.id, saved)}
            onCancel={close}
          />
        )}
      </Dialog>
    </>
  );
}

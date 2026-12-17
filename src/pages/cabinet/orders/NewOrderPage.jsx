import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LoaderCircle, Send, Sparkles, X } from 'lucide-react';
import { PageHeader, Panel, SelectField } from '../../../components/dashboard/ui.jsx';
import FormField from '../../../components/ui/FormField.jsx';
import Button from '../../../components/ui/Button.jsx';
import Alert from '../../../components/ui/Alert.jsx';
import PhotoPicker from '../../../components/ui/PhotoPicker.jsx';
import { ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { getErrorMessage, getFieldErrors } from '../../../services/api.js';
import { orderService } from '../../../services/order.service.js';
import { publicService } from '../../../services/public.service.js';
import { todayInput } from '../../../utils/orders.js';

function validate(f) {
  const e = {};
  if (!f.categoryId) e.categoryId = 'Выберите вид работ';
  if (f.title.trim().length < 5) e.title = 'Коротко опишите задачу: минимум 5 символов';
  if (f.description.trim().length < 20) e.description = 'Опишите подробнее: минимум 20 символов';
  if (f.city.trim().length < 2) e.city = 'Укажите город';
  if (f.address.trim().length < 5) e.address = 'Укажите адрес объекта';
  if (f.budget !== '' && !(Number(f.budget) > 0)) e.budget = 'Бюджет — положительное число';
  if (f.desiredStartDate && f.desiredStartDate < todayInput()) e.desiredStartDate = 'Дата не может быть в прошлом';
  return e;
}

/** Пожелание по мастеру со страницы мастера: решение всё равно принимает менеджер. */
function MasterWish({ id, onRemove }) {
  const { data } = useAsync(() => publicService.master(id), [id]);
  if (!data) return null;
  return (
    <div className="flex items-start gap-3 rounded-xl bg-accent/10 p-4 text-sm">
      <Sparkles size={18} className="mt-0.5 shrink-0 text-accent-dark" />
      <p className="flex-1 text-ink/80">
        Вы пришли со страницы мастера <b>{data.firstName} {data.lastName}</b>. Мы передадим менеджеру ваше пожелание: он
        предложит заказ этому мастеру, если тот свободен и подходит под задачу.
      </p>
      <button type="button" onClick={onRemove} aria-label="Убрать пожелание" className="rounded-lg p-1 text-ink/50 hover:bg-white hover:text-navy">
        <X size={16} />
      </button>
    </div>
  );
}

export default function NewOrderPage() {
  useDocumentTitle('Новая заявка');
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const categories = useAsync(() => publicService.categories());
  const [wishMaster, setWishMaster] = useState(params.get('master'));
  const [form, setForm] = useState({
    categoryId: '',
    title: '',
    description: '',
    city: user.profile?.city ?? '',
    address: user.profile?.address ?? '',
    budget: '',
    desiredStartDate: '',
    comments: '',
  });
  const [photos, setPhotos] = useState([]);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);

  if (categories.loading) return <Spinner />;
  if (categories.error) return <ErrorState message={categories.error} onRetry={categories.reload} />;

  // Вид работ из ссылки (?category=slug) — пока пользователь не выбрал сам
  const preset = categories.data.find((c) => c.slug === params.get('category'))?.id ?? '';
  const values = { ...form, categoryId: form.categoryId || preset };

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: null }));
  };

  async function onSubmit(e) {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    setServerError(null);
    if (Object.keys(found).length) {
      document.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }
    setSaving(true);
    try {
      const comments = [values.comments.trim(), wishMaster && `Пожелание: предложить заказ мастеру ${location.origin}/masters/${wishMaster}`]
        .filter(Boolean)
        .join('\n');
      const created = await orderService.create({ ...values, comments, photos });
      navigate(`/customer/orders/${created.id}`, { state: { message: created.message } });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setServerError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Новая заявка"
        subtitle="Опишите задачу — менеджер изучит заявку, подберёт проверенного мастера и согласует с вами стоимость и сроки."
      />
      <form onSubmit={onSubmit} noValidate className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {wishMaster && <MasterWish id={wishMaster} onRemove={() => setWishMaster(null)} />}
          {serverError && <Alert type="error">{serverError}</Alert>}
          <Panel title="Что нужно сделать">
            <div className="space-y-4">
              <SelectField label="Вид работ" value={values.categoryId} onChange={update('categoryId')} error={errors.categoryId}>
                <option value="">Выберите…</option>
                {categories.data.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </SelectField>
              <FormField label="Коротко о задаче" placeholder="Залить фундамент под дом 10×12 м" value={form.title} onChange={update('title')} error={errors.title} maxLength={120} />
              <FormField
                label="Подробное описание"
                textarea
                placeholder="Площадь, материалы, состояние объекта, что уже сделано, особые пожелания"
                value={form.description}
                onChange={update('description')}
                error={errors.description}
                maxLength={3000}
              />
              <PhotoPicker
                label="Фото объекта (необязательно)"
                hint="Фото помогают менеджеру и мастеру быстрее оценить работы."
                files={photos}
                onChange={setPhotos}
                error={errors.photos}
                onError={(msg) => setErrors((er) => ({ ...er, photos: msg }))}
              />
            </div>
          </Panel>
          <Panel title="Где и когда">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Город" value={form.city} onChange={update('city')} error={errors.city} maxLength={80} autoComplete="address-level2" />
              <FormField label="Адрес объекта" placeholder="ул. Ленина, 15" value={form.address} onChange={update('address')} error={errors.address} maxLength={200} autoComplete="street-address" />
              <FormField label="Бюджет, сом (необязательно)" type="number" min="1" inputMode="numeric" value={form.budget} onChange={update('budget')} error={errors.budget} />
              <FormField label="Желаемая дата начала (необязательно)" type="date" min={todayInput()} value={form.desiredStartDate} onChange={update('desiredStartDate')} error={errors.desiredStartDate} />
              <FormField label="Комментарий (необязательно)" textarea className="sm:col-span-2" placeholder="Когда удобно созвониться, как проехать к объекту" value={form.comments} onChange={update('comments')} error={errors.comments} maxLength={800} />
            </div>
          </Panel>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Panel>
            <p className="font-bold text-navy">Что будет дальше</p>
            <ol className="mt-3 space-y-2 text-sm text-ink/70">
              <li>1. Менеджер возьмёт заявку и свяжется с вами по номеру {user.phone}.</li>
              <li>2. Подберёт проверенного мастера.</li>
              <li>3. Пришлёт стоимость и сроки — вы подтвердите их в кабинете.</li>
            </ol>
            <p className="mt-3 text-xs text-ink/50">Оплата через сайт не проводится: порядок оплаты согласует менеджер.</p>
            <Button type="submit" className="mt-5 w-full" disabled={saving}>
              {saving ? <LoaderCircle size={18} className="animate-spin" /> : <Send size={18} />}
              {saving ? 'Отправляем…' : 'Отправить заявку'}
            </Button>
          </Panel>
        </aside>
      </form>
    </>
  );
}

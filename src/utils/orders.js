/** Статусы заказа: подпись и цвет значка. Порядок совпадает с жизненным циклом заказа. */
export const ORDER_STATUSES = {
  NEW: { label: 'Новая заявка', tone: 'accent' },
  UNDER_REVIEW: { label: 'На рассмотрении', tone: 'amber' },
  MASTER_SELECTION: { label: 'Подбор мастера', tone: 'amber' },
  AWAITING_MASTER: { label: 'Ожидание ответа мастера', tone: 'amber' },
  NEGOTIATION: { label: 'Согласование условий', tone: 'amber' },
  AWAITING_CUSTOMER: { label: 'Ожидание подтверждения заказчика', tone: 'accent' },
  AWAITING_START: { label: 'Ожидание начала работ', tone: 'navy' },
  IN_PROGRESS: { label: 'В работе', tone: 'navy' },
  AWAITING_REVIEW: { label: 'Ожидание проверки', tone: 'accent' },
  COMPLETED: { label: 'Завершено', tone: 'green' },
  CANCELLED: { label: 'Отменено', tone: 'red' },
};

export const statusLabel = (s) => ORDER_STATUSES[s]?.label ?? s;

/** Этапы для полосы прогресса: несколько статусов объединены в понятные шаги. */
export const ORDER_STAGES = [
  { label: 'Заявка', statuses: ['NEW', 'UNDER_REVIEW'] },
  { label: 'Подбор мастера', statuses: ['MASTER_SELECTION', 'AWAITING_MASTER'] },
  { label: 'Согласование', statuses: ['NEGOTIATION', 'AWAITING_CUSTOMER'] },
  { label: 'Работы', statuses: ['AWAITING_START', 'IN_PROGRESS', 'AWAITING_REVIEW'] },
  { label: 'Готово', statuses: ['COMPLETED'] },
];

export const isFinal = (s) => s === 'COMPLETED' || s === 'CANCELLED';

/** Что сейчас происходит — пояснение для каждой роли. */
const HINTS = {
  CUSTOMER: {
    NEW: 'Заявка ждёт менеджера. Он изучит её и свяжется с вами.',
    UNDER_REVIEW: 'Менеджер изучает заявку. Если понадобятся уточнения, он позвонит.',
    MASTER_SELECTION: 'Менеджер подбирает проверенного мастера под вашу задачу.',
    AWAITING_MASTER: 'Менеджер предложил заказ мастеру и ждёт его ответа.',
    NEGOTIATION: 'Мастер найден. Менеджер готовит стоимость и сроки.',
    AWAITING_CUSTOMER: 'Проверьте условия и подтвердите их — или напишите, что не устраивает.',
    AWAITING_START: 'Условия согласованы. Мастер приступит в согласованную дату.',
    IN_PROGRESS: 'Идут работы. Менеджер следит за ходом и качеством.',
    AWAITING_REVIEW: 'Мастер закончил работы, менеджер проверяет результат.',
    COMPLETED: 'Работы приняты. Спасибо, что выбрали BuildPro!',
    CANCELLED: 'Заказ отменён.',
  },
  MASTER: {
    AWAITING_MASTER: 'Менеджер предлагает вам этот заказ. Примите его или откажитесь с причиной.',
    NEGOTIATION: 'Вы приняли заказ. Менеджер согласует стоимость и сроки с заказчиком.',
    AWAITING_CUSTOMER: 'Условия отправлены заказчику, ждём подтверждения.',
    AWAITING_START: 'Условия подтверждены. Начните работы в согласованную дату.',
    IN_PROGRESS: 'Заказ в работе. Когда закончите — отправьте работы на проверку.',
    AWAITING_REVIEW: 'Менеджер проверяет выполненные работы.',
    COMPLETED: 'Заказ завершён.',
    CANCELLED: 'Заказ отменён.',
  },
  STAFF: {
    NEW: 'Новая заявка без менеджера. Возьмите её в работу.',
    UNDER_REVIEW: 'Изучите заявку, при необходимости свяжитесь с заказчиком и переходите к подбору мастера.',
    MASTER_SELECTION: 'Выберите мастера и отправьте ему предложение.',
    AWAITING_MASTER: 'Мастер ещё не ответил на предложение. Предложение можно отозвать.',
    NEGOTIATION: 'Согласуйте стоимость и сроки и отправьте условия заказчику.',
    AWAITING_CUSTOMER: 'Заказчик рассматривает условия. Их можно изменить до подтверждения.',
    AWAITING_START: 'Условия подтверждены. Ждём начала работ.',
    IN_PROGRESS: 'Работы идут. Мастер отправит их на проверку.',
    AWAITING_REVIEW: 'Проверьте работы: примите их или верните на доработку.',
    COMPLETED: 'Заказ завершён.',
    CANCELLED: 'Заказ отменён.',
  },
};

export const statusHint = (role, status) => HINTS[role === 'MANAGER' || role === 'ADMIN' ? 'STAFF' : role]?.[status] ?? null;

/** Где в кабинете лежат заказы роли. */
export const ORDERS_BASE = { CUSTOMER: '/customer/orders', MASTER: '/master/orders', MANAGER: '/manager/orders', ADMIN: '/admin/orders' };

/** Дата без времени (из API приходит полночь UTC) → «12 марта 2026». */
export const formatDay = (value) =>
  value ? new Date(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';

export const formatDateTime = (value) =>
  new Date(value).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Для поля type="date": ISO-дата из API → «YYYY-MM-DD». */
export const toDateInput = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');

export const todayInput = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

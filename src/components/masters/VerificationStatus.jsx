import { CircleCheck, Circle, Clock, ShieldCheck, ShieldX } from 'lucide-react';
import { VERIFICATION_LABELS } from '../../utils/roles.js';

const styles = {
  PENDING: { icon: Clock, cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  APPROVED: { icon: ShieldCheck, cls: 'bg-success/10 text-success border-success/25' },
  REJECTED: { icon: ShieldX, cls: 'bg-red-50 text-red-700 border-red-200' },
};

/** Плашка статуса проверки анкеты мастера. */
export function VerificationBanner({ status, note, children }) {
  const { icon: Icon, cls } = styles[status];
  const text = {
    PENDING: 'Администратор проверит анкету. До подтверждения вы не видны в каталоге и не получаете заказы.',
    APPROVED: 'Анкета подтверждена: вы в каталоге, менеджеры могут предлагать вам заказы.',
    REJECTED: note ? `Причина: ${note}` : 'Исправьте анкету и отправьте её на повторную проверку.',
  }[status];
  return (
    <div className={`flex items-start gap-3 rounded-2xl border p-4 ${cls}`}>
      <Icon size={22} className="mt-0.5 shrink-0" />
      <div className="flex-1">
        <p className="font-bold">
          {status === 'REJECTED' ? 'Анкета отклонена' : `Статус проверки: ${VERIFICATION_LABELS[status]}`}
        </p>
        <p className="mt-1 text-sm opacity-90">{text}</p>
        {children}
      </div>
    </div>
  );
}

/** Список требований к анкете с отметками. */
export function Checklist({ items }) {
  return (
    <ul className="space-y-2">
      {items.map((c) => (
        <li key={c.key} className={`flex items-center gap-2 ${c.done ? 'text-success' : 'text-ink/60'}`}>
          {c.done ? <CircleCheck size={18} /> : <Circle size={18} />}
          {c.label}
        </li>
      ))}
    </ul>
  );
}

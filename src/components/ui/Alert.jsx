import { CircleAlert, CircleCheck, Info } from 'lucide-react';

const styles = {
  error: { box: 'border-red-200 bg-red-50 text-red-700', Icon: CircleAlert },
  success: { box: 'border-success/25 bg-success/10 text-success', Icon: CircleCheck },
  info: { box: 'border-navy/10 bg-surface text-ink/80', Icon: Info },
};

/** Сообщение над формой: ошибка сервера, успех, подсказка. */
export default function Alert({ type = 'info', children, className = '' }) {
  const { box, Icon } = styles[type];
  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed ${box} ${className}`}
    >
      <Icon size={18} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

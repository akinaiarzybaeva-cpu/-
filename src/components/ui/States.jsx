import { CircleAlert, LoaderCircle, RotateCw } from 'lucide-react';
import Button from './Button.jsx';

export function Spinner({ label = 'Загрузка…', className = '' }) {
  return (
    <p className={`flex items-center justify-center gap-2 py-10 text-ink/60 ${className}`} role="status">
      <LoaderCircle className="animate-spin" size={20} /> {label}
    </p>
  );
}

export function ErrorState({ message, onRetry, className = '' }) {
  return (
    <div className={`flex flex-col items-center gap-4 rounded-2xl bg-white p-8 text-center ${className}`} role="alert">
      <CircleAlert className="text-red-500" size={32} />
      <p className="max-w-md text-ink/75">{message}</p>
      {onRetry && (
        <Button variant="outline-dark" size="sm" onClick={onRetry}>
          <RotateCw size={16} /> Повторить
        </Button>
      )}
    </div>
  );
}

/** Пустое состояние с иконкой, текстом и необязательным действием. */
export function EmptyState({ icon: Icon, title, text, action, className = '' }) {
  return (
    <div
      className={`flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-navy/10 bg-white/60 px-6 py-12 text-center ${className}`}
    >
      {Icon && (
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
          <Icon size={28} />
        </span>
      )}
      <h3 className="text-lg font-bold text-navy">{title}</h3>
      {text && <p className="max-w-md text-ink/65">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

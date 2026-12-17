import { useId } from 'react';

/** Поле формы с подписью и текстом ошибки. textarea — многострочное поле. */
export default function FormField({ label, error, textarea = false, className = '', ...props }) {
  const id = useId();
  const Tag = textarea ? 'textarea' : 'input';
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-navy">
        {label}
      </label>
      <Tag
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`w-full rounded-xl border bg-white px-4 text-base text-ink transition outline-none placeholder:text-ink/35 focus:border-accent focus:ring-4 focus:ring-accent/15 ${
          textarea ? 'min-h-32 resize-y py-3' : 'h-12'
        } ${error ? 'border-red-400' : 'border-navy/15'}`}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

/** Заголовок и карточка формы на страницах авторизации. */
export default function AuthCard({ title, subtitle, children, footer }) {
  return (
    <div>
      <h1 className="text-3xl font-extrabold text-navy sm:text-4xl">{title}</h1>
      {subtitle && <p className="mt-2 text-ink/65">{subtitle}</p>}
      <div className="mt-8 rounded-3xl bg-white p-6 shadow-xl shadow-navy/5 sm:p-8">{children}</div>
      {footer && <div className="mt-6 text-center text-sm text-ink/70">{footer}</div>}
    </div>
  );
}

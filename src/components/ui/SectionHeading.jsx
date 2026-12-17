/** Заголовок секции: надзаголовок, заголовок, подзаголовок. */
export default function SectionHeading({ eyebrow, title, subtitle, align = 'center', light = false, className = '' }) {
  const alignment = align === 'center' ? 'mx-auto text-center' : '';
  return (
    <div className={`max-w-2xl ${alignment} ${className}`}>
      {eyebrow && (
        <p className="mb-3 inline-flex items-center gap-2 text-sm font-bold tracking-wider text-accent uppercase">
          <span className="h-0.5 w-6 rounded-full bg-accent" />
          {eyebrow}
        </p>
      )}
      <h2 className={`text-3xl leading-tight font-extrabold sm:text-4xl ${light ? 'text-white' : 'text-navy'}`}>
        {title}
      </h2>
      {subtitle && (
        <p className={`mt-4 text-base leading-relaxed sm:text-lg ${light ? 'text-white/70' : 'text-ink/65'}`}>
          {subtitle}
        </p>
      )}
    </div>
  );
}

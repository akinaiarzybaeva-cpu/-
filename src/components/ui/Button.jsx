import { Link } from 'react-router-dom';

const variants = {
  primary: 'bg-accent text-navy shadow-lg shadow-accent/25 hover:bg-accent-dark hover:shadow-accent/40',
  dark: 'bg-navy text-white hover:bg-navy-2',
  light: 'bg-white text-navy hover:bg-surface',
  outline: 'border border-white/40 text-white hover:bg-white/10 hover:border-white/70',
  'outline-dark': 'border border-navy/15 text-navy hover:border-navy/40 hover:bg-navy/5',
  ghost: 'text-navy hover:bg-navy/5',
};

const sizes = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-5 text-[15px]',
  lg: 'h-13 px-7 text-base',
};

/** Кнопка: ссылка внутри сайта (to), внешняя ссылка (href) или обычная кнопка. */
export default function Button({ to, href, variant = 'primary', size = 'md', className = '', children, ...props }) {
  const classes = [
    'inline-flex items-center justify-center gap-2 rounded-xl font-bold whitespace-nowrap',
    'transition-all duration-200 active:scale-[0.98]',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
    'disabled:pointer-events-none disabled:opacity-60',
    variants[variant],
    sizes[size],
    className,
  ].join(' ');

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" className={classes} {...props}>
      {children}
    </button>
  );
}

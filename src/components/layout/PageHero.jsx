import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import Container from '../ui/Container.jsx';

/** Шапка внутренней страницы: фон-фото, хлебные крошки, заголовок. */
export default function PageHero({ image, title, subtitle, breadcrumbs = [], children }) {
  return (
    <section className="relative isolate overflow-hidden bg-navy pt-18">
      {image && <img src={image} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy via-navy/90 to-navy/60" />
      <Container className="py-14 lg:py-20">
        <nav aria-label="Навигационная цепочка" className="mb-5">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-white/60">
            <li>
              <Link to="/" className="hover:text-accent">
                Главная
              </Link>
            </li>
            {breadcrumbs.map((b) => (
              <li key={b.label} className="flex items-center gap-1.5">
                <ChevronRight size={14} />
                {b.to ? (
                  <Link to={b.to} className="hover:text-accent">
                    {b.label}
                  </Link>
                ) : (
                  <span className="text-white/90">{b.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <h1 className="max-w-3xl text-3xl leading-tight font-extrabold text-white sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-4 max-w-2xl text-lg text-white/75">{subtitle}</p>}
        {children}
      </Container>
    </section>
  );
}

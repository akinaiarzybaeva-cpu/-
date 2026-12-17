import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Container from '../ui/Container.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';
import Reveal from '../ui/Reveal.jsx';
import { ErrorState } from '../ui/States.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { publicService } from '../../services/public.service.js';
import { categoryImage } from '../../utils/images.js';
import { CategoryIcon } from '../../utils/icons.jsx';

export function ServiceCard({ category, delay = 0 }) {
  return (
    <Reveal delay={delay} className="h-full">
      <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm shadow-navy/5 ring-1 ring-navy/5 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-navy/10">
        <div className="relative aspect-[4/3] overflow-hidden">
          <img
            src={categoryImage(category)}
            alt={category.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-navy/60 to-transparent" />
          <span className="absolute bottom-3 left-3 flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-navy shadow-lg">
            <CategoryIcon name={category.icon} size={22} />
          </span>
        </div>
        <div className="flex flex-1 flex-col p-5">
          <h3 className="text-lg font-bold text-navy">{category.name}</h3>
          <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-ink/65">{category.description}</p>
          <Link
            to={`/services/${category.slug}`}
            className="mt-4 inline-flex items-center gap-1.5 self-start rounded-lg text-sm font-bold text-navy transition-colors group-hover:text-accent-dark"
          >
            Подробнее
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            <span className="absolute inset-0" aria-hidden="true" />
          </Link>
        </div>
      </article>
    </Reveal>
  );
}

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-navy/5">
      <div className="aspect-[4/3] animate-pulse bg-navy/5" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-2/3 animate-pulse rounded bg-navy/5" />
        <div className="h-4 w-full animate-pulse rounded bg-navy/5" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-navy/5" />
      </div>
    </div>
  );
}

export default function PopularServices() {
  const { data, loading, error, reload } = useAsync(() => publicService.categories());

  return (
    <section id="services" className="py-20 lg:py-28">
      <Container>
        <SectionHeading
          eyebrow="Популярные услуги"
          title="Любые строительные и ремонтные работы"
          subtitle="От фундамента до благоустройства участка: выберите направление, и менеджер подберёт мастера нужной специализации."
        />

        <div className="mt-12">
          {error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {loading
                ? Array.from({ length: 10 }, (_, i) => <SkeletonCard key={i} />)
                : data.map((c, i) => <ServiceCard key={c.id} category={c} delay={(i % 5) * 70} />)}
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}

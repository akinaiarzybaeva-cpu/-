import { HardHat, Images } from 'lucide-react';
import Container from '../ui/Container.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';
import Reveal from '../ui/Reveal.jsx';
import Button from '../ui/Button.jsx';
import { EmptyState, ErrorState, Spinner } from '../ui/States.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { publicService } from '../../services/public.service.js';

/** Последние работы из портфолио проверенных мастеров (реальные данные из БД). */
export default function LatestProjects() {
  const { data, loading, error, reload } = useAsync(() => publicService.latestProjects());

  let content;
  if (loading) content = <Spinner />;
  else if (error) content = <ErrorState message={error} onRetry={reload} />;
  else if (data.length === 0)
    content = (
      <EmptyState
        icon={Images}
        title="Здесь появятся работы наших мастеров"
        text="Мастера добавляют выполненные проекты в портфолио после проверки профиля. Станьте одним из первых!"
        action={
          <Button to="/register?role=master" variant="dark">
            <HardHat size={18} /> Стать мастером
          </Button>
        }
      />
    );
  else
    content = (
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.map((p, i) => (
          <Reveal key={p.id} delay={(i % 3) * 90}>
            <figure className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-navy">
              <img
                src={p.imageUrl}
                alt={p.title}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <figcaption className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-navy/90 via-navy/20 to-transparent p-5 text-white">
                {p.category && <span className="text-xs font-bold tracking-wider text-accent uppercase">{p.category}</span>}
                <span className="mt-1 text-lg font-bold">{p.title}</span>
                <span className="text-sm text-white/70">Мастер: {p.master}</span>
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </div>
    );

  return (
    <section id="projects" className="bg-white py-20 lg:py-28">
      <Container>
        <SectionHeading
          eyebrow="Последние выполненные проекты"
          title="Работы мастеров BuildPro"
          subtitle="Фотографии из портфолио проверенных мастеров платформы."
        />
        <div className="mt-12">{content}</div>
      </Container>
    </section>
  );
}

import { MessageSquareQuote, Quote, Star } from 'lucide-react';
import Container from '../ui/Container.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';
import Reveal from '../ui/Reveal.jsx';
import { EmptyState, ErrorState, Spinner } from '../ui/States.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { publicService } from '../../services/public.service.js';
import { formatDate } from '../../utils/format.js';
import OrderButton from '../orders/OrderButton.jsx';

function Stars({ value }) {
  return (
    <span className="flex gap-0.5" aria-label={`Оценка ${value} из 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} size={18} className={i < value ? 'fill-accent text-accent' : 'text-navy/15'} />
      ))}
    </span>
  );
}

/** Отзывы клиентов — только опубликованные отзывы по завершённым заказам. */
export default function Testimonials() {
  const { data, loading, error, reload } = useAsync(() => publicService.latestReviews());

  let content;
  if (loading) content = <Spinner />;
  else if (error) content = <ErrorState message={error} onRetry={reload} />;
  else if (data.length === 0)
    content = (
      <EmptyState
        icon={MessageSquareQuote}
        title="Отзывы появятся после первых завершённых заказов"
        text="Мы публикуем только настоящие отзывы: оставить отзыв может лишь заказчик, чей заказ выполнен и подтверждён."
        action={<OrderButton />}
      />
    );
  else
    content = (
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {data.map((r, i) => (
          <Reveal key={r.id} delay={(i % 3) * 90} className="h-full">
            <blockquote className="flex h-full flex-col rounded-2xl bg-white p-6 ring-1 ring-navy/5">
              <div className="flex items-center justify-between">
                <Stars value={r.rating} />
                <Quote size={28} className="text-accent/30" />
              </div>
              <p className="mt-4 flex-1 leading-relaxed text-ink/80">«{r.text}»</p>
              <footer className="mt-5 border-t border-navy/5 pt-4">
                <p className="font-bold text-navy">{r.author}</p>
                <p className="text-sm text-ink/55">
                  {r.category} · мастер {r.master} · {formatDate(r.createdAt)}
                </p>
              </footer>
            </blockquote>
          </Reveal>
        ))}
      </div>
    );

  return (
    <section id="reviews" className="py-20 lg:py-28">
      <Container>
        <SectionHeading
          eyebrow="Отзывы клиентов"
          title="Что говорят заказчики"
          subtitle="Каждый отзыв привязан к реальному завершённому заказу на платформе."
        />
        <div className="mt-12">{content}</div>
      </Container>
    </section>
  );
}

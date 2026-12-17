import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ClipboardList, HardHat, UserCog, Users } from 'lucide-react';
import Container from '../components/ui/Container.jsx';
import Button from '../components/ui/Button.jsx';
import PageHero from '../components/layout/PageHero.jsx';
import { ErrorState, Spinner } from '../components/ui/States.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { publicService } from '../services/public.service.js';
import { categoryImage } from '../utils/images.js';
import { CategoryIcon } from '../utils/icons.jsx';
import { formatMoney, plural } from '../utils/format.js';
import NotFoundPage from './NotFoundPage.jsx';
import OrderButton from '../components/orders/OrderButton.jsx';

const steps = [
  { icon: ClipboardList, text: 'Вы оставляете заявку с описанием и фото объекта' },
  { icon: UserCog, text: 'Менеджер подбирает мастера и согласует стоимость и сроки' },
  { icon: HardHat, text: 'Мастер выполняет работу под контролем менеджера' },
];

export default function CategoryPage() {
  const { slug } = useParams();
  const { data: category, loading, error, reload } = useAsync(() => publicService.category(slug), [slug]);
  const { data: categories } = useAsync(() => publicService.categories());
  useDocumentTitle(category?.name ?? 'Услуги');

  if (error === 'Категория не найдена') return <NotFoundPage />;

  if (loading || error) {
    return (
      <div className="bg-navy pt-18">
        <Container className="py-24">{error ? <ErrorState message={error} onRetry={reload} /> : <Spinner className="text-white/70" />}</Container>
      </div>
    );
  }

  const others = (categories ?? []).filter((c) => c.slug !== slug);

  return (
    <>
      <PageHero
        image={categoryImage(category)}
        title={category.name}
        subtitle={category.description}
        breadcrumbs={[{ label: 'Услуги', to: '/#services' }, { label: category.name }]}
      >
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <OrderButton category={category.slug} size="lg">
            Оставить заявку <ArrowRight size={20} />
          </OrderButton>
          <Button to={`/masters?category=${category.slug}`} variant="outline" size="lg">
            <Users size={20} /> Мастера направления
          </Button>
        </div>
      </PageHero>

      <Container className="grid gap-8 py-14 lg:grid-cols-[1.6fr_1fr] lg:py-20">
        <section>
          <h2 className="flex items-center gap-3 text-2xl font-extrabold text-navy">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-navy">
              <CategoryIcon name={category.icon} size={22} />
            </span>
            Виды работ
          </h2>
          {category.services.length > 0 ? (
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {category.services.map((s) => (
                <li key={s.id} className="flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-navy/5">
                  <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-success" />
                  <span>
                    <span className="block font-semibold text-navy">{s.name}</span>
                    {s.description && <span className="mt-1 block text-sm text-ink/60">{s.description}</span>}
                    <span className="mt-1 block text-sm text-ink/55">
                      {s.priceFrom != null ? `от ${formatMoney(s.priceFrom)} ${s.priceUnit ?? ''}` : 'Стоимость — по согласованию с менеджером'}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-ink/65">Перечень работ уточняется. Опишите задачу в заявке — менеджер подберёт решение.</p>
          )}

          <h2 className="mt-12 text-2xl font-extrabold text-navy">Как заказать</h2>
          <ol className="mt-6 space-y-3">
            {steps.map(({ icon: StepIcon, text }, i) => (
              <li key={text} className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-navy/5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy text-accent">
                  <StepIcon size={20} />
                </span>
                <span className="text-ink/80">
                  <b className="mr-1 text-navy">{i + 1}.</b> {text}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <aside className="space-y-6">
          <div className="rounded-3xl bg-navy p-6 text-white">
            <p className="text-sm text-white/60">Проверенных мастеров в направлении</p>
            <p className="mt-1 text-4xl font-extrabold text-accent">{category.mastersCount}</p>
            <p className="mt-3 text-sm text-white/70">
              {category.mastersCount > 0
                ? `${plural(category.mastersCount, ['Мастер готов', 'Мастера готовы', 'Мастеров готовы'])} взяться за работу — менеджер выберет подходящего.`
                : 'Менеджер подберёт специалиста под вашу задачу.'}
            </p>
            <OrderButton category={category.slug} className="mt-5 w-full" />
          </div>
          {others.length > 0 && (
            <div className="rounded-3xl bg-white p-6 ring-1 ring-navy/5">
              <h3 className="font-bold text-navy">Другие услуги</h3>
              <ul className="mt-3 space-y-1">
                {others.map((c) => (
                  <li key={c.slug}>
                    <Link to={`/services/${c.slug}`} className="flex items-center justify-between rounded-lg px-2 py-2 text-ink/75 transition hover:bg-surface hover:text-navy">
                      {c.name} <ArrowRight size={16} className="text-ink/30" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </Container>
    </>
  );
}

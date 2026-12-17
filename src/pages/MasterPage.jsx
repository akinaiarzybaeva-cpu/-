import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { BadgeCheck, Briefcase, CalendarClock, Images, MapPin, MessageSquareQuote, Star, UserRoundX } from 'lucide-react';
import Container from '../components/ui/Container.jsx';
import Button from '../components/ui/Button.jsx';
import PageHeroBase from '../components/layout/PageHero.jsx';
import FavoriteButton from '../components/masters/FavoriteButton.jsx';
import { Avatar, Dialog } from '../components/dashboard/ui.jsx';
import { EmptyState, Spinner } from '../components/ui/States.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useFavoriteIds } from '../hooks/useFavoriteIds.js';
import { publicService } from '../services/public.service.js';
import { formatDate, formatMoney, plural } from '../utils/format.js';
import OrderButton from '../components/orders/OrderButton.jsx';

function Stars({ value }) {
  return (
    <span className="flex" aria-label={`Оценка ${value} из 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={16} className={i <= value ? 'fill-accent text-accent' : 'text-navy/15'} />
      ))}
    </span>
  );
}

/** Публичная страница проверенного мастера. Контактов нет: заказ оформляется через менеджера. */
export default function MasterPage() {
  const { id } = useParams();
  const { data: m, loading, error, reload } = useAsync(() => publicService.master(id), [id]);
  const { ids, setFavorite } = useFavoriteIds();
  const [photo, setPhoto] = useState(null);
  useDocumentTitle(m ? `${m.firstName} ${m.lastName} — мастер` : 'Мастер');

  if (loading) return <div className="pt-18"><Spinner className="py-32" /></div>;
  if (error) {
    return (
      <div className="bg-surface pt-18">
        <Container className="py-20">
          <EmptyState icon={UserRoundX} title="Мастер не найден" text={error} action={<Button to="/masters">Все мастера</Button>} />
          <div className="mt-4 text-center">
            <button type="button" onClick={reload} className="text-sm font-semibold text-accent-dark hover:underline">Повторить</button>
          </div>
        </Container>
      </div>
    );
  }

  return (
    <>
      <PageHeroBase title={`${m.firstName} ${m.lastName}`} breadcrumbs={[{ label: 'Мастера', to: '/masters' }, { label: `${m.firstName} ${m.lastName}` }]}>
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <Avatar src={m.avatarUrl} firstName={m.firstName} lastName={m.lastName} size="lg" />
          <div className="space-y-2 text-white/80">
            <p className="flex items-center gap-1.5 font-semibold text-success"><BadgeCheck size={18} /> Профиль проверен администратором</p>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="flex items-center gap-1"><Star size={16} className="fill-accent text-accent" /> <b className="text-white">{m.rating.toFixed(1)}</b> ({m.reviewsCount} {plural(m.reviewsCount, ['отзыв', 'отзыва', 'отзывов'])})</span>
              <span className="flex items-center gap-1"><Briefcase size={16} /> {m.experienceYears} {plural(m.experienceYears, ['год', 'года', 'лет'])} опыта</span>
              {m.city && <span className="flex items-center gap-1"><MapPin size={16} /> {m.city}</span>}
            </p>
          </div>
        </div>
      </PageHeroBase>

      <div className="bg-surface">
        <Container className="grid gap-8 py-12 lg:grid-cols-[1fr_340px]">
          <div className="space-y-8">
            <section className="rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-extrabold text-navy">О мастере</h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {m.specializations.map((s) => (
                  <span key={s.id} className="rounded-lg bg-surface px-2.5 py-1 text-sm font-semibold text-navy">{s.name}</span>
                ))}
              </div>
              {m.about && <p className="mt-4 whitespace-pre-line text-ink/75">{m.about}</p>}
              {m.skills && <p className="mt-4 text-sm text-ink/65"><b className="text-navy">Навыки:</b> {m.skills}</p>}
            </section>

            <section>
              <h2 className="mb-4 text-xl font-extrabold text-navy">Портфолио</h2>
              {m.portfolio.length === 0 ? (
                <EmptyState icon={Images} title="Работ пока нет" text="Мастер ещё не добавил фотографии выполненных работ." />
              ) : (
                <ul className="grid gap-5 sm:grid-cols-2">
                  {m.portfolio.map((p) => (
                    <li key={p.id} className="overflow-hidden rounded-2xl bg-white shadow-sm">
                      <div className="grid grid-cols-3 gap-0.5">
                        {p.photos.slice(0, 4).map((ph, i) => (
                          <button key={ph.id} type="button" onClick={() => setPhoto(ph.url)} className={i === 0 ? 'col-span-3' : ''} aria-label={`Открыть фото работы «${p.title}»`}>
                            <img src={ph.url} alt="" loading="lazy" className={`w-full object-cover ${i === 0 ? 'aspect-[4/3]' : 'aspect-square'}`} />
                          </button>
                        ))}
                      </div>
                      <div className="p-4">
                        <h3 className="font-bold text-navy">{p.title}</h3>
                        {p.category && <p className="text-xs text-ink/50">{p.category.name}</p>}
                        {p.description && <p className="mt-2 text-sm text-ink/65">{p.description}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h2 className="mb-4 text-xl font-extrabold text-navy">Отзывы</h2>
              {m.reviews.length === 0 ? (
                <EmptyState icon={MessageSquareQuote} title="Отзывов пока нет" text="Отзыв можно оставить только после завершённого через BuildPro заказа." />
              ) : (
                <ul className="space-y-4">
                  {m.reviews.map((r) => (
                    <li key={r.id} className="rounded-2xl bg-white p-5 shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-navy">{r.author}</span>
                        <Stars value={r.rating} />
                      </div>
                      <p className="mt-2 text-ink/75">{r.text}</p>
                      <p className="mt-2 text-xs text-ink/45">{formatDate(r.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              {m.priceFrom != null && (
                <p className="text-ink/70">от <b className="text-2xl text-navy">{formatMoney(m.priceFrom)}</b> {m.priceUnit}</p>
              )}
              {m.schedule && <p className="mt-2 flex items-center gap-2 text-sm text-ink/65"><CalendarClock size={16} /> {m.schedule}</p>}
              <p className={`mt-2 text-sm font-semibold ${m.isAvailable ? 'text-success' : 'text-ink/50'}`}>
                {m.isAvailable ? 'Принимает новые заказы' : 'Сейчас не принимает новые заказы'}
              </p>
              <p className="mt-4 text-sm text-ink/60">
                Контакты мастера не публикуются: заявку принимает менеджер BuildPro, он согласует условия и контролирует работу.
              </p>
              <div className="mt-5 flex flex-col gap-3">
                <OrderButton master={m.isAvailable ? m.id : undefined} size="lg" />
                <FavoriteButton variant="button" masterId={m.id} active={ids.has(m.id)} onChange={(on) => setFavorite(m.id, on)} />
              </div>
            </div>
            <p className="px-2 text-xs text-ink/45">На BuildPro с {formatDate(m.createdAt)} · выполнено заказов: {m.completedCount}</p>
          </aside>
        </Container>
      </div>

      <Dialog open={Boolean(photo)} title="Фото работы" onClose={() => setPhoto(null)}>
        {photo && <img src={photo} alt="" className="w-full rounded-xl" />}
      </Dialog>
    </>
  );
}

import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BadgeCheck, Briefcase, ChevronLeft, ChevronRight, Info, MapPin, Search, Star, UserRoundSearch } from 'lucide-react';
import Container from '../components/ui/Container.jsx';
import Button from '../components/ui/Button.jsx';
import PageHero from '../components/layout/PageHero.jsx';
import { EmptyState, ErrorState, Spinner } from '../components/ui/States.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { publicService } from '../services/public.service.js';
import FavoriteButton from '../components/masters/FavoriteButton.jsx';
import { useFavoriteIds } from '../hooks/useFavoriteIds.js';
import { images } from '../utils/images.js';
import { formatMoney, plural } from '../utils/format.js';
import OrderButton from '../components/orders/OrderButton.jsx';

const selectClass =
  'h-12 w-full rounded-xl border border-navy/15 bg-white px-4 text-base text-ink outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15';

function MasterCard({ master, favorite, onFavorite }) {
  const initials = `${master.firstName[0] ?? ''}${master.lastName[0] ?? ''}`;
  return (
    <article className="relative flex h-full flex-col rounded-2xl bg-white p-5 ring-1 ring-navy/5 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-navy/10">
      <div className="absolute top-4 right-4">
        <FavoriteButton masterId={master.id} active={favorite} onChange={onFavorite} />
      </div>
      <div className="flex items-center gap-4 pr-12">
        {master.avatarUrl ? (
          <img src={master.avatarUrl} alt="" className="h-16 w-16 rounded-2xl object-cover" loading="lazy" />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy text-xl font-extrabold text-accent">
            {initials}
          </span>
        )}
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold text-navy">
            {/* Ссылка растянута на всю карточку (after:inset-0) */}
            <Link to={`/masters/${master.id}`} className="after:absolute after:inset-0 after:rounded-2xl hover:text-accent-dark">
              {master.firstName} {master.lastName}
            </Link>
          </h3>
          <p className="flex items-center gap-1 text-sm font-semibold text-success">
            <BadgeCheck size={16} /> Профиль проверен
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {master.specializations.map((s) => (
          <span key={s.slug} className="rounded-lg bg-surface px-2.5 py-1 text-xs font-semibold text-navy">
            {s.name}
          </span>
        ))}
      </div>

      {master.about && <p className="mt-3 line-clamp-3 text-sm text-ink/65">{master.about}</p>}

      <dl className="mt-4 grid flex-1 grid-cols-2 content-end gap-3 text-sm">
        <div className="flex items-center gap-1.5 text-ink/75">
          <Star size={16} className="fill-accent text-accent" />
          <dt className="sr-only">Рейтинг</dt>
          <dd>
            <b className="text-navy">{master.rating.toFixed(1)}</b> ({master.reviewsCount})
          </dd>
        </div>
        <div className="flex items-center gap-1.5 text-ink/75">
          <Briefcase size={16} className="text-navy/40" />
          <dt className="sr-only">Опыт</dt>
          <dd>
            {master.experienceYears} {plural(master.experienceYears, ['год', 'года', 'лет'])} опыта
          </dd>
        </div>
        {master.city && (
          <div className="flex items-center gap-1.5 text-ink/75">
            <MapPin size={16} className="text-navy/40" />
            <dt className="sr-only">Город</dt>
            <dd>{master.city}</dd>
          </div>
        )}
        <div className="text-ink/75">
          <dt className="sr-only">Выполнено работ</dt>
          <dd>
            Работ: <b className="text-navy">{master.completedCount}</b>
          </dd>
        </div>
      </dl>
      {master.priceFrom != null && (
        <p className="mt-4 border-t border-navy/5 pt-3 text-sm text-ink/65">
          от <b className="text-navy">{formatMoney(master.priceFrom)}</b> {master.priceUnit}
        </p>
      )}
    </article>
  );
}

/** Поле поиска. key={q} у родителя сбрасывает введённый текст при смене фильтра в адресе. */
function SearchInput({ initial }) {
  const [value, setValue] = useState(initial);
  return (
    <label className="relative">
      <span className="sr-only">Поиск по имени или навыкам</span>
      <Search size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-ink/40" />
      <input
        name="q"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Имя или навыки"
        maxLength={80}
        className={`${selectClass} pl-11`}
      />
    </label>
  );
}

export default function MastersPage() {
  useDocumentTitle('Мастера');
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? '';
  const city = params.get('city') ?? '';
  const q = params.get('q') ?? '';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const { data: categories } = useAsync(() => publicService.categories());
  const { data: cities } = useAsync(() => publicService.masterCities());
  const { data, loading, error, reload } = useAsync(
    () => publicService.masters({ category: category || undefined, city: city || undefined, q: q || undefined, page, limit: 12 }),
    [category, city, q, page],
  );

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };

  const favorites = useFavoriteIds();
  const hasFilters = category || city || q;

  return (
    <>
      <PageHero
        image={images.teamSite}
        title="Мастера BuildPro"
        subtitle="Проверенные специалисты по строительству и ремонту. Подходящего мастера на ваш заказ подберёт менеджер."
        breadcrumbs={[{ label: 'Мастера' }]}
      />

      <Container className="py-12 lg:py-16">
        <p className="mb-8 flex items-start gap-3 rounded-2xl bg-accent/10 p-4 text-[15px] text-ink/80">
          <Info size={20} className="mt-0.5 shrink-0 text-accent-dark" />
          Заказчик не выбирает исполнителя напрямую: оставьте заявку, и менеджер назначит мастера нужной специализации, согласовав с вами стоимость и сроки.
        </p>

        <form
          className="grid gap-3 rounded-2xl bg-white p-4 ring-1 ring-navy/5 sm:grid-cols-2 lg:grid-cols-[2fr_1.3fr_1fr_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            setFilter('q', String(new FormData(e.currentTarget).get('q') ?? '').trim());
          }}
          role="search"
        >
          <SearchInput key={q} initial={q} />
          <label>
            <span className="sr-only">Специализация</span>
            <select value={category} onChange={(e) => setFilter('category', e.target.value)} className={selectClass}>
              <option value="">Все специализации</option>
              {(categories ?? []).map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Город</span>
            <select value={city} onChange={(e) => setFilter('city', e.target.value)} className={selectClass}>
              <option value="">Все города</option>
              {(cities ?? []).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" variant="dark" className="h-12">
            Найти
          </Button>
        </form>

        <div className="mt-8">
          {loading ? (
            <Spinner label="Загружаем мастеров…" />
          ) : error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : data.items.length === 0 ? (
            <EmptyState
              icon={UserRoundSearch}
              title={hasFilters ? 'По выбранным условиям мастеров не найдено' : 'Проверенные мастера скоро появятся'}
              text={
                hasFilters
                  ? 'Измените условия поиска или оставьте заявку — менеджер подберёт специалиста.'
                  : 'Мастера проходят проверку администратором. Вы уже можете оставить заявку — менеджер подберёт исполнителя.'
              }
              action={
                <div className="flex flex-col gap-3 sm:flex-row">
                  {hasFilters && (
                    <Button variant="outline-dark" onClick={() => setParams({})}>
                      Сбросить фильтры
                    </Button>
                  )}
                  <OrderButton />
                </div>
              }
            />
          ) : (
            <>
              <p className="mb-4 text-ink/60">
                Найдено: {data.total} {plural(data.total, ['мастер', 'мастера', 'мастеров'])}
              </p>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {data.items.map((m) => (
                  <MasterCard key={m.id} master={m} favorite={favorites.ids.has(m.id)} onFavorite={(on) => favorites.setFavorite(m.id, on)} />
                ))}
              </div>
              {data.pages > 1 && (
                <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Страницы">
                  <Button variant="outline-dark" size="sm" disabled={page <= 1} onClick={() => setFilter('page', String(page - 1))}>
                    <ChevronLeft size={16} /> Назад
                  </Button>
                  <span className="text-sm text-ink/70">
                    Страница {page} из {data.pages}
                  </span>
                  <Button
                    variant="outline-dark"
                    size="sm"
                    disabled={page >= data.pages}
                    onClick={() => setFilter('page', String(page + 1))}
                  >
                    Вперёд <ChevronRight size={16} />
                  </Button>
                </nav>
              )}
            </>
          )}
        </div>
      </Container>
    </>
  );
}

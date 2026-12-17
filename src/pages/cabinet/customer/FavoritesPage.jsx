import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MapPin, Star, Trash2 } from 'lucide-react';
import { Avatar, Badge, PageHeader } from '../../../components/dashboard/ui.jsx';
import Button from '../../../components/ui/Button.jsx';
import { EmptyState, ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { getErrorMessage } from '../../../services/api.js';
import { customerService } from '../../../services/cabinet.service.js';

export default function FavoritesPage() {
  useDocumentTitle('Избранные мастера');
  const { data, loading, error, reload } = useAsync(() => customerService.favorites());
  const [removed, setRemoved] = useState(() => new Set());
  const [busyId, setBusyId] = useState(null);

  async function remove(id) {
    setBusyId(id);
    try {
      await customerService.removeFavorite(id);
      setRemoved((s) => new Set(s).add(id));
    } catch (err) {
      window.alert(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  const items = data?.filter((m) => !removed.has(m.id));

  return (
    <>
      <PageHeader
        title="Избранные мастера"
        subtitle="Отметьте понравившихся мастеров — при оформлении заказа менеджер учтёт ваши пожелания. Связь с мастером — через менеджера."
      />
      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {items?.length === 0 && (
        <EmptyState
          icon={Heart}
          title="В избранном пока никого"
          text="Откройте каталог и нажмите на сердечко у понравившегося мастера."
          action={<Button to="/masters">Перейти в каталог</Button>}
        />
      )}
      {items?.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2">
          {items.map((m) => (
            <li key={m.id} className="flex items-start gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-navy/5">
              <Avatar src={m.avatarUrl} firstName={m.firstName} lastName={m.lastName} />
              <div className="min-w-0 flex-1">
                {m.available ? (
                  <Link to={`/masters/${m.id}`} className="font-bold text-navy hover:text-accent-dark">
                    {m.firstName} {m.lastName}
                  </Link>
                ) : (
                  <p className="font-bold text-navy">
                    {m.firstName} {m.lastName}
                  </p>
                )}
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink/65">
                  <span className="flex items-center gap-1">
                    <Star size={14} className="fill-accent text-accent" /> {m.rating.toFixed(1)} ({m.reviewsCount})
                  </span>
                  {m.city && (
                    <span className="flex items-center gap-1">
                      <MapPin size={14} /> {m.city}
                    </span>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {!m.available && <Badge tone="red">Сейчас недоступен</Badge>}
                  {m.specializations.map((s) => (
                    <Badge key={s.slug}>{s.name}</Badge>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => remove(m.id)}
                disabled={busyId === m.id}
                aria-label={`Убрать ${m.firstName} ${m.lastName} из избранного`}
                title="Убрать из избранного"
                className="rounded-lg p-2 text-ink/40 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
              >
                <Trash2 size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

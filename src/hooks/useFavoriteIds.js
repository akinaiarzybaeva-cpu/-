import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './useAuth.js';
import { customerService } from '../services/cabinet.service.js';

/** Множество id избранных мастеров текущего заказчика (для «сердечек» в каталоге). */
export function useFavoriteIds() {
  const { status, user } = useAuth();
  const isCustomer = status === 'authenticated' && user.role === 'CUSTOMER';
  const [loaded, setLoaded] = useState({ userId: null, ids: new Set() });

  useEffect(() => {
    if (!isCustomer) return;
    let alive = true;
    customerService
      .favoriteIds()
      .then((ids) => alive && setLoaded({ userId: user.id, ids: new Set(ids) }))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [isCustomer, user?.id]);

  const ids = isCustomer && loaded.userId === user?.id ? loaded.ids : new Set();
  const setFavorite = useCallback(
    (id, on) =>
      setLoaded((s) => {
        const next = new Set(s.ids);
        if (on) next.add(id);
        else next.delete(id);
        return { ...s, ids: next };
      }),
    [],
  );
  return { ids, setFavorite };
}

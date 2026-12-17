import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../services/api.js';

/**
 * Загрузка данных с состояниями loading / error и повтором.
 * deps — значения, при изменении которых запрос выполняется заново.
 * loading вычисляется из «ключа запроса», поэтому эффект не вызывает setState синхронно.
 */
export function useAsync(loader, deps = []) {
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([...deps, attempt]);
  const [result, setResult] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    let alive = true;
    loader()
      .then((data) => alive && setResult({ key, data, error: null }))
      .catch((error) => alive && setResult({ key, data: null, error: getErrorMessage(error) }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const loading = result.key !== key;
  return {
    loading,
    data: loading ? null : result.data,
    error: loading ? null : result.error,
    reload,
  };
}

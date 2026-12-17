import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** При смене страницы прокручивает вверх, а для ссылок с #якорем — к нужной секции. */
export default function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0 });
      return;
    }
    // Ждём отрисовки секции (данные главной могут подгружаться)
    let attempts = 0;
    const timer = setInterval(() => {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el || ++attempts > 20) {
        clearInterval(timer);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 50);
    return () => clearInterval(timer);
  }, [pathname, hash]);

  return null;
}

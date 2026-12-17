import { useEffect } from 'react';

/** Заголовок вкладки браузера: «<title> — BuildPro». */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — BuildPro` : 'BuildPro — Строим вместе!';
  }, [title]);
}

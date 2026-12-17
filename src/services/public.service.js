import { api } from './api.js';

// Справочники меняются редко — кешируем на время сессии (при ошибке кеш сбрасывается)
const cache = new Map();
function cached(key, loader) {
  if (!cache.has(key)) {
    cache.set(
      key,
      loader().catch((error) => {
        cache.delete(key);
        throw error;
      }),
    );
  }
  return cache.get(key);
}

/** Сбросить кеш справочника (например, после изменения настроек сайта администратором). */
export const invalidatePublicCache = (key) => cache.delete(key);

const data = (response) => response.data;

export const publicService = {
  categories: () => cached('categories', () => api.get('/categories').then(data)),
  settings: () => cached('settings', () => api.get('/settings/public').then(data)),
  category: (slug) => api.get(`/categories/${encodeURIComponent(slug)}`).then(data),
  masters: (params) => api.get('/masters', { params }).then(data),
  master: (id) => api.get(`/masters/${encodeURIComponent(id)}`).then(data),
  masterCities: () => api.get('/masters/cities').then(data),
  latestReviews: () => api.get('/reviews/latest').then(data),
  latestProjects: () => api.get('/projects/latest').then(data),
  sendContact: (payload) => api.post('/contact', payload).then(data),
};

import { api } from './api.js';

const data = (r) => r.data;

export const orderService = {
  list: (params) => api.get('/orders', { params }).then(data),
  stats: () => api.get('/orders/stats').then(data),
  offers: () => api.get('/orders/offers').then(data),
  get: (id) => api.get(`/orders/${id}`).then(data),
  candidates: (id, params) => api.get(`/orders/${id}/candidates`, { params }).then(data),
  /** Действие над заказом. Ответ: { message, order } (order = null, если заказ стал недоступен). */
  act: (id, action, payload = {}) => api.post(`/orders/${id}/actions/${action}`, payload).then(data),
  create: ({ photos, ...fields }) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) form.append(key, value ?? '');
    photos.forEach((p) => form.append('photos', p));
    return api.post('/orders', form, { timeout: 120000 }).then(data);
  },
};

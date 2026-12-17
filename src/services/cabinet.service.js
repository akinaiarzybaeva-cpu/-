import { api } from './api.js';

const data = (r) => r.data;

export const profileService = {
  update: (payload) => api.patch('/profile', payload).then(data),
};

export const masterService = {
  profile: () => api.get('/master/profile').then(data),
  updateProfile: (payload) => api.put('/master/profile', payload).then(data),
  resubmit: () => api.post('/master/profile/resubmit').then(data),
  uploadAvatar: (file) => {
    const form = new FormData();
    form.append('avatar', file);
    return api.post('/master/avatar', form, { timeout: 60000 }).then(data);
  },
  deleteAvatar: () => api.delete('/master/avatar').then(data),
  createPortfolio: ({ title, description, categoryId, photos }) => {
    const form = new FormData();
    form.append('title', title);
    form.append('description', description);
    form.append('categoryId', categoryId);
    photos.forEach((p) => form.append('photos', p));
    return api.post('/master/portfolio', form, { timeout: 120000 }).then(data);
  },
  deletePortfolio: (id) => api.delete(`/master/portfolio/${id}`).then(data),
};

export const customerService = {
  favorites: () => api.get('/customer/favorites').then(data),
  favoriteIds: () => api.get('/customer/favorites/ids').then(data),
  addFavorite: (masterId) => api.post(`/customer/favorites/${masterId}`).then(data),
  removeFavorite: (masterId) => api.delete(`/customer/favorites/${masterId}`).then(data),
};

export const staffService = {
  stats: () => api.get('/staff/stats').then(data),
  contactRequests: (params) => api.get('/staff/contact-requests', { params }).then(data),
  updateContactRequest: (id, status) => api.patch(`/staff/contact-requests/${id}`, { status }).then(data),
  masters: (params) => api.get('/staff/masters', { params }).then(data),
  master: (id) => api.get(`/staff/masters/${id}`).then(data),
};

export const adminPanelService = {
  users: (params) => api.get('/admin/users', { params }).then(data),
  setBlocked: (id, blocked, reason) => api.patch(`/admin/users/${id}/block`, { blocked, reason }).then(data),
  updateManager: (id, payload) => api.patch(`/admin/managers/${id}`, payload).then(data),
  verifyMaster: (id, status, note) => api.patch(`/admin/masters/${id}/verification`, { status, note }).then(data),
  categories: () => api.get('/admin/categories').then(data),
  createCategory: (payload) => api.post('/admin/categories', payload).then(data),
  updateCategory: (id, payload) => api.patch(`/admin/categories/${id}`, payload).then(data),
  createService: (categoryId, payload) => api.post(`/admin/categories/${categoryId}/services`, payload).then(data),
  updateService: (id, payload) => api.patch(`/admin/services/${id}`, payload).then(data),
  commission: () => api.get('/admin/commission').then(data),
  setCommission: (payload) => api.post('/admin/commission', payload).then(data),
  settings: () => api.get('/admin/settings').then(data),
  saveSettings: (payload) => api.put('/admin/settings', payload).then(data),
  logs: (params) => api.get('/admin/logs', { params }).then(data),
};

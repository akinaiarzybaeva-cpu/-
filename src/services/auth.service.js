import { api } from './api.js';

export const authService = {
  register: (data) => api.post('/auth/register', data).then((r) => r.data),
  login: (email, password) => api.post('/auth/login', { email, password }).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data.user),
  logoutAll: () => api.post('/auth/logout-all').then((r) => r.data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (data) => api.post('/auth/reset-password', data).then((r) => r.data),
  changePassword: (data) => api.patch('/auth/password', data).then((r) => r.data),
};

export const adminService = {
  managers: () => api.get('/admin/managers').then((r) => r.data),
  createManager: (data) => api.post('/admin/managers', data).then((r) => r.data.user),
};

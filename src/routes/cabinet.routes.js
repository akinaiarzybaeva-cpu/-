import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadImage, uploadImages } from '../middleware/upload.js';
import { updateMyProfile } from '../controllers/profile.controller.js';
import {
  createPortfolioItem,
  deleteAvatar,
  deletePortfolioItem,
  getMyMasterProfile,
  resubmitVerification,
  updateMyMasterProfile,
  uploadAvatar,
} from '../controllers/masterCabinet.controller.js';
import { addFavorite, listFavoriteIds, listFavorites, removeFavorite } from '../controllers/favorites.controller.js';
import {
  getMaster,
  getStats,
  listContactRequests,
  listMasters,
  updateContactRequest,
} from '../controllers/staff.controller.js';
import {
  contactListQuery,
  contactUpdateSchema,
  idParams,
  masterProfileSchema,
  mastersStaffQuery,
  portfolioSchema,
  profileSchema,
} from '../validators/cabinet.schemas.js';

// Маршруты личных кабинетов. Роль проверяется здесь, на сервере, для каждого раздела.
// authenticate подключается к каждому разделу, а не ко всему роутеру: иначе неизвестные адреса /api
// отвечали бы 401 вместо 404.
const router = Router();

// Свой профиль — любая роль
router.patch('/profile', authenticate, validate({ body: profileSchema }), updateMyProfile);

// Кабинет мастера
const master = Router();
master.use(requireRole('MASTER'));
master.get('/profile', getMyMasterProfile);
master.put('/profile', validate({ body: masterProfileSchema }), updateMyMasterProfile);
master.post('/profile/resubmit', resubmitVerification);
master.post('/avatar', uploadImage('avatar'), uploadAvatar);
master.delete('/avatar', deleteAvatar);
master.post('/portfolio', uploadImages('photos', 6), validate({ body: portfolioSchema }), createPortfolioItem);
master.delete('/portfolio/:id', validate({ params: idParams }), deletePortfolioItem);
router.use('/master', authenticate, master);

// Кабинет заказчика
const customer = Router();
customer.use(requireRole('CUSTOMER'));
customer.get('/favorites', listFavorites);
customer.get('/favorites/ids', listFavoriteIds);
customer.post('/favorites/:id', validate({ params: idParams }), addFavorite);
customer.delete('/favorites/:id', validate({ params: idParams }), removeFavorite);
router.use('/customer', authenticate, customer);

// Менеджер и администратор
const staff = Router();
staff.use(requireRole('MANAGER', 'ADMIN'));
staff.get('/stats', getStats);
staff.get('/contact-requests', validate({ query: contactListQuery }), listContactRequests);
staff.patch('/contact-requests/:id', validate({ params: idParams, body: contactUpdateSchema }), updateContactRequest);
staff.get('/masters', validate({ query: mastersStaffQuery }), listMasters);
staff.get('/masters/:id', validate({ params: idParams }), getMaster);
router.use('/staff', authenticate, staff);

export default router;

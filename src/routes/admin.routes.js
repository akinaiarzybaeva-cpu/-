import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createManager, listManagers } from '../controllers/admin.controller.js';
import {
  createCategory,
  createService,
  getCommission,
  getSiteSettings,
  listCategoriesAdmin,
  listLogs,
  listUsers,
  setCommission,
  setMasterVerification,
  setUserBlocked,
  updateCategory,
  updateManager,
  updateService,
  updateSiteSettings,
} from '../controllers/adminPanel.controller.js';
import { createManagerSchema } from '../validators/auth.schemas.js';
import {
  blockSchema,
  categoryCreateSchema,
  categoryUpdateSchema,
  commissionSchema,
  idParams,
  logsQuery,
  managerUpdateSchema,
  serviceCreateSchema,
  serviceUpdateSchema,
  siteSettingsSchema,
  usersQuery,
  verificationSchema,
} from '../validators/cabinet.schemas.js';

// Все маршруты администратора: только с действительным токеном и ролью ADMIN
const router = Router();
router.use(authenticate, requireRole('ADMIN'));

router.get('/users', validate({ query: usersQuery }), listUsers);
router.patch('/users/:id/block', validate({ params: idParams, body: blockSchema }), setUserBlocked);

router.get('/managers', listManagers);
router.post('/managers', validate({ body: createManagerSchema }), createManager);
router.patch('/managers/:id', validate({ params: idParams, body: managerUpdateSchema }), updateManager);

router.patch('/masters/:id/verification', validate({ params: idParams, body: verificationSchema }), setMasterVerification);

router.get('/categories', listCategoriesAdmin);
router.post('/categories', validate({ body: categoryCreateSchema }), createCategory);
router.patch('/categories/:id', validate({ params: idParams, body: categoryUpdateSchema }), updateCategory);
router.post('/categories/:id/services', validate({ params: idParams, body: serviceCreateSchema }), createService);
router.patch('/services/:id', validate({ params: idParams, body: serviceUpdateSchema }), updateService);

router.get('/commission', getCommission);
router.post('/commission', validate({ body: commissionSchema }), setCommission);

router.get('/settings', getSiteSettings);
router.put('/settings', validate({ body: siteSettingsSchema }), updateSiteSettings);

router.get('/logs', validate({ query: logsQuery }), listLogs);

export default router;

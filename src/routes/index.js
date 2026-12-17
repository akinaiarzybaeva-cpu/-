import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { getHealth } from '../controllers/health.controller.js';
import { getCategory, listCategories } from '../controllers/category.controller.js';
import { getPublicMaster, listMasterCities, listPublicMasters } from '../controllers/master.controller.js';
import { latestProjects, latestReviews, publicSettings } from '../controllers/showcase.controller.js';
import { contactSchema, createContactRequest } from '../controllers/contact.controller.js';
import authRoutes from './auth.routes.js';
import adminRoutes from './admin.routes.js';
import cabinetRoutes from './cabinet.routes.js';
import orderRoutes from './order.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/orders', orderRoutes);

// Ограничение для публичных форм: защита от спама
const formLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Слишком много обращений. Повторите попытку через 15 минут.' },
});

const slugParams = z.object({ slug: z.string().regex(/^[a-z0-9-]{1,80}$/, 'Некорректный адрес категории') });

const mastersQuery = z.object({
  category: z.string().regex(/^[a-z0-9-]{1,80}$/).optional(),
  city: z.string().trim().max(80).optional(),
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
});

router.get('/health', getHealth);

router.get('/categories', listCategories);
router.get('/categories/:slug', validate({ params: slugParams }), getCategory);

router.get('/masters', validate({ query: mastersQuery }), listPublicMasters);
router.get('/masters/cities', listMasterCities);
router.get('/masters/:id', validate({ params: z.object({ id: z.string().regex(/^[a-z0-9]{20,40}$/, 'Некорректный адрес мастера') }) }), getPublicMaster);

router.get('/reviews/latest', latestReviews);
router.get('/projects/latest', latestProjects);
router.get('/settings/public', publicSettings);

router.post('/contact', formLimiter, validate({ body: contactSchema }), createContactRequest);

// Личные кабинеты (после публичных маршрутов: все требуют входа)
router.use(cabinetRoutes);

export default router;

import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadImages } from '../middleware/upload.js';
import { idParams } from '../validators/cabinet.schemas.js';
import { candidatesQuery, orderActionParams, orderCreateSchema, orderListQuery } from '../validators/order.schemas.js';
import {
  createOrder,
  getOrder,
  listCandidates,
  listMyOffers,
  listOrders,
  orderStats,
  runAction,
} from '../controllers/order.controller.js';

// Заказы. Кто что видит и может делать — решает order.service (canView, ACTIONS), а не интерфейс.
const router = Router();
router.use(authenticate);

// Не больше 10 новых заявок в час от одного заказчика — защита от случайных повторов и спама
const createLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => req.user.id,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Слишком много новых заявок за час. Попробуйте позже.' },
});

router.get('/', validate({ query: orderListQuery }), listOrders);
router.get('/stats', orderStats);
router.get('/offers', requireRole('MASTER'), listMyOffers);
router.post('/', requireRole('CUSTOMER'), createLimiter, uploadImages('photos', 6), validate({ body: orderCreateSchema }), createOrder);
router.get('/:id', validate({ params: idParams }), getOrder);
router.get('/:id/candidates', requireRole('MANAGER', 'ADMIN'), validate({ params: idParams, query: candidatesQuery }), listCandidates);
router.post('/:id/actions/:action', validate({ params: orderActionParams }), runAction);

export default router;

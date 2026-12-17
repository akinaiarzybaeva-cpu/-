import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import {
  changePassword,
  forgotPassword,
  login,
  logoutAll,
  me,
  register,
  resetPassword,
} from '../controllers/auth.controller.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validators/auth.schemas.js';

const limiter = (limit, windowMinutes, message, extra = {}) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message },
    ...extra,
  });

// Подбор пароля: считаем только неудачные попытки входа
const loginLimiter = limiter(10, 15, 'Слишком много попыток входа. Повторите через 15 минут.', {
  skipSuccessfulRequests: true,
});
const registerLimiter = limiter(10, 60, 'Слишком много регистраций с вашего адреса. Повторите позже.');
// Отдельные счётчики: запрос письма и сохранение нового пароля по ссылке
const forgotLimiter = limiter(5, 60, 'Слишком много запросов восстановления пароля. Повторите через час.');
const resetLimiter = limiter(10, 60, 'Слишком много попыток сменить пароль по ссылке. Повторите через час.');

const router = Router();

router.post('/register', registerLimiter, validate({ body: registerSchema }), register);
router.post('/login', loginLimiter, validate({ body: loginSchema }), login);
router.get('/me', authenticate, me);
router.post('/logout-all', authenticate, logoutAll);
router.post('/forgot-password', forgotLimiter, validate({ body: forgotPasswordSchema }), forgotPassword);
router.post('/reset-password', resetLimiter, validate({ body: resetPasswordSchema }), resetPassword);
router.patch('/password', authenticate, loginLimiter, validate({ body: changePasswordSchema }), changePassword);

export default router;

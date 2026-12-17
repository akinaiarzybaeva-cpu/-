import { ZodError } from 'zod';
import multer from 'multer';
import { multerErrorMessage } from './upload.js';
import { AppError } from '../utils/AppError.js';
import { isProduction } from '../config/env.js';

export function notFound(req, res) {
  res.status(404).json({ message: `Маршрут ${req.method} ${req.originalUrl} не найден` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      message: 'Проверьте правильность заполнения полей',
      errors: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }

  if (err instanceof multer.MulterError) {
    return res.status(400).json({ message: multerErrorMessage(err) });
  }

  if (err instanceof AppError) {
    // details — массив ошибок полей [{ field, message }], как у ошибок Zod
    return res.status(err.statusCode).json({
      message: err.message,
      ...(err.code && { code: err.code }),
      ...(err.details && { errors: err.details }),
    });
  }

  // Нарушение уникальности (например, одновременная регистрация с одной почтой)
  if (err?.code === 'P2002') {
    return res.status(409).json({ message: 'Запись с такими данными уже существует' });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Некорректный формат данных (JSON)' });
  }

  console.error(err);
  res.status(500).json({
    message: 'Внутренняя ошибка сервера. Попробуйте позже.',
    ...(isProduction ? {} : { debug: err?.message }),
  });
}

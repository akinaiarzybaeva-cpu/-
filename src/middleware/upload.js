import multer from 'multer';
import { AppError } from '../utils/AppError.js';

export const MAX_IMAGE_MB = 5;
const allowed = new Set(['image/jpeg', 'image/png', 'image/webp']);

/**
 * Приём изображений в память (до 5 МБ каждое). Содержимое файла дополнительно
 * проверяется в storage.service (по сигнатуре), заголовку Content-Type не доверяем.
 */
const images = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_MB * 1024 * 1024, files: 6, fields: 20 },
  fileFilter: (req, file, cb) =>
    allowed.has(file.mimetype) ? cb(null, true) : cb(AppError.badRequest('Можно загрузить только JPG, PNG или WebP')),
});

export const uploadImage = (field) => images.single(field);
export const uploadImages = (field, max) => images.array(field, max);

const multerMessages = {
  LIMIT_FILE_SIZE: `Файл больше ${MAX_IMAGE_MB} МБ`,
  LIMIT_FILE_COUNT: 'Слишком много файлов',
  LIMIT_UNEXPECTED_FILE: 'Слишком много файлов или неверное поле формы',
};

export const multerErrorMessage = (err) => multerMessages[err.code] ?? 'Ошибка загрузки файла';

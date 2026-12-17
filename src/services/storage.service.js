import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env, isProduction } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/**
 * Хранилище изображений.
 *  • Cloudinary — если заданы CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET (основной вариант, в т. ч. production).
 *  • Папка backend/uploads — только в режиме разработки, когда ключей Cloudinary нет.
 * В production без Cloudinary загрузка честно отклоняется с ошибкой 503.
 */
const cloudinary =
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
    ? { cloud: env.CLOUDINARY_CLOUD_NAME, key: env.CLOUDINARY_API_KEY, secret: env.CLOUDINARY_API_SECRET }
    : null;

export const UPLOADS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'uploads');
export const storageMode = cloudinary ? 'cloudinary' : isProduction ? 'disabled' : 'local';

// Тип файла определяем по содержимому, а не по имени/заголовку от клиента
const signatures = [
  { ext: 'jpg', mime: 'image/jpeg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: 'png', mime: 'image/png', test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: 'webp', mime: 'image/webp', test: (b) => b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' },
];

export function detectImage(buffer) {
  return signatures.find((s) => buffer.length > 12 && s.test(buffer)) ?? null;
}

function sign(params) {
  const payload = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return crypto.createHash('sha1').update(payload + cloudinary.secret).digest('hex');
}

async function uploadToCloudinary(buffer, type, folder) {
  const params = { folder: `buildpro/${folder}`, timestamp: Math.floor(Date.now() / 1000) };
  const form = new FormData();
  form.append('file', new Blob([buffer], { type: type.mime }));
  form.append('api_key', cloudinary.key);
  form.append('timestamp', String(params.timestamp));
  form.append('folder', params.folder);
  form.append('signature', sign(params));

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudinary.cloud}/image/upload`, { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('Cloudinary: ошибка загрузки', res.status, data?.error?.message);
    throw new AppError(502, 'Не удалось сохранить фото в хранилище. Попробуйте позже.');
  }
  return { url: data.secure_url, publicId: data.public_id };
}

async function uploadToDisk(buffer, type, folder) {
  const dir = path.join(UPLOADS_DIR, folder);
  await fs.mkdir(dir, { recursive: true });
  const name = `${crypto.randomBytes(16).toString('hex')}.${type.ext}`;
  await fs.writeFile(path.join(dir, name), buffer);
  return { url: `/uploads/${folder}/${name}`, publicId: `local:${folder}/${name}` };
}

/** Сохраняет изображение (файл из multer) и возвращает { url, publicId, mimeType, size, originalName }. */
export async function saveImage(file, folder) {
  if (storageMode === 'disabled') {
    throw new AppError(503, 'Загрузка фото не настроена на сервере (нужны ключи Cloudinary). Обратитесь к администратору.');
  }
  const type = detectImage(file.buffer);
  if (!type) throw AppError.badRequest('Файл не является изображением JPG, PNG или WebP');

  const stored = cloudinary ? await uploadToCloudinary(file.buffer, type, folder) : await uploadToDisk(file.buffer, type, folder);
  return { ...stored, mimeType: type.mime, size: file.size, originalName: file.originalname?.slice(0, 200) ?? null };
}

/** Удаляет изображение из хранилища. Ошибки только логируются: запись в БД важнее файла. */
export async function deleteImage(publicId) {
  if (!publicId) return;
  try {
    if (publicId.startsWith('local:')) {
      const target = path.resolve(UPLOADS_DIR, publicId.slice(6));
      if (target.startsWith(UPLOADS_DIR + path.sep)) await fs.rm(target, { force: true });
      return;
    }
    if (!cloudinary) return;
    const params = { public_id: publicId, timestamp: Math.floor(Date.now() / 1000) };
    const form = new FormData();
    form.append('public_id', publicId);
    form.append('api_key', cloudinary.key);
    form.append('timestamp', String(params.timestamp));
    form.append('signature', sign(params));
    await fetch(`https://api.cloudinary.com/v1_1/${cloudinary.cloud}/image/destroy`, { method: 'POST', body: form });
  } catch (err) {
    console.error('Не удалось удалить файл', publicId, err.message);
  }
}

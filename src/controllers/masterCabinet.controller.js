import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { deleteImage, saveImage } from '../services/storage.service.js';
import { masterProfileSelect, profileChecklist, serializeMaster } from '../services/master.service.js';

const MAX_PORTFOLIO = 30;

async function loadOwnProfile(userId) {
  const m = await prisma.masterProfile.findUnique({ where: { userId }, select: masterProfileSelect });
  if (!m) throw AppError.notFound('Анкета мастера не найдена');
  return m;
}

export async function getMyMasterProfile(req, res) {
  res.json(serializeMaster(await loadOwnProfile(req.user.id), { contacts: true }));
}

export async function updateMyMasterProfile(req, res) {
  const { specializationIds, ...fields } = req.valid.body;

  const unique = [...new Set(specializationIds)];
  const found = await prisma.category.count({ where: { id: { in: unique }, isActive: true } });
  if (found !== unique.length) throw AppError.badRequest('Выбрана несуществующая или отключённая специализация');

  await prisma.masterProfile.update({
    where: { userId: req.user.id },
    data: { ...fields, specializations: { set: unique.map((id) => ({ id })) } },
  });
  res.json({ ...serializeMaster(await loadOwnProfile(req.user.id), { contacts: true }), message: 'Анкета сохранена' });
}

/** Повторная отправка на проверку — только после отклонения и только заполненной анкеты. */
export async function resubmitVerification(req, res) {
  const m = await loadOwnProfile(req.user.id);
  if (m.verificationStatus !== 'REJECTED') throw AppError.badRequest('Анкета уже на проверке или подтверждена');
  const missing = profileChecklist(m).filter((c) => !c.done);
  if (missing.length) throw AppError.badRequest(`Заполните анкету: ${missing.map((c) => c.label.toLowerCase()).join(', ')}`);

  await prisma.masterProfile.update({
    where: { id: m.id },
    data: { verificationStatus: 'PENDING', verificationNote: null },
  });
  res.json({ ...serializeMaster(await loadOwnProfile(req.user.id), { contacts: true }), message: 'Анкета отправлена на проверку' });
}

export async function uploadAvatar(req, res) {
  if (!req.file) throw AppError.badRequest('Выберите фото');
  const stored = await saveImage(req.file, 'avatars');

  const old = await prisma.file.findMany({ where: { uploadedById: req.user.id, kind: 'AVATAR' } });
  await prisma.$transaction([
    prisma.file.deleteMany({ where: { id: { in: old.map((f) => f.id) } } }),
    prisma.file.create({ data: { ...stored, kind: 'AVATAR', uploadedById: req.user.id } }),
    prisma.masterProfile.update({ where: { userId: req.user.id }, data: { avatarUrl: stored.url } }),
  ]);
  await Promise.all(old.map((f) => deleteImage(f.publicId)));

  res.json({ avatarUrl: stored.url });
}

export async function deleteAvatar(req, res) {
  const old = await prisma.file.findMany({ where: { uploadedById: req.user.id, kind: 'AVATAR' } });
  await prisma.$transaction([
    prisma.file.deleteMany({ where: { id: { in: old.map((f) => f.id) } } }),
    prisma.masterProfile.update({ where: { userId: req.user.id }, data: { avatarUrl: null } }),
  ]);
  await Promise.all(old.map((f) => deleteImage(f.publicId)));
  res.json({ avatarUrl: null });
}

export async function createPortfolioItem(req, res) {
  const files = req.files ?? [];
  if (!files.length) throw AppError.badRequest('Добавьте хотя бы одно фото работы', [{ field: 'photos', message: 'Добавьте хотя бы одно фото' }]);

  const { title, description, categoryId } = req.valid.body;
  const master = await prisma.masterProfile.findUnique({ where: { userId: req.user.id }, select: { id: true, _count: { select: { portfolio: true } } } });
  if (master._count.portfolio >= MAX_PORTFOLIO) throw AppError.badRequest(`В портфолио может быть не больше ${MAX_PORTFOLIO} работ`);
  if (categoryId && !(await prisma.category.count({ where: { id: categoryId } }))) {
    throw AppError.badRequest('Категория не найдена', [{ field: 'categoryId', message: 'Категория не найдена' }]);
  }

  // Сначала сохраняем все фото; если что-то не удалось — удаляем уже загруженные
  const stored = [];
  try {
    for (const file of files) stored.push(await saveImage(file, 'portfolio'));
  } catch (err) {
    await Promise.all(stored.map((s) => deleteImage(s.publicId)));
    throw err;
  }

  const item = await prisma.portfolioItem.create({
    data: {
      masterId: master.id,
      title,
      description,
      categoryId,
      photos: { create: stored.map((s) => ({ ...s, kind: 'PORTFOLIO', uploadedById: req.user.id })) },
    },
    select: masterProfileSelect.portfolio.select,
  });
  res.status(201).json(item);
}

export async function deletePortfolioItem(req, res) {
  const item = await prisma.portfolioItem.findFirst({
    where: { id: req.valid.params.id, master: { userId: req.user.id } }, // только своё портфолио
    select: { id: true, photos: { select: { publicId: true } } },
  });
  if (!item) throw AppError.notFound('Работа не найдена');

  await prisma.portfolioItem.delete({ where: { id: item.id } });
  await Promise.all(item.photos.map((p) => deleteImage(p.publicId)));
  res.json({ message: 'Работа удалена из портфолио' });
}

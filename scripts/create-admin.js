// Создание (или сброс пароля) аккаунта администратора.
// Данные берутся из .env: ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_FIRST_NAME, ADMIN_LAST_NAME, ADMIN_PHONE.
//   npm run admin:create            — создать, если администратора с такой почтой нет
//   npm run admin:create -- --reset — задать пароль из .env существующему администратору
import 'dotenv/config';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { email, password, personName, phone } from '../src/validators/common.js';
import { hashPassword } from '../src/utils/password.js';

z.config(z.locales.ru());

const schema = z.object({
  ADMIN_EMAIL: email,
  ADMIN_PASSWORD: password.refine((v) => v.length >= 12, 'Пароль администратора: минимум 12 символов'),
  ADMIN_FIRST_NAME: personName('имя').default('Администратор'),
  ADMIN_LAST_NAME: personName('фамилию').default('BuildPro'),
  ADMIN_PHONE: phone.default('+996000000000'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Заполните данные администратора в backend/.env:');
  for (const i of parsed.error.issues) console.error(`  • ${i.path.join('.')}: ${i.message}`);
  process.exit(1);
}
const cfg = parsed.data;
const reset = process.argv.includes('--reset');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

try {
  const existing = await prisma.user.findUnique({ where: { email: cfg.ADMIN_EMAIL } });

  if (existing && existing.role !== 'ADMIN') {
    console.error(`Почта ${cfg.ADMIN_EMAIL} уже занята пользователем с ролью ${existing.role}. Укажите другую.`);
    process.exitCode = 1;
  } else if (existing && !reset) {
    console.log(`Администратор ${cfg.ADMIN_EMAIL} уже существует. Чтобы задать пароль из .env: npm run admin:create -- --reset`);
  } else if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: { passwordHash: await hashPassword(cfg.ADMIN_PASSWORD), isBlocked: false, tokenVersion: { increment: 1 } },
    });
    console.log(`Пароль администратора ${cfg.ADMIN_EMAIL} обновлён.`);
  } else {
    await prisma.user.create({
      data: {
        email: cfg.ADMIN_EMAIL,
        passwordHash: await hashPassword(cfg.ADMIN_PASSWORD),
        firstName: cfg.ADMIN_FIRST_NAME,
        lastName: cfg.ADMIN_LAST_NAME,
        phone: cfg.ADMIN_PHONE,
        role: 'ADMIN',
      },
    });
    console.log(`Администратор создан: ${cfg.ADMIN_EMAIL}`);
  }
} finally {
  await prisma.$disconnect();
}

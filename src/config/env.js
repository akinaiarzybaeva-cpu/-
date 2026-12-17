import 'dotenv/config';
import { z } from 'zod';

// Стандартные сообщения валидации — на русском (env.js импортируется первым во всём приложении)
z.config(z.locales.ru());

// Все переменные окружения проверяются при старте: сервер не запустится с неполной конфигурацией.
const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().url('DATABASE_URL должен быть корректной строкой подключения'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(1),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET должен содержать минимум 32 символа'),
  JWT_EXPIRES_IN: z.string().default('7d'),

  // Почта для восстановления пароля (SMTP). Без неё в разработке ссылка выводится в консоль API,
  // а в production восстановление честно сообщает, что недоступно.
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_SECURE: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().optional(),

  // Необязательные интеграции: если пусто — функция честно сообщает, что не настроена
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  TELEGRAM_BOT_TOKEN: z.string().optional(),
  TELEGRAM_CHAT_IDS: z.string().optional(),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('Ошибка конфигурации (.env):');
  for (const issue of parsed.error.issues) {
    console.error(`  • ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';

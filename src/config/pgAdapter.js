import { PrismaPg } from '@prisma/adapter-pg';

/**
 * Адаптер PostgreSQL для Prisma. Схема берётся из параметра ?schema= в строке подключения
 * (как у Prisma CLI); без него — public. Сам драйвер pg этот параметр игнорирует.
 */
export function createPgAdapter(connectionString) {
  let schema;
  try {
    schema = new URL(connectionString).searchParams.get('schema') || undefined;
  } catch {
    schema = undefined;
  }
  return new PrismaPg({ connectionString }, schema ? { schema } : undefined);
}

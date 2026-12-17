// Начальные справочные данные. Скрипт идемпотентен: повторный запуск ничего не дублирует.
// Запуск: npm run db:seed
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const categories = [
  { slug: 'house-construction', name: 'Строительство домов', icon: 'House', description: 'Возведение частных домов и коттеджей под ключ: от проекта до сдачи объекта.' },
  { slug: 'foundation', name: 'Фундаментные работы', icon: 'Layers', description: 'Ленточные, плитные и свайные фундаменты с расчётом нагрузок и гидроизоляцией.' },
  { slug: 'roofing', name: 'Кровельные работы', icon: 'Triangle', description: 'Монтаж и ремонт кровли любой сложности, утепление и водосточные системы.' },
  { slug: 'apartment-renovation', name: 'Ремонт квартир', icon: 'Building2', description: 'Косметический и капитальный ремонт квартир с соблюдением сроков и сметы.' },
  { slug: 'finishing', name: 'Отделочные работы', icon: 'PaintRoller', description: 'Штукатурка, шпаклёвка, покраска, укладка плитки и напольных покрытий.' },
  { slug: 'electrical', name: 'Электромонтаж', icon: 'Zap', description: 'Проектирование и монтаж электропроводки, щитов, освещения по нормам безопасности.' },
  { slug: 'plumbing', name: 'Сантехнические работы', icon: 'Droplets', description: 'Водоснабжение, канализация, отопление, установка сантехники.' },
  { slug: 'windows-doors', name: 'Установка окон и дверей', icon: 'DoorOpen', description: 'Монтаж окон, входных и межкомнатных дверей с регулировкой и отделкой откосов.' },
  { slug: 'facade', name: 'Фасадные работы', icon: 'Building', description: 'Утепление и облицовка фасадов, вентилируемые фасады, декоративная штукатурка.' },
  { slug: 'landscaping', name: 'Благоустройство территории', icon: 'Trees', description: 'Мощение, озеленение, заборы, освещение и дренаж участка.' },
];

// Типовые виды работ внутри категорий. Цены не указываются: стоимость согласует менеджер по заявке.
const services = {
  'house-construction': ['Строительство дома под ключ', 'Возведение коробки дома', 'Каркасные дома', 'Дома из газоблока и кирпича'],
  foundation: ['Ленточный фундамент', 'Монолитная плита', 'Свайный фундамент', 'Гидроизоляция фундамента'],
  roofing: ['Монтаж кровли', 'Ремонт кровли', 'Утепление кровли', 'Водосточные системы'],
  'apartment-renovation': ['Косметический ремонт', 'Капитальный ремонт', 'Ремонт в новостройке', 'Ремонт ванной комнаты'],
  finishing: ['Штукатурка и шпаклёвка стен', 'Покраска и обои', 'Укладка плитки', 'Напольные покрытия'],
  electrical: ['Замена электропроводки', 'Монтаж электрощита', 'Установка освещения', 'Розетки и выключатели'],
  plumbing: ['Разводка водопровода и канализации', 'Установка сантехники', 'Монтаж отопления', 'Тёплый пол'],
  'windows-doors': ['Установка пластиковых окон', 'Входные двери', 'Межкомнатные двери', 'Отделка откосов'],
  facade: ['Утепление фасада', 'Вентилируемый фасад', 'Декоративная штукатурка', 'Облицовка фасада'],
  landscaping: ['Мощение дорожек и площадок', 'Озеленение и газон', 'Установка заборов', 'Дренаж и ливнёвка'],
};

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[а-яё]/g, (ch) => translit[ch] ?? '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const translit = Object.fromEntries(
  'а:a б:b в:v г:g д:d е:e ё:e ж:zh з:z и:i й:y к:k л:l м:m н:n о:o п:p р:r с:s т:t у:u ф:f х:h ц:ts ч:ch ш:sh щ:sch ъ: ы:y ь: э:e ю:yu я:ya'
    .split(' ')
    .map((pair) => pair.split(':')),
);

async function main() {
  for (const [index, c] of categories.entries()) {
    const category = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, description: c.description, icon: c.icon, sortOrder: index },
      create: { ...c, sortOrder: index },
    });
    for (const name of services[c.slug] ?? []) {
      const slug = `${c.slug}--${slugify(name)}`;
      await prisma.service.upsert({
        where: { slug },
        update: { name, categoryId: category.id },
        create: { name, slug, categoryId: category.id },
      });
    }
  }
  console.log(`Категории: ${categories.length}, услуги: ${Object.values(services).flat().length}`);

  // Начальная ставка комиссии; дальше её меняет администратор (история сохраняется)
  const commissionCount = await prisma.commission.count();
  if (commissionCount === 0) {
    await prisma.commission.create({ data: { ratePercent: 10, note: 'Начальное значение при установке' } });
    console.log('Комиссия платформы: 10% (начальное значение)');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

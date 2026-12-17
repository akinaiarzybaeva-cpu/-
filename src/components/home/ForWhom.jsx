import { ArrowRight, Check, ClipboardList, HardHat, UserCog } from 'lucide-react';
import Container from '../ui/Container.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';
import Reveal from '../ui/Reveal.jsx';
import Button from '../ui/Button.jsx';
import { images } from '../../utils/images.js';

const roles = [
  {
    icon: ClipboardList,
    title: 'Заказчик',
    image: images.roleCustomer,
    alt: 'Модель дома и ключи',
    text: 'Для тех, кто строит дом или делает ремонт и хочет получить результат без лишних хлопот.',
    features: [
      'Создание заявок с фотографиями объекта',
      'Личный менеджер на каждом заказе',
      'Прозрачный статус и история работ',
      'Переписка с менеджером на платформе',
      'Отзывы о выполненных работах',
    ],
    action: { to: '/register?role=customer', label: 'Стать заказчиком' },
  },
  {
    icon: UserCog,
    title: 'Менеджер',
    image: images.roleManager,
    alt: 'Инженеры обсуждают работы на строительной площадке',
    text: 'Центральное звено платформы: организует работу между заказчиком и мастером.',
    features: [
      'CRM-панель со всеми заявками',
      'Подбор мастеров по специализации и рейтингу',
      'Согласование стоимости и сроков',
      'Контроль статусов и хода работ',
      'Учёт финансов и комиссий',
    ],
    action: { to: '/login', label: 'Вход для менеджеров' },
    note: 'Аккаунты менеджеров создаёт администратор',
  },
  {
    icon: HardHat,
    title: 'Мастер',
    image: images.roleMaster,
    alt: 'Мастер работает с деревянными заготовками',
    text: 'Для специалистов и бригад, которые хотят получать заказы без поиска клиентов.',
    features: [
      'Предложения заказов от менеджеров',
      'Профиль с портфолио и отзывами',
      'Принятие или отклонение заказов',
      'Статистика заказов и заработка',
      'Рейтинг на основе реальных работ',
    ],
    action: { to: '/register?role=master', label: 'Стать мастером' },
  },
];

export default function ForWhom() {
  return (
    <section id="roles" className="bg-navy py-20 lg:py-28">
      <Container>
        <SectionHeading
          light
          eyebrow="Для кого BuildPro?"
          title="Удобно каждому участнику проекта"
          subtitle="Три роли и один общий процесс: у каждого свой личный кабинет и свои инструменты."
        />

        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {roles.map((role, i) => {
            const Icon = role.icon;
            return (
              <Reveal key={role.title} delay={i * 120} className="h-full">
                <article className="group flex h-full flex-col overflow-hidden rounded-3xl bg-navy-2 ring-1 ring-white/10 transition-all duration-300 hover:-translate-y-1.5 hover:ring-accent/50">
                  <div className="relative h-52 overflow-hidden">
                    <img
                      src={role.image}
                      alt={role.alt}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-2 via-navy-2/30 to-transparent" />
                    <span className="absolute bottom-4 left-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-navy shadow-xl">
                      <Icon size={28} />
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-6 pt-4">
                    <h3 className="text-2xl font-extrabold text-white">{role.title}</h3>
                    <p className="mt-2 text-white/65">{role.text}</p>
                    <ul className="mt-5 flex-1 space-y-2.5">
                      {role.features.map((f) => (
                        <li key={f} className="flex items-start gap-2.5 text-[15px] text-white/85">
                          <Check size={18} className="mt-0.5 shrink-0 text-accent" />
                          {f}
                        </li>
                      ))}
                    </ul>
                    <Button to={role.action.to} className="mt-7 w-full" size="lg">
                      {role.action.label} <ArrowRight size={18} />
                    </Button>
                    {role.note && <p className="mt-3 text-center text-sm text-white/50">{role.note}</p>}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

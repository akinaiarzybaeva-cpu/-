import {
  BadgeCheck,
  ClipboardList,
  FolderKanban,
  Globe,
  Heart,
  Images,
  Inbox,
  PackageSearch,
  LayoutDashboard,
  Percent,
  ScrollText,
  Settings,
  ShieldCheck,
  UserRoundCog,
  Users,
} from 'lucide-react';

/**
 * Меню кабинетов. Только реально работающие разделы:
 * чаты, уведомления, отзывы и финансы добавляются на этапе 6.
 */
export const cabinetNav = {
  CUSTOMER: [
    { to: '/customer', label: 'Обзор', icon: LayoutDashboard, end: true },
    { to: '/customer/orders', label: 'Мои заказы', icon: PackageSearch },
    { to: '/customer/favorites', label: 'Избранные мастера', icon: Heart },
    { to: '/customer/settings', label: 'Настройки', icon: Settings },
  ],
  MASTER: [
    { to: '/master', label: 'Обзор', icon: LayoutDashboard, end: true },
    { to: '/master/offers', label: 'Предложения', icon: Inbox },
    { to: '/master/orders', label: 'Мои заказы', icon: PackageSearch },
    { to: '/master/profile', label: 'Анкета мастера', icon: UserRoundCog },
    { to: '/master/portfolio', label: 'Портфолио', icon: Images },
    { to: '/master/settings', label: 'Настройки', icon: Settings },
  ],
  MANAGER: [
    { to: '/manager', label: 'Обзор', icon: LayoutDashboard, end: true },
    { to: '/manager/orders', label: 'Заказы', icon: PackageSearch },
    { to: '/manager/requests', label: 'Обращения', icon: ClipboardList },
    { to: '/manager/masters', label: 'Мастера', icon: BadgeCheck },
    { to: '/manager/settings', label: 'Настройки', icon: Settings },
  ],
  ADMIN: [
    { to: '/admin', label: 'Обзор', icon: LayoutDashboard, end: true },
    { to: '/admin/orders', label: 'Заказы', icon: PackageSearch },
    { to: '/admin/users', label: 'Пользователи', icon: Users },
    { to: '/admin/masters', label: 'Проверка мастеров', icon: ShieldCheck },
    { to: '/admin/managers', label: 'Менеджеры', icon: BadgeCheck },
    { to: '/admin/catalog', label: 'Услуги', icon: FolderKanban },
    { to: '/admin/commission', label: 'Комиссия', icon: Percent },
    { to: '/admin/requests', label: 'Обращения', icon: ClipboardList },
    { to: '/admin/site', label: 'Сайт: контакты', icon: Globe },
    { to: '/admin/logs', label: 'Журнал действий', icon: ScrollText },
    { to: '/admin/settings', label: 'Мой профиль', icon: Settings },
  ],
};

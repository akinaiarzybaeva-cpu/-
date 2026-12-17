import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, UserCheck, Wallet } from 'lucide-react';
import Logo from '../components/ui/Logo.jsx';
import ScrollManager from '../components/layout/ScrollManager.jsx';
import teamSite from '../assets/images/team-site.webp';

const points = [
  { icon: UserCheck, text: 'Мастеров подбирает менеджер — только проверенных специалистов' },
  { icon: ShieldCheck, text: 'Статус заказа и вся переписка — в личном кабинете' },
  { icon: Wallet, text: 'Стоимость и оплата фиксируются менеджером, без скрытых платежей' },
];

/** Экран входа/регистрации: фото с преимуществами слева, форма справа. */
export default function AuthLayout() {
  return (
    <div className="flex min-h-screen bg-surface">
      <ScrollManager />
      <aside className="relative isolate hidden w-[44%] max-w-2xl flex-col justify-between overflow-hidden bg-navy p-12 lg:flex">
        <img src={teamSite} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy via-navy/85 to-navy/55" />
        <Logo />
        <div>
          <h2 className="text-4xl leading-tight font-extrabold text-white">
            Строим вместе — <span className="text-accent">под контролем</span> менеджера
          </h2>
          <ul className="mt-8 space-y-4">
            {points.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-white/80">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
                  <Icon size={18} />
                </span>
                <span className="pt-1.5">{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <main className="flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-4 px-5 py-5 sm:px-10">
          <Logo light={false} className="lg:invisible" />
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink/60 hover:text-navy">
            <ArrowLeft size={16} /> На главную
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 pb-12 sm:px-10">
          <div className="w-full max-w-lg">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}

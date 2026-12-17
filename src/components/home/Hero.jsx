import { ArrowRight, BadgeCheck, Headset, Search, ShieldCheck, UserRoundCheck } from 'lucide-react';
import Container from '../ui/Container.jsx';
import Button from '../ui/Button.jsx';
import { images } from '../../utils/images.js';
import OrderButton from '../orders/OrderButton.jsx';

const perks = [
  { icon: ShieldCheck, title: 'Гарантия качества', text: 'Приёмка работ и контроль на каждом этапе' },
  { icon: BadgeCheck, title: 'Проверенные мастера', text: 'Профили подтверждает администратор' },
  { icon: UserRoundCheck, title: 'Личный менеджер', text: 'Подбор мастера и согласование условий' },
  { icon: Headset, title: 'Поддержка клиентов', text: 'Все вопросы решаются через платформу' },
];

export default function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-navy pt-18">
      <img
        src={images.hero}
        alt="Каркас строящегося современного здания"
        fetchPriority="high"
        className="absolute inset-0 -z-20 h-full w-full object-cover motion-safe:animate-[heroZoom_18s_ease-out_both]"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy via-navy/90 to-navy/40" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-navy to-transparent" />

      <Container className="flex min-h-[calc(100svh-4.5rem)] flex-col justify-center py-16 lg:py-24">
        <div className="max-w-3xl motion-safe:animate-[fadeUp_0.8s_ease-out_both]">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-4 py-1.5 text-sm font-bold text-accent">
            <span className="h-2 w-2 rounded-full bg-accent motion-safe:animate-pulse" />
            Строим вместе!
          </p>
          <h1 className="text-4xl leading-[1.1] font-extrabold text-white sm:text-5xl lg:text-6xl">
            Строительство и ремонт&nbsp;—{' '}
            <span className="text-accent">профессионально, надёжно, под контролем</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/75 sm:text-xl">
            Платформа, которая соединяет заказчиков и мастеров через профессионального менеджера.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button to="/masters" size="lg">
              <Search size={20} /> Найти мастера
            </Button>
            <OrderButton variant="outline" size="lg">
              Оставить заявку <ArrowRight size={20} />
            </OrderButton>
          </div>
        </div>

        <ul className="mt-14 grid gap-3 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4">
          {perks.map(({ icon: Icon, title, text }, i) => (
            <li
              key={title}
              style={{ animationDelay: `${300 + i * 120}ms` }}
              className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md transition hover:border-accent/40 hover:bg-white/10 motion-safe:animate-[fadeUp_0.7s_ease-out_both]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-navy">
                <Icon size={22} />
              </span>
              <span>
                <span className="block font-bold text-white">{title}</span>
                <span className="mt-0.5 block text-sm text-white/60">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

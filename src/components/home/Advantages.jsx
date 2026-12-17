import { BadgeCheck, CalendarClock, FileCheck2, History, MessagesSquare, Wallet } from 'lucide-react';
import Container from '../ui/Container.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';
import Reveal from '../ui/Reveal.jsx';

const items = [
  { icon: BadgeCheck, title: 'Проверка мастеров', text: 'Профиль мастера получает отметку о проверке только после подтверждения администратором.' },
  { icon: Wallet, title: 'Прозрачная стоимость', text: 'Цена работ и комиссия платформы фиксируются в заказе до начала работ.' },
  { icon: CalendarClock, title: 'Контроль сроков', text: 'Менеджер отслеживает этапы и вовремя реагирует, если что-то идёт не по плану.' },
  { icon: MessagesSquare, title: 'Общение на платформе', text: 'Переписка с менеджером хранится в личном кабинете — ничего не потеряется.' },
  { icon: History, title: 'История заказа', text: 'Каждое изменение статуса сохраняется: видно, кто и когда его изменил.' },
  { icon: FileCheck2, title: 'Приёмка работ', text: 'Заказ закрывается только после того, как вы подтвердите выполнение.' },
];

export default function Advantages() {
  return (
    <section id="advantages" className="py-20 lg:py-28">
      <Container>
        <SectionHeading
          eyebrow="Наши преимущества"
          title="Всё, чтобы стройка шла по плану"
          subtitle="Инструменты платформы защищают интересы заказчика и мастера на каждом этапе."
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ icon: Icon, title, text }, i) => (
            <Reveal key={title} delay={(i % 3) * 90} className="h-full">
              <div className="group h-full rounded-2xl bg-white p-6 ring-1 ring-navy/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-navy/10 hover:ring-accent/30">
                <span className="flex h-13 w-13 items-center justify-center rounded-2xl bg-navy text-accent transition-colors duration-300 group-hover:bg-accent group-hover:text-navy">
                  <Icon size={26} />
                </span>
                <h3 className="mt-5 text-lg font-bold text-navy">{title}</h3>
                <p className="mt-2 leading-relaxed text-ink/65">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

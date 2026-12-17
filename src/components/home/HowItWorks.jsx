import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardList, HardHat, Info, UserCog } from 'lucide-react';
import Container from '../ui/Container.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';
import Reveal from '../ui/Reveal.jsx';

const steps = [
  {
    icon: ClipboardList,
    role: 'Заказчик',
    title: 'Заказчик оставляет заявку',
    text: 'Опишите задачу, укажите адрес, бюджет и желаемые сроки, приложите фотографии объекта.',
    details: [
      'Регистрация занимает пару минут',
      'Заявка сразу попадает к менеджеру',
      'Статус заявки виден в личном кабинете',
    ],
  },
  {
    icon: UserCog,
    role: 'Менеджер',
    title: 'Менеджер подбирает мастера и согласует условия',
    text: 'Менеджер изучает заявку, подбирает мастера нужной специализации и согласовывает с вами стоимость и сроки.',
    details: [
      'Учитывает специализацию, опыт, рейтинг и загрузку мастера',
      'Отправляет предложение мастеру и получает его ответ',
      'Фиксирует согласованные условия в заказе',
    ],
  },
  {
    icon: HardHat,
    role: 'Мастер',
    title: 'Мастер выполняет работу',
    text: 'После вашего подтверждения мастер приступает к работе, а менеджер контролирует ход и сроки.',
    details: [
      'Каждое изменение статуса сохраняется в истории заказа',
      'Вы подтверждаете выполнение работы',
      'После завершения можно оставить отзыв',
    ],
  },
];

export default function HowItWorks() {
  const [active, setActive] = useState(0);
  const [autoplay, setAutoplay] = useState(true);

  // Автоматически переключаем этапы, пока пользователь сам не выбрал этап
  useEffect(() => {
    if (!autoplay) return;
    const timer = setInterval(() => setActive((i) => (i + 1) % steps.length), 6000);
    return () => clearInterval(timer);
  }, [autoplay]);

  const select = (index) => {
    setAutoplay(false);
    setActive(index);
  };

  const current = steps[active];

  return (
    <section id="how" className="bg-white py-20 lg:py-28">
      <Container>
        <SectionHeading
          eyebrow="Как это работает?"
          title="Три шага от заявки до готового результата"
          subtitle="Между заказчиком и мастером всегда есть менеджер: он отвечает за подбор исполнителя, условия и контроль."
        />

        <Reveal className="relative mt-14">
          {/* Соединительная линия схемы */}
          <div className="absolute top-10 right-[16.6%] left-[16.6%] hidden h-1 rounded-full bg-surface md:block" aria-hidden="true">
            <div
              className="h-full rounded-full bg-accent transition-all duration-700"
              style={{ width: `${(active / (steps.length - 1)) * 100}%` }}
            />
          </div>

          <ol className="relative grid gap-4 md:grid-cols-3 md:gap-6" role="tablist" aria-label="Этапы работы">
            {steps.map((step, index) => {
              const Icon = step.icon;
              const isActive = index === active;
              const isDone = index < active;
              return (
                <li key={step.title}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls="how-details"
                    onClick={() => select(index)}
                    className={`group flex h-full w-full flex-row items-center gap-4 rounded-2xl p-4 text-left transition-all md:flex-col md:p-6 md:text-center ${
                      isActive ? 'bg-navy text-white shadow-xl shadow-navy/20 md:-translate-y-1' : 'bg-surface hover:bg-surface/60'
                    }`}
                  >
                    <span
                      className={`relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl transition-all md:h-20 md:w-20 ${
                        isActive || isDone ? 'bg-accent text-navy' : 'bg-white text-navy shadow-sm group-hover:text-accent'
                      }`}
                    >
                      <Icon size={30} />
                      <span className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-navy text-sm font-extrabold text-white ring-4 ring-white">
                        {index + 1}
                      </span>
                    </span>
                    <span>
                      <span className={`block text-xs font-bold tracking-wider uppercase ${isActive ? 'text-accent' : 'text-ink/45'}`}>
                        {step.role}
                      </span>
                      <span className={`mt-1 block text-lg leading-snug font-bold ${isActive ? 'text-white' : 'text-navy'}`}>
                        {step.title}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div
            id="how-details"
            role="tabpanel"
            key={active}
            className="mt-6 grid gap-6 rounded-2xl border border-navy/5 bg-surface p-6 motion-safe:animate-[fadeUp_0.45s_ease-out_both] md:grid-cols-2 md:p-8"
          >
            <p className="text-lg leading-relaxed text-ink/80">{current.text}</p>
            <ul className="space-y-3">
              {current.details.map((d) => (
                <li key={d} className="flex items-start gap-3">
                  <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-success" />
                  <span className="text-ink/80">{d}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="mt-6 flex items-start gap-3 rounded-2xl bg-accent/10 p-4 text-[15px] text-ink/80">
            <Info size={20} className="mt-0.5 shrink-0 text-accent-dark" />
            Мастера на заказ назначает только менеджер. Так мы гарантируем, что за работу возьмётся специалист нужного профиля, а все условия зафиксированы на платформе.
          </p>
        </Reveal>
      </Container>
    </section>
  );
}

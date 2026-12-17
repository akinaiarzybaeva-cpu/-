import { CheckCircle2, ShieldCheck } from 'lucide-react';
import Container from '../ui/Container.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';
import Reveal from '../ui/Reveal.jsx';
import { images } from '../../utils/images.js';

const reasons = [
  'Менеджер отвечает за заказ от заявки до приёмки работ',
  'Мастер назначается по специализации, а не случайно',
  'Стоимость и сроки согласуются до начала работ',
  'Все договорённости и переписка хранятся на платформе',
  'Отзывы оставляют только заказчики реальных заказов',
];

/** «О нас» и «Почему выбирают BuildPro?» */
export default function AboutWhy() {
  return (
    <section id="about" className="bg-white py-20 lg:py-28">
      <Container className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <Reveal className="relative">
          <div className="overflow-hidden rounded-3xl shadow-2xl shadow-navy/15">
            <img
              src={images.whyBlueprint}
              alt="Специалист работает с чертежами проекта"
              loading="lazy"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <div className="absolute -right-3 -bottom-6 max-w-64 rounded-2xl bg-navy p-5 text-white shadow-xl sm:-right-6">
            <ShieldCheck className="text-accent" size={30} />
            <p className="mt-2 font-bold">Работаем по правилам</p>
            <p className="mt-1 text-sm text-white/65">Каждый шаг заказа фиксируется в истории</p>
          </div>
        </Reveal>

        <div>
          <SectionHeading
            align="left"
            eyebrow="О нас"
            title="Почему выбирают BuildPro?"
            subtitle="BuildPro создан, чтобы строительство и ремонт перестали быть лотереей. Мы не просто сводим заказчика с мастером: за каждым заказом закреплён менеджер, который подбирает исполнителя, согласует условия и следит за результатом."
          />
          <ul className="mt-8 space-y-4">
            {reasons.map((r, i) => (
              <Reveal as="li" key={r} delay={i * 80} className="flex items-start gap-3">
                <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-success" />
                <span className="text-[17px] text-ink/85">{r}</span>
              </Reveal>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}

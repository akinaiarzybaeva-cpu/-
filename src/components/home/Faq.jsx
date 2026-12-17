import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import Container from '../ui/Container.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';

const faq = [
  {
    q: 'Как оставить заявку?',
    a: 'Зарегистрируйтесь как заказчик и заполните форму заявки в личном кабинете: опишите работы, укажите адрес, бюджет и желаемую дату начала, приложите фотографии объекта. Заявка сразу поступит менеджеру.',
  },
  {
    q: 'Могу ли я сам выбрать мастера?',
    a: 'Нет, мастера на заказ назначает менеджер. Он подбирает специалиста по специализации, опыту, рейтингу и загрузке. Если у вас есть пожелания к исполнителю, укажите их в комментарии к заявке — менеджер их учтёт.',
  },
  {
    q: 'Как проверяются мастера?',
    a: 'Мастер заполняет профиль: специализацию, опыт, описание навыков и портфолио. Администратор проверяет профиль и подтверждает его. Мастер может получать заказы только после проверки.',
  },
  {
    q: 'Как определяется стоимость работ?',
    a: 'Вы указываете предполагаемый бюджет в заявке. Менеджер согласует с мастером и с вами окончательную стоимость и сроки. Работы начинаются только после того, как вы подтвердите условия.',
  },
  {
    q: 'Как происходит оплата?',
    a: 'Порядок оплаты согласует менеджер. Все финансовые операции по заказу фиксируются в его истории, а подтверждённые оплаты отмечаются менеджером — вы всегда видите актуальный статус.',
  },
  {
    q: 'Что делать, если результат меня не устроил?',
    a: 'Заказ закрывается только после вашего подтверждения. Если есть замечания, сообщите менеджеру через платформу — он организует их устранение. При необходимости можно подать жалобу, её рассмотрит администратор.',
  },
  {
    q: 'Как стать мастером BuildPro?',
    a: 'Зарегистрируйтесь с ролью «Мастер», заполните профиль и добавьте фотографии выполненных работ. После проверки администратором вы начнёте получать предложения заказов от менеджеров.',
  },
];

function FaqItem({ item, open, onToggle }) {
  const id = useId();
  return (
    <div className={`rounded-2xl bg-white ring-1 transition ${open ? 'shadow-lg shadow-navy/5 ring-accent/40' : 'ring-navy/5'}`}>
      <h3>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={id}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[17px] font-bold text-navy sm:px-6 sm:py-5"
        >
          {item.q}
          <ChevronDown
            size={22}
            className={`shrink-0 transition-transform duration-300 ${open ? 'rotate-180 text-accent' : 'text-navy/40'}`}
          />
        </button>
      </h3>
      <div
        id={id}
        role="region"
        className={`grid transition-[grid-template-rows] duration-300 ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="overflow-hidden">
          <p className="px-5 pb-5 leading-relaxed text-ink/70 sm:px-6">{item.a}</p>
        </div>
      </div>
    </div>
  );
}

export default function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="bg-white py-20 lg:py-28">
      <Container className="grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <SectionHeading
          align="left"
          eyebrow="Вопросы и ответы"
          title="Часто задаваемые вопросы"
          subtitle="Не нашли ответ? Напишите нам через форму ниже — менеджер ответит."
        />
        <div className="space-y-3">
          {faq.map((item, i) => (
            <FaqItem key={item.q} item={item} open={open === i} onToggle={() => setOpen(open === i ? -1 : i)} />
          ))}
        </div>
      </Container>
    </section>
  );
}

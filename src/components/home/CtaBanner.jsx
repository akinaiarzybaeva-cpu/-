import { ArrowRight } from 'lucide-react';
import Container from '../ui/Container.jsx';
import Button from '../ui/Button.jsx';
import Reveal from '../ui/Reveal.jsx';
import { images } from '../../utils/images.js';
import OrderButton from '../orders/OrderButton.jsx';

export default function CtaBanner() {
  return (
    <section className="py-6">
      <Container>
        <Reveal className="relative isolate overflow-hidden rounded-3xl bg-navy px-6 py-14 sm:px-12 lg:py-20">
          <img src={images.ctaHouse} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy via-navy/90 to-navy/50" />
          <div className="max-w-2xl">
            <h2 className="text-3xl leading-tight font-extrabold text-white sm:text-4xl">
              Готовы начать строительство или ремонт?
            </h2>
            <p className="mt-4 text-lg text-white/75">
              Оставьте заявку — менеджер изучит задачу, подберёт мастера и согласует с вами условия.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <OrderButton size="lg">
                Оставить заявку <ArrowRight size={20} />
              </OrderButton>
              <Button to="/register?role=master" variant="outline" size="lg">
                Я мастер
              </Button>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import Container from '../ui/Container.jsx';
import Logo from '../ui/Logo.jsx';
import SocialIcons from '../ui/SocialIcons.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { publicService } from '../../services/public.service.js';
import { mainNav } from './navigation.js';
import { useOrderLink } from '../../hooks/useOrderLink.js';

function FooterColumn({ title, children }) {
  return (
    <div>
      <h3 className="mb-4 text-sm font-bold tracking-wider text-white uppercase">{title}</h3>
      <ul className="space-y-2.5 text-[15px]">{children}</ul>
    </div>
  );
}

const currentYear = new Date().getFullYear();
const linkClass ='text-white/60 transition hover:text-accent';

export default function Footer() {
  const { data: categories } = useAsync(() => publicService.categories());
  const { data: settings } = useAsync(() => publicService.settings());
  const orderLink = useOrderLink();
  const contacts = settings?.contacts;

  return (
    <footer className="bg-navy text-white">
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs leading-relaxed text-white/60">
            Платформа для строительства и ремонта: проверенные мастера и личный менеджер на каждом заказе.
          </p>
          <p className="mt-3 font-bold text-accent">Строим вместе!</p>
          <SocialIcons socials={settings?.socials} className="mt-5" />
        </div>

        <FooterColumn title="Навигация">
          {mainNav.map((item) => (
            <li key={item.to}>
              <Link to={item.to} className={linkClass}>
                {item.label}
              </Link>
            </li>
          ))}
        </FooterColumn>

        <FooterColumn title="Услуги">
          {(categories ?? []).slice(0, 6).map((c) => (
            <li key={c.id}>
              <Link to={`/services/${c.slug}`} className={linkClass}>
                {c.name}
              </Link>
            </li>
          ))}
        </FooterColumn>

        <FooterColumn title="Пользователям">
          {orderLink && (
            <li>
              <Link to={orderLink} className={linkClass}>
                Оставить заявку
              </Link>
            </li>
          )}
          <li>
            <Link to="/register?role=master" className={linkClass}>
              Стать мастером
            </Link>
          </li>
          <li>
            <Link to="/login" className={linkClass}>
              Вход в личный кабинет
            </Link>
          </li>
          {contacts?.phone && (
            <li className="flex items-center gap-2 pt-2 text-white/80">
              <Phone size={16} className="text-accent" />
              <a href={`tel:${contacts.phone.replace(/[^\d+]/g, '')}`} className="hover:text-accent">
                {contacts.phone}
              </a>
            </li>
          )}
          {contacts?.email && (
            <li className="flex items-center gap-2 text-white/80">
              <Mail size={16} className="text-accent" />
              <a href={`mailto:${contacts.email}`} className="hover:text-accent">
                {contacts.email}
              </a>
            </li>
          )}
          {contacts?.address && (
            <li className="flex items-start gap-2 text-white/80">
              <MapPin size={16} className="mt-1 shrink-0 text-accent" />
              {contacts.address}
            </li>
          )}
        </FooterColumn>
      </Container>

      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-2 py-6 text-sm text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {currentYear} BuildPro. Все права защищены.</p>
          <p>Фотографии: Unsplash</p>
        </Container>
      </div>
    </footer>
  );
}

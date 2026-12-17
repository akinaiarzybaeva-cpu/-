import Hero from '../components/home/Hero.jsx';
import HowItWorks from '../components/home/HowItWorks.jsx';
import PopularServices from '../components/home/PopularServices.jsx';
import ForWhom from '../components/home/ForWhom.jsx';
import AboutWhy from '../components/home/AboutWhy.jsx';
import Advantages from '../components/home/Advantages.jsx';
import LatestProjects from '../components/home/LatestProjects.jsx';
import Testimonials from '../components/home/Testimonials.jsx';
import Faq from '../components/home/Faq.jsx';
import CtaBanner from '../components/home/CtaBanner.jsx';
import Contacts from '../components/home/Contacts.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function HomePage() {
  useDocumentTitle('Строительство и ремонт под контролем');
  return (
    <>
      <Hero />
      <HowItWorks />
      <PopularServices />
      <ForWhom />
      <AboutWhy />
      <Advantages />
      <LatestProjects />
      <Testimonials />
      <Faq />
      <CtaBanner />
      <Contacts />
    </>
  );
}

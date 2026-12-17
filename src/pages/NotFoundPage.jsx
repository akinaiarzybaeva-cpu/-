import { House, SearchX } from 'lucide-react';
import Container from '../components/ui/Container.jsx';
import Button from '../components/ui/Button.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function NotFoundPage() {
  useDocumentTitle('Страница не найдена');
  return (
    <div className="bg-navy pt-18">
      <Container className="flex min-h-[70vh] flex-col items-center justify-center py-20 text-center">
        <SearchX size={64} className="text-accent" />
        <p className="mt-6 text-7xl font-extrabold text-white">404</p>
        <h1 className="mt-3 text-2xl font-bold text-white">Страница не найдена</h1>
        <p className="mt-3 max-w-md text-white/65">Возможно, ссылка устарела или в адресе есть опечатка.</p>
        <Button to="/" size="lg" className="mt-8">
          <House size={20} /> На главную
        </Button>
      </Container>
    </div>
  );
}

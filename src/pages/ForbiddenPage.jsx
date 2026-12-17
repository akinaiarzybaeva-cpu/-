import { ShieldX } from 'lucide-react';
import Container from '../components/ui/Container.jsx';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { cabinetPath, ROLE_LABELS } from '../utils/roles.js';

export default function ForbiddenPage() {
  useDocumentTitle('Нет доступа');
  const { user } = useAuth();
  return (
    <div className="bg-navy pt-18">
      <Container className="flex min-h-[70vh] flex-col items-center justify-center py-20 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-red-500/15 text-red-400">
          <ShieldX size={40} />
        </span>
        <p className="mt-6 text-sm font-bold tracking-widest text-accent uppercase">Ошибка 403</p>
        <h1 className="mt-2 text-3xl font-extrabold text-white">Нет доступа к этому разделу</h1>
        <p className="mt-3 max-w-md text-white/65">
          Раздел недоступен для роли «{ROLE_LABELS[user?.role] ?? 'гость'}». Если вы считаете, что это ошибка,
          обратитесь к администратору.
        </p>
        <Button to={cabinetPath(user)} size="lg" className="mt-8">
          Перейти в мой кабинет
        </Button>
      </Container>
    </div>
  );
}

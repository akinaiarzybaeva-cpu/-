import { useState } from 'react';
import { BriefcaseBusiness, Eye, Inbox, LoaderCircle, PackageSearch, Send, Star, UserRoundCog } from 'lucide-react';
import { PageHeader, Panel, StatCard } from '../../../components/dashboard/ui.jsx';
import { Checklist, VerificationBanner } from '../../../components/masters/VerificationStatus.jsx';
import Button from '../../../components/ui/Button.jsx';
import Alert from '../../../components/ui/Alert.jsx';
import { ErrorState, Spinner } from '../../../components/ui/States.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle.js';
import { getErrorMessage } from '../../../services/api.js';
import { masterService } from '../../../services/cabinet.service.js';
import { orderService } from '../../../services/order.service.js';

export default function MasterOverview() {
  useDocumentTitle('Кабинет мастера');
  const { user, refreshUser } = useAuth();
  const { data, loading, error, reload } = useAsync(() => masterService.profile());
  const stats = useAsync(() => orderService.stats());
  const [override, setOverride] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const profile = override ?? data;
  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const allDone = profile.checklist.every((c) => c.done);

  async function resubmit() {
    setBusy(true);
    setMessage(null);
    try {
      const updated = await masterService.resubmit();
      setOverride(updated);
      setMessage({ type: 'success', text: updated.message });
      refreshUser().catch(() => {});
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title={`Здравствуйте, ${user.firstName}!`} subtitle="Заполненная анкета и портфолио помогают менеджерам выбрать именно вас." />

      <VerificationBanner status={profile.verificationStatus} note={profile.verificationNote}>
        {profile.verificationStatus === 'REJECTED' && (
          <Button size="sm" variant="dark" className="mt-3" onClick={resubmit} disabled={busy || !allDone}>
            {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />}
            Отправить на повторную проверку
          </Button>
        )}
      </VerificationBanner>
      {message && <Alert type={message.type} className="mt-4">{message.text}</Alert>}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Inbox} label="Новые предложения" value={stats.data?.offers} to="/master/offers" accent={stats.data?.offers > 0} />
        <StatCard icon={PackageSearch} label="Заказы в работе" value={stats.data?.active} to="/master/orders" />
        <StatCard icon={BriefcaseBusiness} label="Выполнено заказов" value={profile.completedCount} to="/master/orders?group=completed" />
        <StatCard icon={Star} label="Рейтинг" value={profile.rating.toFixed(1)} hint={`Отзывов: ${profile.reviewsCount}`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Заполненность анкеты">
          <Checklist items={profile.checklist} />
          <div className="mt-5 flex flex-wrap gap-3">
            <Button to="/master/profile" variant="dark">
              <UserRoundCog size={18} /> Редактировать анкету
            </Button>
            {profile.verificationStatus === 'APPROVED' && (
              <Button to={`/masters/${profile.id}`} variant="outline-dark">
                <Eye size={18} /> Как меня видят заказчики
              </Button>
            )}
          </div>
        </Panel>
        <Panel title="Как устроена работа с заказами">
          <ul className="space-y-2 text-ink/70">
            <li>• Заказы предлагает менеджер — они появляются в разделе «Предложения».</li>
            <li>• Примите предложение или откажитесь с причиной. Адрес объекта откроется после принятия.</li>
            <li>• Стоимость и сроки согласует менеджер, заказчик подтверждает их в кабинете.</li>
            <li>• Контакты заказчиков мастерам не передаются — все договорённости идут через менеджера.</li>
          </ul>
          <p className="mt-3 text-sm text-ink/55">
            Сейчас вы {profile.isAvailable ? 'принимаете' : 'не принимаете'} новые заказы — это меняется в анкете.
          </p>
          <Button to="/master/offers" variant="dark" className="mt-4">
            <Inbox size={18} /> Предложения
          </Button>
        </Panel>
      </div>
    </>
  );
}

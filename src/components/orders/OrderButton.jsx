import Button from '../ui/Button.jsx';
import { useOrderLink } from '../../hooks/useOrderLink.js';

/** Кнопка «Оставить заявку» (скрыта для ролей, которые не оформляют заказы). */
export default function OrderButton({ category, master, children = 'Оставить заявку', ...props }) {
  const to = useOrderLink({ category, master });
  if (!to) return null;
  return (
    <Button to={to} {...props}>
      {children}
    </Button>
  );
}

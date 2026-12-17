import { Check, Circle } from 'lucide-react';
import { passwordRules } from '../../utils/validation.js';

/** Список требований к паролю с отметками выполненных. */
export default function PasswordRules({ value }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {passwordRules.map((rule) => {
        const ok = rule.test(value);
        return (
          <li key={rule.label} className={`flex items-center gap-1 ${ok ? 'text-success' : 'text-ink/50'}`}>
            {ok ? <Check size={14} strokeWidth={3} /> : <Circle size={10} />}
            {rule.label}
          </li>
        );
      })}
    </ul>
  );
}

const money = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });

export const formatMoney = (value) => (value == null ? '' : `${money.format(value)} сом`);

export const formatDate = (value) =>
  new Date(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });

/** Склонение: plural(5, ['год', 'года', 'лет']) → «лет». */
export function plural(n, [one, few, many]) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

/** «Иван Петров» → «Иван П.» — для публичных отзывов не раскрываем полную фамилию заказчика. */
export const shortName = (firstName, lastName) =>
  [firstName, lastName ? `${lastName[0]}.` : ''].filter(Boolean).join(' ');

/** Decimal из Prisma → number (или null) для JSON-ответа. */
export const toNumber = (value) => (value == null ? null : Number(value));

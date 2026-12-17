/**
 * Проверка входных данных через Zod.
 * Результат кладётся в req.valid.{body,query,params} (в Express 5 req.query только для чтения).
 * Ошибка ZodError обрабатывается errorHandler → 400 с перечнем полей.
 */
export const validate = (schemas) => (req, res, next) => {
  req.valid = {};
  for (const key of ['params', 'query', 'body']) {
    if (schemas[key]) req.valid[key] = schemas[key].parse(req[key] ?? {});
  }
  next();
};

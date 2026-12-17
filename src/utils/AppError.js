/** Ошибка с HTTP-статусом и сообщением для пользователя (на русском). */
export class AppError extends Error {
  constructor(statusCode, message, details, code) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.code = code; // машиночитаемый код для клиента, например ACCOUNT_DISABLED
  }

  static badRequest(message = 'Некорректный запрос', details) {
    return new AppError(400, message, details);
  }
  static unauthorized(message = 'Требуется авторизация') {
    return new AppError(401, message);
  }
  static forbidden(message = 'Недостаточно прав для выполнения действия', code) {
    return new AppError(403, message, undefined, code);
  }
  static notFound(message = 'Ресурс не найден') {
    return new AppError(404, message);
  }
  static conflict(message = 'Конфликт данных') {
    return new AppError(409, message);
  }
}

import { HttpStatus, type HttpStatusCode } from '../http/http-status.js';

// Erro de domínio que o middleware de erro traduz em resposta HTTP.
// `code` é estável e é o que o front usa para decidir a mensagem.
export class AppError extends Error {
  constructor(
    readonly statusCode: HttpStatusCode,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }

  static notFound(code: string, message: string) {
    return new AppError(HttpStatus.NOT_FOUND, code, message);
  }

  static conflict(code: string, message: string, details?: unknown) {
    return new AppError(HttpStatus.CONFLICT, code, message, details);
  }

  static unprocessable(code: string, message: string, details?: unknown) {
    return new AppError(HttpStatus.UNPROCESSABLE_ENTITY, code, message, details);
  }

  static badGateway(code: string, message: string, details?: unknown) {
    return new AppError(HttpStatus.BAD_GATEWAY, code, message, details);
  }
}

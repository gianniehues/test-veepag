import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../errors/app-error.js';
import { HttpStatus } from '../http/http-status.js';

// Formato único de erro da API: { error: { code, message, details? } }.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
    return;
  }

  // JSON malformado no body (lançado pelo express.json()).
  if (err?.type === 'entity.parse.failed') {
    res.status(HttpStatus.BAD_REQUEST).json({
      error: { code: 'INVALID_JSON', message: 'O corpo da requisição não é um JSON válido.' },
    });
    return;
  }

  console.error(err);
  res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
    error: { code: 'INTERNAL_ERROR', message: 'Erro interno inesperado.' },
  });
};

export const notFoundHandler: RequestHandler = (req) => {
  throw AppError.notFound('ROUTE_NOT_FOUND', `Rota ${req.method} ${req.path} não encontrada.`);
};

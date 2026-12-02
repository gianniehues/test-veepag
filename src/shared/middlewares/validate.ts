import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../errors/app-error.js';
import { HttpStatus } from '../http/http-status.js';

type Location = 'params' | 'query' | 'body' | 'headers';
type RequestSchemas = Partial<Record<Location, ZodType>>;

export type ValidationIssue = { location: Location; path: string; message: string };

// Valida params, query, body e headers com zod e substitui os valores da request
// pelos já convertidos (ex.: `page` chega como string e sai como number).
// Junta os erros de todas as partes numa única resposta 400.
export function validate(schemas: RequestSchemas): RequestHandler {
  return (req, _res, next) => {
    const issues: ValidationIssue[] = [];
    const parsed: Partial<Record<Location, unknown>> = {};

    for (const location of Object.keys(schemas) as Location[]) {
      const result = schemas[location]!.safeParse(req[location] ?? {});
      if (result.success) {
        parsed[location] = result.data;
        continue;
      }
      for (const issue of result.error.issues) {
        issues.push({ location, path: issue.path.join('.'), message: issue.message });
      }
    }

    if (issues.length > 0) {
      throw new AppError(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR', 'Requisição inválida.', issues);
    }

    if ('params' in parsed) req.params = parsed.params as typeof req.params;
    if ('body' in parsed) req.body = parsed.body;
    if ('query' in parsed) {
      // No Express 5 `req.query` é um getter; redefinimos a propriedade com o valor validado.
      Object.defineProperty(req, 'query', { value: parsed.query, writable: true, configurable: true });
    }
    // Headers só são validados, nunca substituídos.

    next();
  };
}

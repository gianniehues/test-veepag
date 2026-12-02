import { z } from 'zod';
import { CYCLE_PATTERN } from '../../shared/billing-cycle.js';
import { MOCK_SCENARIOS } from '../payments/index.js';

export const requestChargeHeadersSchema = z.object({
  'idempotency-key': z
    .string({ error: 'O header Idempotency-Key é obrigatório.' })
    .trim()
    .min(1, 'O header Idempotency-Key é obrigatório.')
    .max(255),
});

export const requestChargeBodySchema = z.object({
  // Sem ciclo, a cobrança vale para o mês corrente.
  cycle: z.string().regex(CYCLE_PATTERN, 'O ciclo deve estar no formato YYYY-MM.').optional(),
  simulate: z.enum(MOCK_SCENARIOS).optional(),
});

export type RequestChargeBody = z.infer<typeof requestChargeBodySchema>;

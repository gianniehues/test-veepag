import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1),
  // Latência artificial do provider mock, para o loading aparecer na interface.
  PAYMENT_MOCK_LATENCY_MS: z.coerce.number().int().min(0).default(500),
});

export const env = envSchema.parse(process.env);

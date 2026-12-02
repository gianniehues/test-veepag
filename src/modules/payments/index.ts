import { env } from '../../config/env.js';
import { MockPaymentProvider } from './mock-payment-provider.js';
import type { PaymentProvider } from './payment-provider.js';

export * from './payment-provider.js';

// Ponto único de troca: um provedor real entraria aqui, sem mexer no módulo de cobranças.
export const paymentProvider: PaymentProvider = new MockPaymentProvider(env.PAYMENT_MOCK_LATENCY_MS);

import { setTimeout as sleep } from 'node:timers/promises';
import {
  PaymentProviderError,
  type MockScenario,
  type PaymentProvider,
  type PaymentRequest,
  type PaymentResult,
} from './payment-provider.js';

// Um handler por cenário: adicionar um cenário novo é adicionar uma linha aqui.
const scenarios: Record<MockScenario, (providerReference: string) => PaymentResult> = {
  approved: (providerReference) => ({ status: 'APPROVED', providerReference }),
  pending: (providerReference) => ({ status: 'PENDING', providerReference }),
  declined: (providerReference) => ({
    status: 'DECLINED',
    providerReference,
    failureReason: 'Cartão recusado pelo emissor: saldo insuficiente.',
  }),
  error: () => {
    throw new PaymentProviderError('Timeout ao comunicar com o provedor de pagamento.');
  },
};

export class MockPaymentProvider implements PaymentProvider {
  constructor(private readonly latencyMs: number) {}

  async charge({ chargeId, simulate = 'approved' }: PaymentRequest): Promise<PaymentResult> {
    await sleep(this.latencyMs);
    return scenarios[simulate](`mock_${chargeId}`);
  }
}

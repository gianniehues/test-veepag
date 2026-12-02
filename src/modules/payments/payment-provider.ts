// Contrato que qualquer provedor de pagamento (mock ou real) precisa cumprir.

export const MOCK_SCENARIOS = ['approved', 'declined', 'pending', 'error'] as const;
export type MockScenario = (typeof MOCK_SCENARIOS)[number];

export type PaymentRequest = {
  // Id da nossa cobrança; um provedor real o usaria como chave de idempotência do lado dele.
  chargeId: string;
  amountCents: number;
  // Só o provider mock considera este campo; um provedor real o ignoraria.
  simulate?: MockScenario;
};

export type PaymentResult =
  | { status: 'APPROVED'; providerReference: string }
  | { status: 'PENDING'; providerReference: string }
  | { status: 'DECLINED'; providerReference: string; failureReason: string };

export interface PaymentProvider {
  // Resolve com o resultado de negócio (aprovada, pendente ou recusada).
  // Rejeita com PaymentProviderError quando o provedor falha ao processar.
  charge(request: PaymentRequest): Promise<PaymentResult>;
}

export class PaymentProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PaymentProviderError';
  }
}

import { isUniqueViolation } from '../../db/errors.js';
import { prisma } from '../../db/prisma.js';
import type { Charge } from '../../generated/prisma/client.js';
import { currentCycle } from '../../shared/billing-cycle.js';
import { AppError } from '../../shared/errors/app-error.js';
import { PaymentProviderError, paymentProvider, type MockScenario } from '../payments/index.js';

type RequestChargeInput = {
  subscriptionId: string;
  idempotencyKey: string;
  cycle?: string;
  simulate?: MockScenario;
};

type RequestChargeResult = {
  charge: Charge;
  // true quando a mesma Idempotency-Key já tinha sido processada: devolvemos a cobrança existente.
  replayed: boolean;
};

export async function requestCharge(input: RequestChargeInput): Promise<RequestChargeResult> {
  const subscription = await prisma.subscription.findUnique({ where: { id: input.subscriptionId } });
  if (!subscription) {
    throw AppError.notFound('SUBSCRIPTION_NOT_FOUND', 'Assinatura não encontrada.');
  }
  if (subscription.status === 'CANCELED') {
    throw AppError.unprocessable('SUBSCRIPTION_NOT_CHARGEABLE', 'Assinaturas canceladas não podem ser cobradas.');
  }

  const cycle = input.cycle ?? currentCycle();

  // 1. Reserva o ciclo gravando a cobrança como PENDING *antes* de falar com o provedor.
  //    Se duas requisições chegarem juntas, a constraint única (subscription_id, cycle)
  //    deixa só uma passar; a outra recebe P2002. Não há "busca antes de inserir".
  let charge: Charge;
  try {
    charge = await prisma.charge.create({
      data: {
        subscriptionId: subscription.id,
        cycle,
        amountCents: subscription.amountCents,
        idempotencyKey: input.idempotencyKey,
        status: 'PENDING',
      },
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      return resolveConflict({ ...input, cycle });
    }
    throw err;
  }

  // 2. Só quem conseguiu a reserva chama o provedor e grava o resultado.
  try {
    const result = await paymentProvider.charge({
      chargeId: charge.id,
      amountCents: charge.amountCents,
      simulate: input.simulate,
    });

    charge = await prisma.charge.update({
      where: { id: charge.id },
      data: {
        status: result.status,
        providerReference: result.providerReference,
        failureReason: result.status === 'DECLINED' ? result.failureReason : null,
      },
    });
    return { charge, replayed: false };
  } catch (err) {
    if (!(err instanceof PaymentProviderError)) throw err;

    await prisma.charge.update({
      where: { id: charge.id },
      data: { status: 'FAILED', failureReason: err.message },
    });
    throw AppError.badGateway('PAYMENT_PROVIDER_ERROR', 'O provedor de pagamento falhou ao processar a cobrança.', {
      chargeId: charge.id,
    });
  }
}

// O insert bateu em uma das duas constraints únicas. Descobre qual e responde de acordo.
async function resolveConflict(input: RequestChargeInput & { cycle: string }): Promise<RequestChargeResult> {
  const sameKey = await prisma.charge.findUnique({ where: { idempotencyKey: input.idempotencyKey } });

  if (sameKey) {
    // Mesma key para outra assinatura ou ciclo: é erro do cliente, não um retry.
    if (sameKey.subscriptionId !== input.subscriptionId || sameKey.cycle !== input.cycle) {
      throw AppError.unprocessable(
        'IDEMPOTENCY_KEY_REUSED',
        'Esta Idempotency-Key já foi usada em outra requisição de cobrança.',
      );
    }
    // Retry legítimo (ex.: o cliente não recebeu a primeira resposta): devolve a mesma cobrança.
    return { charge: sameKey, replayed: true };
  }

  const existing = await prisma.charge.findUnique({
    where: { subscriptionId_cycle: { subscriptionId: input.subscriptionId, cycle: input.cycle } },
  });
  throw AppError.conflict('CHARGE_ALREADY_EXISTS', `Já existe uma cobrança para o ciclo ${input.cycle}.`, {
    chargeId: existing?.id,
    status: existing?.status,
  });
}

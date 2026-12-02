import { prisma } from '../../db/prisma.js';
import { currentCycle } from '../../shared/billing-cycle.js';
import { AppError } from '../../shared/errors/app-error.js';
import { buildPaginationMeta, toSkipTake } from '../../shared/http/pagination.js';
import type { ListSubscriptionsQuery } from './subscription.schemas.js';

const customerSelect = { id: true, name: true, email: true } as const;

export async function listSubscriptions(query: ListSubscriptionsQuery) {
  const where = query.status ? { status: query.status } : {};

  const [subscriptions, total] = await prisma.$transaction([
    prisma.subscription.findMany({
      where,
      include: { customer: { select: customerSelect } },
      // `id` desempata registros com o mesmo createdAt e deixa a paginação estável.
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      ...toSkipTake(query),
    }),
    prisma.subscription.count({ where }),
  ]);

  return { data: subscriptions, meta: buildPaginationMeta(query, total) };
}

export async function getSubscription(id: string) {
  const subscription = await prisma.subscription.findUnique({
    where: { id },
    include: {
      customer: { select: customerSelect },
      charges: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!subscription) {
    throw AppError.notFound('SUBSCRIPTION_NOT_FOUND', 'Assinatura não encontrada.');
  }

  // Ajuda a interface a mostrar o botão de cobrança no estado certo.
  // A garantia de verdade continua sendo a constraint única no banco.
  const cycle = currentCycle();
  const canRequestCharge =
    subscription.status !== 'CANCELED' && !subscription.charges.some((charge) => charge.cycle === cycle);

  return { ...subscription, currentCycle: cycle, canRequestCharge };
}

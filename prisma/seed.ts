import { prisma } from '../src/db/prisma.js';
import type { ChargeStatus, SubscriptionStatus } from '../src/generated/prisma/enums.js';
import { previousCycle } from '../src/shared/billing-cycle.js';

// Dados determinísticos: os testes E2E contam com estes nomes e status.
// Nenhuma cobrança do ciclo corrente é criada; assim toda assinatura ativa pode ser cobrada.
const CUSTOMER_NAMES = [
  'Ana Souza', 'Bruno Lima', 'Carla Mendes', 'Diego Rocha', 'Eduarda Alves', 'Felipe Costa',
  'Gabriela Martins', 'Henrique Silva', 'Isabela Ferreira', 'João Pereira', 'Karina Ribeiro', 'Lucas Almeida',
  'Mariana Gomes', 'Nicolas Carvalho', 'Olívia Araújo', 'Pedro Barbosa', 'Queila Nunes', 'Rafael Teixeira',
  'Sofia Cardoso', 'Thiago Moreira', 'Ursula Pinto', 'Vinícius Duarte', 'Wesley Freitas', 'Ximena Castro',
  'Yasmin Lopes', 'Zeca Monteiro', 'Beatriz Ramos', 'Caio Fernandes', 'Daniela Vieira', 'Elias Correia',
];

const PLANS = [
  { planName: 'Básico', amountCents: 4990 },
  { planName: 'Pro', amountCents: 9990 },
  { planName: 'Enterprise', amountCents: 29990 },
];

const DAY_MS = 24 * 60 * 60 * 1000;

// A cada 6 assinaturas: 4 ativas, 1 inadimplente, 1 cancelada (20 / 5 / 5 no total).
function statusFor(index: number): SubscriptionStatus {
  if (index % 6 === 4) return 'PAST_DUE';
  if (index % 6 === 5) return 'CANCELED';
  return 'ACTIVE';
}

function emailFor(name: string) {
  const slug = name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, '.');
  return `${slug}@exemplo.com`;
}

async function main() {
  await prisma.$transaction([
    prisma.charge.deleteMany(),
    prisma.subscription.deleteMany(),
    prisma.customer.deleteMany(),
  ]);

  const now = Date.now();

  for (const [index, name] of CUSTOMER_NAMES.entries()) {
    const status = statusFor(index);
    const plan = PLANS[index % PLANS.length]!;
    // Índice 0 é a assinatura mais recente: é a primeira da listagem.
    const createdAt = new Date(now - index * 2 * DAY_MS);

    // Histórico de 0 a 3 ciclos anteriores; a inadimplente tem a última cobrança recusada.
    const pastCycles = index % 4 || (status === 'PAST_DUE' ? 1 : 0);
    const charges = Array.from({ length: pastCycles }, (_, i) => {
      const monthsBack = i + 1;
      const declined = status === 'PAST_DUE' && monthsBack === 1;
      const chargeStatus: ChargeStatus = declined ? 'DECLINED' : 'APPROVED';
      const cycle = previousCycle(monthsBack);
      return {
        cycle,
        amountCents: plan.amountCents,
        status: chargeStatus,
        idempotencyKey: `seed-${index}-${cycle}`,
        providerReference: `mock_seed_${index}_${cycle}`,
        failureReason: declined ? 'Cartão recusado pelo emissor: saldo insuficiente.' : null,
        createdAt: new Date(`${cycle}-05T12:00:00Z`),
      };
    });

    await prisma.subscription.create({
      data: {
        ...plan,
        status,
        createdAt,
        customer: { create: { name, email: emailFor(name), createdAt } },
        charges: { create: charges },
      },
    });
  }

  const total = await prisma.subscription.count();
  console.log(`🌱 seed: ${total} assinaturas criadas`);
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}

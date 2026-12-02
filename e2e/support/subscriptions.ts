import { expect, type APIRequestContext } from '@playwright/test';
import { randomUUID } from 'node:crypto';

// Clientes do seed reservados para cada cenário, para que os testes não disputem a mesma assinatura.
export const SEED = {
  total: 30,
  canceledTotal: 5,
  firstOnPage1: 'Ana Souza',
  firstOnPage2: 'Karina Ribeiro',
  canceled: 'Felipe Costa',
} as const;

type SubscriptionSummary = { id: string; status: string; customer: { name: string } };

export async function findSubscriptionId(request: APIRequestContext, customerName: string) {
  const response = await request.get('/api/subscriptions?pageSize=100');
  expect(response.ok()).toBeTruthy();
  const { data } = (await response.json()) as { data: SubscriptionSummary[] };
  const subscription = data.find((item) => item.customer.name === customerName);
  if (!subscription) throw new Error(`Assinatura de ${customerName} não está no seed`);
  return subscription.id;
}

export function postCharge(
  request: APIRequestContext,
  subscriptionId: string,
  body: { cycle?: string; simulate?: string } = {},
  idempotencyKey: string = randomUUID(),
) {
  return request.post(`/api/subscriptions/${subscriptionId}/charges`, {
    headers: { 'Idempotency-Key': idempotencyKey },
    data: body,
  });
}

import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { findSubscriptionId, postCharge } from '../support/subscriptions.js';

// Cada teste usa ciclos futuros próprios (2099-xx) para não colidir com os testes de UI,
// que cobram o ciclo corrente.

test.describe('POST /api/subscriptions/:id/charges · anti-duplicidade', () => {
  let subscriptionId: string;

  test.beforeAll(async ({ request }) => {
    subscriptionId = await findSubscriptionId(request, 'Henrique Silva');
  });

  test('10 requisições concorrentes para o mesmo ciclo geram uma única cobrança', async ({ request }) => {
    const cycle = '2099-01';

    const responses = await Promise.all(
      Array.from({ length: 10 }, () => postCharge(request, subscriptionId, { cycle })),
    );

    const statuses = responses.map((response) => response.status());
    expect(statuses.filter((status) => status === 201)).toHaveLength(1);
    expect(statuses.filter((status) => status === 409)).toHaveLength(9);

    const conflict = await responses.find((response) => response.status() === 409)!.json();
    expect(conflict.error.code).toBe('CHARGE_ALREADY_EXISTS');

    const detail = await (await request.get(`/api/subscriptions/${subscriptionId}`)).json();
    const chargesInCycle = detail.data.charges.filter((charge: { cycle: string }) => charge.cycle === cycle);
    expect(chargesInCycle).toHaveLength(1);
  });

  test('a mesma Idempotency-Key enviada em paralelo devolve sempre a mesma cobrança', async ({ request }) => {
    const key = randomUUID();

    const responses = await Promise.all(
      Array.from({ length: 5 }, () => postCharge(request, subscriptionId, { cycle: '2099-02' }, key)),
    );

    const statuses = responses.map((response) => response.status()).sort();
    expect(statuses).toEqual([200, 200, 200, 200, 201]);

    const ids = await Promise.all(responses.map(async (response) => (await response.json()).data.id));
    expect(new Set(ids).size).toBe(1);

    const replayed = responses.filter((response) => response.status() === 200);
    for (const response of replayed) {
      expect(response.headers()['idempotent-replayed']).toBe('true');
    }
  });

  test('retry com a mesma key após o processamento devolve 200 com o resultado final', async ({ request }) => {
    const key = randomUUID();

    const first = await postCharge(request, subscriptionId, { cycle: '2099-03' }, key);
    expect(first.status()).toBe(201);
    const created = (await first.json()).data;

    const retry = await postCharge(request, subscriptionId, { cycle: '2099-03' }, key);
    expect(retry.status()).toBe(200);
    expect((await retry.json()).data).toMatchObject({ id: created.id, status: 'APPROVED' });
  });

  test('reusar uma key em outra assinatura é rejeitado com 422', async ({ request }) => {
    const key = randomUUID();
    const otherSubscriptionId = await findSubscriptionId(request, 'Isabela Ferreira');

    expect((await postCharge(request, subscriptionId, { cycle: '2099-04' }, key)).status()).toBe(201);

    const reused = await postCharge(request, otherSubscriptionId, { cycle: '2099-04' }, key);
    expect(reused.status()).toBe(422);
    expect((await reused.json()).error.code).toBe('IDEMPOTENCY_KEY_REUSED');
  });

  test('ciclos diferentes da mesma assinatura são cobranças independentes', async ({ request }) => {
    expect((await postCharge(request, subscriptionId, { cycle: '2099-05' })).status()).toBe(201);
    expect((await postCharge(request, subscriptionId, { cycle: '2099-06' })).status()).toBe(201);
  });
});

test.describe('POST /api/subscriptions/:id/charges · cenários do provider mock', () => {
  let subscriptionId: string;

  test.beforeAll(async ({ request }) => {
    subscriptionId = await findSubscriptionId(request, 'João Pereira');
  });

  const outcomes = [
    { simulate: 'approved', cycle: '2099-07', status: 'APPROVED' },
    { simulate: 'declined', cycle: '2099-08', status: 'DECLINED' },
    { simulate: 'pending', cycle: '2099-09', status: 'PENDING' },
  ];

  for (const outcome of outcomes) {
    test(`${outcome.simulate} → 201 com status ${outcome.status}`, async ({ request }) => {
      const response = await postCharge(request, subscriptionId, { cycle: outcome.cycle, simulate: outcome.simulate });
      expect(response.status()).toBe(201);

      const { data } = await response.json();
      expect(data.status).toBe(outcome.status);
      expect(data.providerReference).toMatch(/^mock_/);
      if (outcome.status === 'DECLINED') expect(data.failureReason).toBeTruthy();
    });
  }

  test('error → 502 e a cobrança fica registrada como FAILED', async ({ request }) => {
    const response = await postCharge(request, subscriptionId, { cycle: '2099-10', simulate: 'error' });
    expect(response.status()).toBe(502);

    const { error } = await response.json();
    expect(error.code).toBe('PAYMENT_PROVIDER_ERROR');

    const detail = await (await request.get(`/api/subscriptions/${subscriptionId}`)).json();
    const failed = detail.data.charges.find((charge: { id: string }) => charge.id === error.details.chargeId);
    expect(failed).toMatchObject({ status: 'FAILED', cycle: '2099-10' });
  });
});

test.describe('validação e códigos HTTP', () => {
  test('GET /api/subscriptions pagina e informa o total', async ({ request }) => {
    const response = await request.get('/api/subscriptions?page=2&pageSize=5');
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.data).toHaveLength(5);
    expect(body.meta).toEqual({ page: 2, pageSize: 5, total: 30, totalPages: 6 });
  });

  test('GET /api/subscriptions filtra por status', async ({ request }) => {
    const body = await (await request.get('/api/subscriptions?status=CANCELED')).json();

    expect(body.meta.total).toBe(5);
    expect(body.data.every((subscription: { status: string }) => subscription.status === 'CANCELED')).toBe(true);
  });

  test('GET /api/subscriptions/:id inclui cliente e cobranças', async ({ request }) => {
    const id = await findSubscriptionId(request, 'Diego Rocha');
    const { data } = await (await request.get(`/api/subscriptions/${id}`)).json();

    expect(data.customer.name).toBe('Diego Rocha');
    expect(data.charges).toHaveLength(3);
    expect(data.currentCycle).toMatch(/^\d{4}-\d{2}$/);
  });

  test('query inválida → 400 com os campos que falharam', async ({ request }) => {
    const response = await request.get('/api/subscriptions?page=0&status=FOO');
    expect(response.status()).toBe(400);

    const { error } = await response.json();
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.details.map((issue: { path: string }) => issue.path).sort()).toEqual(['page', 'status']);
  });

  test('id que não é UUID → 400', async ({ request }) => {
    const response = await request.get('/api/subscriptions/abc');
    expect(response.status()).toBe(400);
  });

  test('assinatura inexistente → 404', async ({ request }) => {
    const response = await request.get(`/api/subscriptions/${randomUUID()}`);
    expect(response.status()).toBe(404);
    expect((await response.json()).error.code).toBe('SUBSCRIPTION_NOT_FOUND');
  });

  test('POST sem Idempotency-Key e com ciclo inválido → 400', async ({ request }) => {
    const id = await findSubscriptionId(request, 'Henrique Silva');
    const response = await request.post(`/api/subscriptions/${id}/charges`, { data: { cycle: '2099-13' } });
    expect(response.status()).toBe(400);

    const { error } = await response.json();
    const locations = error.details.map((issue: { location: string }) => issue.location).sort();
    expect(locations).toEqual(['body', 'headers']);
  });

  test('assinatura cancelada não pode ser cobrada → 422', async ({ request }) => {
    const id = await findSubscriptionId(request, 'Felipe Costa');
    const response = await postCharge(request, id, { cycle: '2099-01' });
    expect(response.status()).toBe(422);
    expect((await response.json()).error.code).toBe('SUBSCRIPTION_NOT_CHARGEABLE');
  });
});

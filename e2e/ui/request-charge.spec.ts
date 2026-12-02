import { expect, test, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { SEED, findSubscriptionId } from '../support/subscriptions.js';

async function openDetail(page: Page, customerName: string) {
  const id = await findSubscriptionId(page.request, customerName);
  await page.goto(`/subscriptions/${id}`);
  await expect(page.getByText(customerName)).toBeVisible();
}

async function confirmCharge(page: Page, scenario?: string) {
  await page.getByRole('button', { name: 'Solicitar cobrança' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toBeVisible();

  if (scenario) {
    await dialog.getByRole('combobox').click();
    await page.getByRole('option', { name: scenario }).click();
  }
  await dialog.getByRole('button', { name: 'Confirmar cobrança' }).click();
}

const history = (page: Page) => page.getByRole('table', { name: 'Histórico de cobranças' });
const latestCharge = (page: Page) => history(page).getByRole('row').nth(1);

test.describe('Solicitar cobrança', () => {
  test('pede confirmação, mostra o processamento e registra a cobrança aprovada', async ({ page }) => {
    await openDetail(page, 'Ana Souza');
    await expect(page.getByText('Nenhuma cobrança registrada')).toBeVisible();

    // Cancelar não dispara nada.
    await page.getByRole('button', { name: 'Solicitar cobrança' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancelar' }).click();
    await expect(page.getByRole('alertdialog')).toBeHidden();
    await expect(page.getByText('Nenhuma cobrança registrada')).toBeVisible();

    await confirmCharge(page);
    await expect(page.getByRole('button', { name: 'Processando…' })).toBeVisible();

    await expect(page.getByText('Cobrança aprovada')).toBeVisible();
    await expect(latestCharge(page)).toContainText('Aprovada');
    await expect(page.getByRole('button', { name: 'Solicitar cobrança' })).toBeDisabled();
    await expect(page.getByText(/Ciclo \d{2}\/\d{4} já cobrado\./)).toBeVisible();
  });

  test('cobrança recusada mostra o motivo', async ({ page }) => {
    await openDetail(page, 'Bruno Lima');
    await confirmCharge(page, 'Recusada');

    await expect(page.getByText('Cobrança recusada')).toBeVisible();
    await expect(latestCharge(page)).toContainText('Recusada');
    await expect(latestCharge(page)).toContainText('saldo insuficiente');
  });

  test('cobrança pendente avisa que aguarda o provedor', async ({ page }) => {
    await openDetail(page, 'Gabriela Martins');
    await confirmCharge(page, 'Pendente');

    await expect(page.getByText('Cobrança pendente')).toBeVisible();
    await expect(latestCharge(page)).toContainText('Pendente');
  });

  test('erro de processamento do provedor mostra erro e registra a falha', async ({ page }) => {
    await openDetail(page, 'Carla Mendes');
    await confirmCharge(page, 'Erro de processamento');

    await expect(page.getByText('Erro no provedor de pagamento')).toBeVisible();
    await expect(latestCharge(page)).toContainText('Falhou');
  });

  test('bloqueia a cobrança duplicada feita a partir de outra aba', async ({ page, context }) => {
    const otherTab = await context.newPage();
    await openDetail(page, 'Nicolas Carvalho');
    await openDetail(otherTab, 'Nicolas Carvalho');

    await confirmCharge(page);
    await expect(page.getByText('Cobrança aprovada')).toBeVisible();

    // A outra aba ainda mostra o botão habilitado (dados antigos) e tenta cobrar o mesmo ciclo.
    await confirmCharge(otherTab);
    await expect(otherTab.getByText('Cobrança duplicada bloqueada')).toBeVisible();
    await expect(otherTab.getByText(/Já existe uma cobrança para o ciclo/)).toBeVisible();

    // Depois do erro a tela recarrega o detalhe: uma única cobrança nova e o botão desabilitado.
    await expect(otherTab.getByRole('button', { name: 'Solicitar cobrança' })).toBeDisabled();
    await expect(history(otherTab).getByRole('row').filter({ hasText: 'Aprovada' })).toHaveCount(2);
  });

  test('falha de rede mantém o diálogo aberto e o retry reusa a mesma Idempotency-Key', async ({ page }) => {
    const sentKeys: string[] = [];
    await page.route('**/api/subscriptions/*/charges', async (route) => {
      sentKeys.push(route.request().headers()['idempotency-key']);
      if (sentKeys.length === 1) return route.abort('failed');
      return route.continue();
    });

    await openDetail(page, 'Mariana Gomes');
    await confirmCharge(page);

    await expect(page.getByText('Falha de comunicação')).toBeVisible();
    await expect(page.getByRole('alertdialog')).toBeVisible();

    await page.getByRole('alertdialog').getByRole('button', { name: 'Confirmar cobrança' }).click();
    await expect(page.getByText('Cobrança aprovada')).toBeVisible();

    expect(sentKeys).toHaveLength(2);
    expect(sentKeys[1]).toBe(sentKeys[0]);
  });

  test('assinatura cancelada não pode ser cobrada', async ({ page }) => {
    await openDetail(page, SEED.canceled);

    await expect(page.getByRole('button', { name: 'Solicitar cobrança' })).toBeDisabled();
    await expect(page.getByText('Assinaturas canceladas não podem ser cobradas.')).toBeVisible();
  });

  test('assinatura inexistente mostra "não encontrada"', async ({ page }) => {
    await page.goto(`/subscriptions/${randomUUID()}`);
    await expect(page.getByText('Assinatura não encontrada')).toBeVisible();
  });
});

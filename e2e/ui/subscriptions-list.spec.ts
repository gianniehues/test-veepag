import { expect, test, type Page } from '@playwright/test';
import { SEED } from '../support/subscriptions.js';

const LIST_REQUEST = /\/api\/subscriptions\?/;

const dataRows = (page: Page) => page.getByRole('row').filter({ has: page.getByRole('cell') });

async function filterByStatus(page: Page, label: string) {
  await page.getByRole('combobox', { name: 'Filtrar por status' }).click();
  await page.getByRole('option', { name: label }).click();
}

test.describe('Listagem de assinaturas', () => {
  test('mostra identificador, cliente e status de cada assinatura', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveURL(/\/subscriptions$/);
    await expect(dataRows(page)).toHaveCount(10);

    const firstRow = dataRows(page).first();
    await expect(firstRow).toContainText(SEED.firstOnPage1);
    await expect(firstRow).toContainText(/#[0-9a-f]{8}/);
    await expect(firstRow).toContainText('Ativa');
    await expect(page.getByText(`Página 1 de 3 · ${SEED.total} assinaturas`)).toBeVisible();
  });

  test('navega entre as páginas pela URL', async ({ page }) => {
    await page.goto('/subscriptions');
    await expect(dataRows(page).first()).toContainText(SEED.firstOnPage1);

    await page.getByRole('button', { name: 'Próxima' }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText('Página 2 de 3')).toBeVisible();
    await expect(dataRows(page).first()).toContainText(SEED.firstOnPage2);

    await page.getByRole('button', { name: 'Anterior' }).click();
    await expect(page.getByText('Página 1 de 3')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Anterior' })).toBeDisabled();
  });

  test('filtra por status e mantém o filtro ao recarregar', async ({ page }) => {
    await page.goto('/subscriptions');
    await filterByStatus(page, 'Cancelada');

    await expect(page).toHaveURL(/status=CANCELED/);
    await expect(page.getByText(`Página 1 de 1 · ${SEED.canceledTotal} assinaturas`)).toBeVisible();
    for (const row of await dataRows(page).all()) {
      await expect(row).toContainText('Cancelada');
    }

    await page.reload();
    await expect(page.getByRole('combobox', { name: 'Filtrar por status' })).toHaveText('Cancelada');
    await expect(dataRows(page)).toHaveCount(SEED.canceledTotal);
  });

  test('abre o detalhe pela linha e volta mantendo o filtro', async ({ page }) => {
    await page.goto('/subscriptions?status=PAST_DUE');
    await page.getByText('Eduarda Alves').click();

    await expect(page).toHaveURL(/\/subscriptions\/[0-9a-f-]{36}$/);
    await expect(page.getByText('Histórico de cobranças')).toBeVisible();
    await expect(page.getByRole('table', { name: 'Histórico de cobranças' })).toContainText('Recusada');

    await page.getByRole('button', { name: 'Voltar para assinaturas' }).click();
    await expect(page).toHaveURL(/status=PAST_DUE/);
  });

  test('mostra skeleton enquanto carrega', async ({ page }) => {
    await page.route(LIST_REQUEST, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 800));
      await route.continue();
    });

    await page.goto('/subscriptions');
    await expect(page.getByRole('table', { name: 'Carregando assinaturas' })).toBeVisible();
    await expect(dataRows(page).first()).toContainText(SEED.firstOnPage1);
  });

  test('mostra estado vazio quando a API não retorna assinaturas', async ({ page }) => {
    await page.route(LIST_REQUEST, (route) =>
      route.fulfill({ json: { data: [], meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 } } }),
    );

    await page.goto('/subscriptions');
    await expect(page.getByText('Nenhuma assinatura encontrada')).toBeVisible();
    await expect(page.getByText('Ainda não há assinaturas cadastradas.')).toBeVisible();
  });

  test('mostra erro de comunicação e recupera com "Tentar novamente"', async ({ page }) => {
    await page.route(LIST_REQUEST, (route) => route.abort('failed'));

    await page.goto('/subscriptions');
    const alert = page.getByRole('alert');
    await expect(alert).toContainText('Não foi possível carregar os dados');
    await expect(alert).toContainText('Não foi possível se comunicar com o servidor.');

    await page.unroute(LIST_REQUEST);
    await alert.getByRole('button', { name: 'Tentar novamente' }).click();
    await expect(dataRows(page).first()).toContainText(SEED.firstOnPage1);
  });
});

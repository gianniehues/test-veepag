# Painel administrativo de assinaturas

MVP de um painel interno para consultar assinaturas, ver o histórico de cobranças e solicitar uma cobrança simulada, com proteção contra cobrança duplicada.

- **API:** Node 22, Express 5, Prisma 7, PostgreSQL 17 e zod 4
- **Front:** React 19, TypeScript, Vite, shadcn/ui (Tailwind 4), TanStack Query e React Router
- **Testes:** Playwright (API e interface)

## Como rodar

Pré-requisitos: Node 22 (`nvm use`) e Docker.

```bash
npm run setup        # instala as dependências da API e do front e o Chromium do Playwright
npm run preflight    # sobe o Postgres, aplica as migrations e testa leitura e escrita
npm run db:seed      # cria 30 assinaturas de exemplo (apaga os dados anteriores)
```

Em dois terminais:

```bash
npm run dev          # API em http://localhost:3000
npm run web:dev      # painel em http://localhost:5173
```

O Vite repassa `/api` para a API, então o front não precisa de CORS. Para chamar a API na mão, use o arquivo `api.http` (extensão REST Client do VS Code), que tem um bloco por rota.

### Testes

```bash
npm run test:e2e         # 32 testes: 17 de API e 15 de interface
npm run test:e2e:ui      # modo interativo do Playwright
npm run test:e2e:report  # relatório HTML da última execução
```

A suíte é isolada do ambiente de dev:

- usa o banco `app_test`, que é criado se não existir, recebe as migrations e é repopulado pelo seed a cada execução;
- sobe a sua própria API (porta 3100) e o seu próprio front (porta 5180);
- pode rodar com o `npm run dev` aberto, desde que o Postgres esteja de pé (`npm run db:up`).

Outros comandos: `npm run typecheck` (API, testes e front) e `npm run lint --prefix web`.

## API

| Rota | Descrição |
|---|---|
| `GET /api/subscriptions?page=1&pageSize=10&status=ACTIVE` | Lista paginada. `status` é opcional e aceita `ACTIVE`, `PAST_DUE` ou `CANCELED`. `pageSize` vai até 100. |
| `GET /api/subscriptions/:id` | Detalhe com o cliente e as cobranças (`charges`), da mais recente para a mais antiga. |
| `POST /api/subscriptions/:id/charges` | Solicita uma cobrança. Exige o header `Idempotency-Key`. |

O body do POST é opcional:

```json
{ "cycle": "2026-12", "simulate": "approved" }
```

- `cycle`: ciclo mensal no formato `YYYY-MM`. Sem ele, vale o mês corrente (UTC).
- `simulate`: cenário do provedor mock (`approved`, `declined`, `pending` ou `error`). O padrão é `approved`.

**Respostas:** a lista devolve `{ data: [...], meta: { page, pageSize, total, totalPages } }`, e o detalhe e a cobrança devolvem `{ data: {...} }`. O detalhe também traz `currentCycle` e `canRequestCharge`, que a interface usa para habilitar ou não o botão de cobrança.

**Erros** têm sempre o formato `{ error: { code, message, details? } }`:

| HTTP | `code` | Quando |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Params, query, body ou header inválidos. `details` lista cada campo com `location`, `path` e `message`. |
| 400 | `INVALID_JSON` | O body não é um JSON válido. |
| 404 | `SUBSCRIPTION_NOT_FOUND`, `ROUTE_NOT_FOUND` | A assinatura ou a rota não existe. |
| 409 | `CHARGE_ALREADY_EXISTS` | Já existe cobrança para essa assinatura e esse ciclo. |
| 422 | `SUBSCRIPTION_NOT_CHARGEABLE` | A assinatura está cancelada. |
| 422 | `IDEMPOTENCY_KEY_REUSED` | A mesma key foi usada para outra assinatura ou outro ciclo. |
| 502 | `PAYMENT_PROVIDER_ERROR` | O provedor falhou. A cobrança fica gravada como `FAILED`. |
| 500 | `INTERNAL_ERROR` | Erro inesperado. |

Respostas do POST de cobrança:

| Situação | HTTP |
|---|---|
| Cobrança nova (aprovada, recusada ou pendente) | 201 |
| Repetição da mesma `Idempotency-Key` | 200, com o header `Idempotent-Replayed: true` |

Uma cobrança **recusada** responde 201: a cobrança foi criada e o resultado de negócio está no `status`. Já um **erro de processamento** é uma falha do provedor e responde 502.

## Estrutura

```
src/
  app.ts, server.ts            createApp() separado do listen
  config/env.ts                variáveis de ambiente validadas com zod
  routes.ts                    monta os módulos em /api
  modules/
    subscriptions/             routes → controller → service, mais os schemas zod
    charges/                   POST de cobrança: idempotência e anti-duplicidade
    payments/                  contrato PaymentProvider e MockPaymentProvider
  shared/
    middlewares/               validate (zod) e errorHandler/notFoundHandler
    errors/app-error.ts        AppError(status, code, message, details)
    http/                      HttpStatus e utilitários de paginação
    billing-cycle.ts           cálculo do ciclo YYYY-MM
prisma/                        schema, migrations e seed determinístico
web/src/
  lib/                         api-client (ApiError com code) e formatação
  components/                  ui/ (shadcn), feedback/ (estados vazio e de erro), layout/
  features/subscriptions/      api, hooks (TanStack Query), labels, components/, pages/
e2e/                           api/ e ui/ (Playwright), global-setup e support/
```

## Decisões

### Cobrança duplicada e concorrência

A regra é **no máximo uma cobrança por assinatura e ciclo**. Quem garante isso é o banco, não o código:

1. A constraint `@@unique([subscriptionId, cycle])` na tabela `charges`.
2. O service grava a cobrança como `PENDING` **antes** de chamar o provedor. Esse insert funciona como a reserva do ciclo.
3. Quando duas requisições chegam juntas, o Postgres aceita uma e rejeita a outra com violação de unicidade (`P2002`). Não existe "buscar antes de inserir", então não há janela de corrida.
4. Só a requisição que conseguiu reservar o ciclo chama o provedor e grava o resultado.

O teste `e2e/api/charges.spec.ts` dispara 10 POSTs em paralelo para o mesmo ciclo e confere que o resultado é exatamente um 201, nove 409 e uma única linha no banco.

### Idempotência

O header `Idempotency-Key` (coluna única `idempotency_key`) torna o retry seguro. Quando o insert falha por unicidade, o service verifica qual constraint foi violada:

- **Mesma key, mesma assinatura e mesmo ciclo:** é um retry. A API devolve a cobrança existente com 200, sem chamar o provedor de novo.
- **Mesma key em outra assinatura ou outro ciclo:** é erro do cliente e a API responde 422.
- **Key diferente para um ciclo já cobrado:** é duplicidade e a API responde 409.

No front, a key é gerada quando o diálogo de confirmação abre (uma por intenção de cobrança). Se a rede falhar, o diálogo continua aberto e o novo clique reenvia a **mesma** key. Um teste de UI garante esse comportamento.

### Provider mock

`PaymentProvider` é uma interface com um único método, `charge()`. A implementação `MockPaymentProvider` tem uma tabela com um handler por cenário e uma latência configurável (`PAYMENT_MOCK_LATENCY_MS`, padrão 500 ms) para o loading aparecer na tela. Trocar por um provedor real significa mudar só `modules/payments/index.ts`.

O cenário vem no campo `simulate` do request. Isso deixa os testes determinísticos e permite demonstrar os quatro resultados pela interface, pelo select do diálogo.

### Outras escolhas

- **Paginação por offset (`page`/`pageSize`):** é suficiente para um painel interno e permite exibir "página X de Y". A ordenação usa `createdAt desc, id` para ficar estável.
- **Ciclo como texto `YYYY-MM`:** é legível, fácil de indexar e casa com a cobrança mensal.
- **Valores em centavos (`Int`) e moeda fixa em BRL:** o valor da cobrança vem da assinatura, nunca do body.
- **Validação:** o middleware `validate({ params, query, body, headers })` reúne os erros de todas as partes numa única resposta 400, com as mensagens do zod em português.
- **Front:**
  - o filtro e a página ficam na URL, então recarregar ou voltar do detalhe mantém a listagem;
  - o detalhe tem rota própria;
  - o TanStack Query cuida de loading, erro, cache e da revalidação depois de cada cobrança;
  - o shadcn/ui foi usado sem customização visual;
  - os tipos do front espelham o contrato da API, sem pacote compartilhado.
- **Sem autenticação:** o painel é interno e o escopo é de MVP.

## Limitações e próximos passos

- **Cobrança `PENDING` sem atualização:** não há webhook nem polling do provedor.
- **Ciclo consumido após falha:** uma cobrança `DECLINED` ou `FAILED` ocupa o ciclo, então não dá para tentar de novo no mesmo mês. Isso foi uma decisão do MVP. Permitir retry exigiria um índice único parcial (`WHERE status IN ('PENDING','APPROVED')`).
- **Inconsistência possível entre provedor e banco:** se o provedor aprovar e a gravação do resultado falhar, a cobrança fica `PENDING`. Em produção isso pediria reconciliação ou um padrão outbox.
- **Status da assinatura não muda com a cobrança:** uma cobrança recusada não marca a assinatura como `PAST_DUE`.
- **Sem testes unitários:** a cobertura está nos testes E2E de API e de interface, como pedia a entrega.

## Banco

| | |
|---|---|
| URL | `postgresql://postgres:postgres@localhost:5432/app` (testes: `app_test`) |
| Subir / parar | `npm run db:up` / `npm run db:down` |
| Nova migration | `npm run db:migrate -- --name <nome>` |
| Seed | `npm run db:seed` |
| Visualizar | `npm run db:studio` ou `npm run db:psql` |

O Prisma 7 não lê a URL no `schema.prisma`. Ela fica no `prisma.config.ts` (para o CLI) e no adapter `@prisma/adapter-pg` (em runtime, em `src/db/prisma.ts`). O seed também não roda mais automaticamente depois de `migrate`, por isso existe o `npm run db:seed`.

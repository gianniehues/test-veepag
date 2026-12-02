# Registro de uso de IA

## Ferramentas

- **Claude Code** (CLI, modelo Claude Opus 5.5): planejamento, geração do código, execução dos comandos e dos testes.
- **Context7** (via Claude Code): consulta à documentação do Prisma 7, para confirmar que o seed deixou de rodar automaticamente depois de `migrate`.
- **shadcn CLI**: geração dos componentes de interface em `web/src/components/ui`.

## Prompts mais relevantes

1. A spec completa do desafio, seguida de: *"preciso que bata comigo pontos e definições antes, estamos falando de algo simples e MVP"*. A IA respondeu com uma proposta (modelo de dados, estratégia anti-duplicidade, formato de erros, testes) e quatro decisões em aberto, que eu escolhi:
   - **Retry:** uma cobrança por ciclo, sem nova tentativa depois de recusa ou erro.
   - **Mock:** o cenário vem no request (campo `simulate`), com um select no diálogo.
   - **Detalhe:** rota própria `/subscriptions/:id`, com filtro e página na URL.
   - **Estrutura:** backend na raiz e front em `web/`.
2. *"pode seguir e depois validamos tudo"*: a IA implementou banco, API, front, testes e docs, validando cada etapa (curl, screenshots e Playwright).
3. *"GitHub deixei pronto, pode fazer um commit só depois"*: commit único e push para o repositório.

## Arquivos gerados com auxílio da IA

Praticamente todo o código do MVP:

- **Backend:** `prisma/schema.prisma`, a migration, `prisma/seed.ts` e todo o `src/`, exceto `src/db/prisma.ts` e `src/db/healthcheck.ts`, que já existiam.
- **Front:** todo o `web/src`. Os componentes de `web/src/components/ui` vieram do shadcn CLI, sem edição.
- **Testes:** `playwright.config.ts` e todo o `e2e/`.
- **Docs:** `README.md`, `api.http` e este arquivo.

O setup inicial (Docker, Prisma, Express, `scripts/preflight.sh`) já existia antes desta sessão.

## Problemas que a própria IA detectou e corrigiu durante a geração

- **Vite 8 recusou o segundo dev server** (`Found another Vite dev process`), porque a configuração do Playwright não previa o servidor de dev já aberto. Solução: o `webServer` dos testes passou a usar `--bypass-lock`.
- **Faltava o binário do Chromium** da versão do `@playwright/test` instalada. Solução: `npx playwright install chromium`, que foi incluído no `npm run setup`.
- **O `shadcn init` travava** esperando a escolha do preset de forma interativa. Solução: passar `-p nova` explicitamente.
- **O shadcn instalou um pacote `cn` inesperado.** A IA verificou a origem antes de seguir: é o pacote oficial `shadcn-ui/cn`, que substitui `clsx` + `tailwind-merge`.
- **O UUID quebrava linha** no card de detalhe, o que só apareceu na revisão visual por screenshot. Solução: o campo passou a ocupar duas colunas.
- **Um teste manual com `curl` deu falso negativo:** o uso de `$RANDOM` gerou o mesmo ciclo em três requisições. Foi refeito com ciclos fixos.

## Alterações feitas por mim após revisar as respostas

> _A preencher por mim após a revisão._

## Erros ou sugestões incorretas da IA que eu identifiquei

> _A preencher por mim após a revisão._

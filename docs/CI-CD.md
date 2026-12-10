# CI/CD — GitHub Actions

O repositório usa um workflow de integração contínua em
[`.github/workflows/ci.yml`](../.github/workflows/ci.yml) para validar toda
mudança antes de chegar à `main`.

## Disparos

| Evento | Filtro | Quando roda |
| --- | --- | --- |
| `push` | branch `main` | A cada commit enviado à branch principal |
| `pull_request` | branch `main` | A cada abertura ou atualização de PR para a `main` |

A configuração de `concurrency` agrupa as execuções por workflow e referência
(branch ou pull request) e usa `cancel-in-progress: true`. Assim, um novo push
no mesmo branch cancela a execução anterior, economizando minutos de runner.

## Job de qualidade

O job `quality` roda em `ubuntu-latest` e usa Node.js 22 com cache de
dependências npm (`actions/setup-node` + `cache: npm`). As etapas são:

| Ordem | Etapa | Comando |
| --- | --- | --- |
| 1 | Instalar dependências | `npm ci` |
| 2 | Gerar Prisma Client | `npx prisma generate` |
| 3 | Validar formatação do schema | `npx prisma format --check` |
| 4 | Lint | `npm run lint` |
| 5 | Typecheck | `npm run typecheck` |
| 6 | Build de produção | `npm run build` |

O build usa apenas variáveis fictícias, definidas no nível do workflow:

```env
DATABASE_URL="postgresql://ci:ci@localhost:5432/bctech?schema=public"
AUTH_SECRET="ci-only-auth-secret-with-at-least-32-characters"
BCTECH_SYNC_SECRET="ci-only-bctech-sync-secret"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
NEXT_PUBLIC_WHATSAPP_NUMBER="5511925191453"
```

Esses valores não acessam nenhum banco real e não contêm segredos. Eles existem
somente para permitir que Prisma e Next.js compilem durante o build. Nenhum
segredo de produção é definido no workflow; configurações reais ficam nos
ambientes da Vercel e do PostgreSQL.

## Entrega contínua

O workflow é somente de CI (validação). O deploy continua sendo feito pela
integração da Vercel com o repositório: pull requests geram preview
deployments e a branch `main` gera o deploy de produção após o merge. O CI atua
como gate de qualidade: se lint, typecheck ou build falharem, a mudança não deve
ser integrada.

## Reproduzir o CI localmente

```bash
npm ci
npx prisma generate
npx prisma format --check
npm run lint
npm run typecheck
npm run build
```

> Para reproduzir o build sem o `.env` local, exporte as mesmas variáveis
> fictícias listadas acima antes de rodar `npm run build`.

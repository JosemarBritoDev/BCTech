# Banco de dados

## Prisma

O projeto usa **Prisma 7** com o generator `prisma-client`, que emite o client
tipado em `src/generated/prisma` (diretório ignorado pelo Git).

- Schema: `prisma/schema.prisma`
- Configuração: `prisma.config.ts`
- Provider: `postgresql`
- Migrations: `prisma/migrations`
- Seed: `prisma/seed.ts`

### Scripts

```bash
npm run db:generate   # gera o Prisma Client
npm run db:migrate    # cria/aplica migrations em desenvolvimento
npm run db:seed       # sincroniza os quatro sistemas oficiais
npm run db:push       # sincroniza o schema sem migration (prototipação)
npm run db:studio     # abre o Prisma Studio
```

### Fluxo de alteração de schema

1. Edite `prisma/schema.prisma`.
2. Rode `npm run db:migrate -- --name nome_da_migration`.
3. Revise o SQL gerado em `prisma/migrations`.
4. Rode `npm run db:generate` e `npm run db:seed`.
5. Faça commit do schema e da migration juntos.

## PostgreSQL

O banco é acessado exclusivamente via Prisma com `@prisma/adapter-pg`. Não há
SDK de autenticação ou storage externo.

- Configure `DATABASE_URL` com a connection string do provedor.
- Use o pooler quando o ambiente for serverless.
- Mantenha backups automáticos e teste a restauração periodicamente.
- Aplique o princípio do menor privilégio ao usuário da aplicação.

## Prisma Client em runtime

```ts
// src/lib/prisma.ts (resumo)
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

export const prisma = new PrismaClient({ adapter });
```

O projeto expõe `getPrismaClient()` e `requirePrismaClient()`. Não existe wrapper
que engole erro de banco: consultas críticas e mutações falham explicitamente.

## Seed

O seed fica em `prisma/seed.ts` e é registrado em `prisma.config.ts`:

```ts
migrations: {
  path: "prisma/migrations",
  seed: "tsx prisma/seed.ts",
}
```

```bash
npm run db:seed
```

O script é idempotente e sincroniza **apenas** os quatro sistemas oficiais do
catálogo (Atos Office, MatCom, BritosCode Health e BCModas). Clientes,
assinaturas, leads e chamados não são criados pelo seed: essas tabelas crescem
somente com dados reais da operação.

O login do `/bc-core` não usa a tabela `User`; ele valida o CPF normalizado e a
senha contra `ADMIN_CPF` e `ADMIN_PASSWORD` no ambiente (comparação em tempo
constante com `timingSafeEqual`). Consulte
[`DATABASE_SCHEMA.md`](./DATABASE_SCHEMA.md).

## Migrations e banco legado

- `20261209120000_init` cria o schema base do zero.
- `20261209230626_admin_backoffice_fields` adiciona os campos do painel.
- `20261210013332_atosoffice_sync_integration` inclui o status `TRIAL`, renomeia
  `OVERDUE`/`CANCELLED` para `PAST_DUE`/`CANCELED`, cria os campos de
  identificação do cliente (`email`, `phone`, `externalId`) e o índice único de
  assinatura por cliente + produto.

Bancos antigos com `Tenant`, `SaasProduct`, `Account` ou `DemoSandbox` precisam
de:

1. backup verificado;
2. migration de transição com `ALTER TABLE` ou recriação do banco;
3. `npx prisma migrate deploy`;
4. `npm run db:seed`.

A aplicação não executa `DROP`, `migrate reset` nem qualquer operação
destrutiva automaticamente.

# BCTech — BritosCode.Tech

Plataforma full-stack da **BritosCode.Tech** que centraliza o catálogo dos
quatro sistemas do ecossistema, clientes, leads, assinaturas e suporte.

- **Empresa:** BritosCode.Tech
- **Produto:** BCTech
- **WhatsApp:** (11) 92519-1453
- **Contato geral e comercial:** contato@britoscode.tech
- **Suporte técnico:** suporte@britoscode.tech
- **Privacidade e DPO:** privacidade@britoscode.tech
- **Operacional e integrações:** operacional@britoscode.tech
- **Repositório:** https://github.com/JosemarBritoDev/BCTech
- **Branch principal:** `main`

## Sistemas

| Sistema | Slug | Operação |
| --- | --- | --- |
| **[Atos Office](https://atosoffice.com)** | `atos-office` | Gestão completa para igrejas |
| **MatCom** | `matcom` | Gestão e PDV para lojas de materiais de construção |
| **BritosCode Health** | `britoscode-health` | Gestão para clínicas e consultórios |
| **BCModas** | `bcmodas` | Gestão para lojas de vestuário e moda |

## Arquitetura

```mermaid
flowchart TD
    U[Usuário / Navegador] --> V[Vercel<br/>Next.js 15 App Router]
    V -->|Prisma 7 + adapter-pg| DB[(PostgreSQL)]
    V -->|CPF + senha + cookie HMAC| A[Auth própria do /bc-core]
```

- **Monólito modular** com App Router e React Server Components.
- **Catálogo único** em `src/lib/products.ts`, consumido pela vitrine, pelas
  páginas de detalhe, pelo formulário de leads e pelo seed do banco.
- **Vitrine comercial** em `/` e páginas por sistema em `/sistemas/[slug]`.
- **Leads** gravados no PostgreSQL via Server Action; falha de banco é exibida
  ao usuário, sem falso sucesso. Após gravar, o visitante é redirecionado ao
  WhatsApp com a mensagem formatada.
- **Clientes** como fronteira de isolamento dos contratos e chamados.
- **Assinaturas** com campos de integração Asaas.
- **Sincronização com o Atos Office** em `/api/webhooks/sync-client`, protegida
  por segredo compartilhado e idempotente para clientes e assinaturas.
- **Auth própria** para o painel `/bc-core`: login por CPF + senha configurados
  no ambiente, comparação em tempo constante e sessão em cookie `HttpOnly`
  assinado com HMAC-SHA256.
- **Sem fallback silencioso:** falhas de banco e de autenticação são exibidas de
  forma explícita; nenhuma mutação grava dados de demonstração.

Detalhes em [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) e
[`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md).

## Stack tecnológica

| Camada | Tecnologia |
| --- | --- |
| Framework | Next.js 15.5 (App Router, Turbopack) |
| Linguagem | TypeScript 5 (`strict`) |
| Estilo | Tailwind CSS 4, `clsx`, `tailwind-merge` |
| Ícones | `lucide-react` |
| ORM | Prisma 7 (`prisma-client` + `@prisma/adapter-pg`) |
| Banco | PostgreSQL |
| Auth | `node:crypto` (`timingSafeEqual` + HMAC-SHA256) |
| Qualidade | ESLint 9, `eslint-config-next` |
| Deploy | Vercel (app) + PostgreSQL gerenciado |

## Estrutura de pastas

```text
.
├── docs/                      # Documentação técnica (versionada)
├── prisma/
│   ├── schema.prisma          # Product, Client, Lead, Subscription, Ticket, User
│   ├── seed.ts                # Seed idempotente dos quatro sistemas
│   └── migrations/            # Histórico de migrations
├── public/                    # Assets estáticos (inclui og.png)
├── src/
│   ├── app/
│   │   ├── actions/           # Server Actions (leads)
│   │   ├── admin/             # Login, rotas protegidas e logout
│   │   ├── api/webhooks/      # Sincronização com o Atos Office
│   │   ├── sistemas/[slug]/   # Páginas comerciais por sistema
│   │   ├── layout.tsx
│   │   ├── manifest.ts
│   │   ├── page.tsx           # Vitrine comercial
│   │   ├── robots.ts
│   │   └── sitemap.ts
│   ├── components/            # Brand, header, footer, formulário e cards
│   ├── generated/             # Prisma Client (ignorado no Git)
│   └── lib/
│       ├── admin/             # Consultas do painel
│       ├── auth/              # sessão HMAC e utilitário de senha
│       ├── cpf.ts             # normalização, máscara e validação de CPF
│       ├── integrations/      # Contrato e sincronização do Atos Office
│       ├── leads.ts           # Validação e mensagem do WhatsApp
│       ├── prisma.ts
│       ├── products.ts        # Catálogo dos quatro sistemas
│       ├── seo.ts             # Canonical, Open Graph e Twitter
│       └── site.ts
├── .env.example
├── prisma.config.ts
├── next.config.ts
└── tsconfig.json
```

## Pré-requisitos

| Ferramenta | Versão mínima |
| --- | --- |
| Node.js | 20 LTS |
| npm | 10 |
| Git | 2.40 |
| PostgreSQL | 14 |

## Desenvolvimento local

```bash
# 1. Clonar e instalar
git clone https://github.com/JosemarBritoDev/BCTech.git
cd BCTech
npm ci

# 2. Configurar variáveis
cp .env.example .env
# edite DATABASE_URL e AUTH_SECRET
# para gerar o segredo: openssl rand -base64 48

# 3. Preparar o banco
npx prisma migrate dev
npm run db:generate

# 4. Sincronizar o catálogo oficial
# ADMIN_CPF e ADMIN_PASSWORD (mínimo 12 caracteres) controlam o login do /bc-core
npm run db:seed

# 5. Subir o servidor
npm run dev
```

Acesse **http://localhost:3000** para a vitrine e **/sistemas/atos-office** para
uma página de produto. O painel fica em **/bc-core**.

### Migração de um banco legado

O schema antigo usava `Tenant`, `SaasProduct`, `Account` e `DemoSandbox`. A
migration `20261209120000_init` cria o schema novo do zero e **não renomeia
tabelas existentes**. Em um banco de demonstração antigo:

1. Faça backup.
2. Recrie o banco (ou escreva uma migration de transição com `ALTER TABLE`).
3. Rode `npx prisma migrate deploy` e `npm run db:seed`.

Nada é apagado automaticamente pela aplicação.

## Banco de dados

O schema fica em `prisma/schema.prisma` e é documentado em
[`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md).

```bash
npx prisma validate          # valida o schema
npm run db:generate          # gera o client em src/generated/prisma
npm run db:migrate -- --name nome_da_migration
npm run db:seed              # sincroniza os quatro sistemas oficiais
npm run db:studio            # interface visual
npm run db:push              # prototipação (sem migration)
```

### Limpeza dos dados operacionais e de teste

O comando abaixo apenas apresenta o destino e as contagens, sem alterar o banco:

```bash
npx tsx prisma/reset-production.ts
```

Após conferir o destino, obter aprovação humana e fazer um backup, a opção
`--confirm-wipe` apaga **todos** os leads da vitrine, clientes, assinaturas,
lançamentos financeiros, tickets, itens de roadmap, campanhas, leads e
mensagens de prospecção, parceiros, vínculos, indicações, repasses, fechamentos
e eventos recebidos, além das auditorias operacionais de parceiros.
Auditorias do catálogo, produtos, planos, valores, configurações, usuários,
tarefas, notas, implementações do escritório e blacklist de opt-out são
preservados. Os registros de eventos removidos deixam de impedir reentregas
duplicadas. A limpeza afeta apenas este banco: não cancela cobranças ou
assinaturas externas nem mensagens já enfileiradas em serviços externos.
Antes da limpeza, interrompa integrações e agendamentos e trate as filas
externas para evitar reenvios ou recriação de registros.

O login do `/bc-core` usa credenciais do ambiente, não a tabela `users`. O
script exige `ADMIN_CPF`, `ADMIN_PASSWORD` e `AUTH_SECRET` válidos no ambiente
em que é executado; confirme separadamente que são as credenciais do ambiente
de destino. As sessões de parceiros são cookies sem tabela própria: os cookies
não são apagados dos navegadores, mas o portal deixa de encontrar os parceiros
removidos.

Em produção/CI:

```bash
npx prisma migrate deploy
```

> Prisma 7 exige driver adapter. O projeto usa `@prisma/adapter-pg`.

## Vitrine e captação de leads

- `/` apresenta os quatro sistemas com linguagem comercial e formulário de
  demonstração.
- `/sistemas/[slug]` detalha benefícios, recursos e formulário com o sistema
  pré-selecionado.
- O `/bc-core` não é exposto no header nem no rodapé público.
- O formulário envia nome, e-mail, WhatsApp, empresa, sistema e mensagem para a
  tabela `leads` via Server Action (`src/app/actions/lead-actions.ts`).
- Se o PostgreSQL falhar, a ação retorna erro explícito e **não** redireciona
  nem exibe sucesso.
- Após gravar, a ação redireciona para o WhatsApp configurado em
  `NEXT_PUBLIC_WHATSAPP_NUMBER`, com a mensagem já formatada.
- O número oficial `5511925191453` é o padrão quando a variável não é
  informada; sem número válido, o lead continua salvo e o usuário recebe uma
  confirmação sem redirecionamento.
- O formulário tem campo honeypot e validação de nome, e-mail e telefone.

## Integração com o Atos Office

O Atos Office (https://atosoffice.com) envia cadastros e eventos de assinatura
para `POST /api/webhooks/sync-client`. A rota exige
`Authorization: Bearer <BCTECH_SYNC_SECRET>`, valida o JSON com Zod e faz upsert
do cliente e da assinatura no PostgreSQL. O cliente é localizado por documento,
`externalId` ou e-mail; a assinatura usa a chave única cliente + produto, então
o mesmo evento pode ser reenviado sem duplicar dados.

O guia completo, incluindo o código TypeScript que deve ser colocado no Atos
Office, está em
[`docs/INTEGRACAO-ATOSOFFICE.md`](docs/INTEGRACAO-ATOSOFFICE.md).

## Autenticação do /bc-core

- O login fica em `/bc-core/acesso` e usa **CPF + senha** definidos em
  `ADMIN_CPF` e `ADMIN_PASSWORD`.
- O CPF aceita 11 dígitos limpos ou o formato `000.000.000-00`; a máscara é
  aplicada enquanto o usuário digita e os dígitos verificadores são validados.
- CPF normalizado e senha são comparados em tempo constante com
  `timingSafeEqual` sobre digests SHA-256.
- A sessão é um cookie `HttpOnly`, `SameSite=Lax`, com payload assinado por
  HMAC-SHA256 e validade de 8 horas.
- O cookie usa `Secure` automaticamente em produção e `Path=/bc-core`.
- O login tem rate limit de 5 tentativas por minuto por IP.
- O login falha com mensagem genérica e não revela qual credencial está errada.
- Sem `AUTH_SECRET` (mínimo 32 caracteres), `ADMIN_CPF` válido ou
  `ADMIN_PASSWORD` com pelo menos 12 caracteres, o login é bloqueado com erro
  explícito.
- O seed não cria administrador: as credenciais vivem somente no ambiente.

## Variáveis de ambiente

| Variável | Escopo | Obrigatória | Descrição |
| --- | --- | --- | --- |
| `DATABASE_URL` | servidor | sim | Connection string PostgreSQL usada pelo Prisma |
| `NEXT_PUBLIC_SITE_URL` | público | recomendada | URL pública do site para canonical, sitemap, robots e Open Graph. Sem ela, o fallback é `http://localhost:3000` |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | público | opcional | WhatsApp comercial com DDI + DDD + número, somente dígitos. Padrão: `5511925191453` |
| `AUTH_SECRET` | servidor | sim (admin) | Segredo HMAC da sessão, mínimo 32 caracteres |
| `BCTECH_SYNC_SECRET` | servidor | sim (integração) | Segredo compartilhado com o Atos Office para o webhook de sincronização |
| `ADMIN_NAME` | servidor | não | Nome exibido no painel para o administrador |
| `ADMIN_CPF` | servidor | sim (admin) | CPF do administrador, com 11 dígitos ou no formato `000.000.000-00` |
| `ADMIN_PASSWORD` | servidor | sim (admin) | Senha do administrador (mínimo 12 caracteres) |

`ADMIN_*` são usadas pelo login do painel em runtime. Mantenha `ADMIN_CPF` e
`ADMIN_PASSWORD` configurados em produção; nenhuma delas é criada pelo seed. As
variáveis `NEXT_PUBLIC_*` são públicas por definição e entram no bundle do
navegador.

## Scripts

| Script | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento (Turbopack) |
| `npm run build` | Build de produção |
| `npm run start` | Servidor de produção |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript sem emitir |
| `npm run db:generate` | Gera o Prisma Client |
| `npm run db:seed` | Executa `prisma/seed.ts` |
| `npm run db:migrate` | Cria/aplica migrations |
| `npm run db:push` | Sincroniza schema sem migration |
| `npm run db:studio` | Prisma Studio |

## CI/CD

O workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) roda em
`push` e `pull_request` para a branch `main`. A `concurrency` cancela execuções
antigas do mesmo branch. O job de qualidade usa Ubuntu e Node.js 22 com cache
npm, instala dependências com `npm ci`, gera o Prisma Client, valida a formatação
do schema, executa lint, typecheck e build de produção com variáveis fictícias
(sem segredos reais). O deploy continua na Vercel.

Detalhes em [`docs/CI-CD.md`](docs/CI-CD.md).

## Documentação

| Documento | Conteúdo |
| --- | --- |
| [`docs/AGENTS.md`](docs/AGENTS.md) | Papéis dos agentes de IA |
| [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md) | Entidades, enums, índices e ERD |
| [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) | Visão arquitetural e convenções |
| [`docs/BANCO-DE-DADOS.md`](docs/BANCO-DE-DADOS.md) | Prisma, migrations e seed |
| [`docs/AMBIENTE.md`](docs/AMBIENTE.md) | Setup e variáveis de ambiente |
| [`docs/CI-CD.md`](docs/CI-CD.md) | Workflow do GitHub Actions e etapas de qualidade |
| [`docs/INTEGRACAO-ATOSOFFICE.md`](docs/INTEGRACAO-ATOSOFFICE.md) | Webhook, segredo compartilhado e código do Atos Office |

> A pasta `docs/` é versionada — não a adicione ao `.gitignore`.

## Deploy

### 1. PostgreSQL

```bash
npx prisma migrate deploy
npm run db:seed
```

- Configure `DATABASE_URL` no provedor.
- Mantenha backups automáticos ativos.
- Aplique o princípio do menor privilégio ao usuário da aplicação.

### 2. Vercel

```bash
npm i -g vercel
vercel link
vercel env add DATABASE_URL production
vercel env add NEXT_PUBLIC_SITE_URL production
vercel env add NEXT_PUBLIC_WHATSAPP_NUMBER production
vercel env add AUTH_SECRET production
vercel env add BCTECH_SYNC_SECRET production
vercel env add ADMIN_CPF production
vercel env add ADMIN_PASSWORD production
vercel --prod
```

- Build command: `npm run build`.
- Defina `NEXT_PUBLIC_SITE_URL` com a URL final e `NEXT_PUBLIC_WHATSAPP_NUMBER`
  com o WhatsApp comercial que receberá os leads.
- `ADMIN_CPF` e `ADMIN_PASSWORD` precisam permanecer configurados em produção:
  são as credenciais usadas pelo login do `/bc-core`.
- Não há mais cron de sandboxes nem portal do cliente.

### Ordem recomendada

```text
1. PostgreSQL → banco + migrations
2. Seed       → catálogo oficial dos quatro sistemas
3. Vercel     → aplicação + ADMIN_CPF/ADMIN_PASSWORD
4. Smoke test → home, páginas de sistema, envio de lead, login e logout
```

## Agentes de IA

Os subagentes do repositório ficam em `.opencode/agents/` e são acionados pelo
nome: `@ui-ux-designer`, `@fullstack-architect`, `@integration-specialist`,
`@security-lgpd` e `@qa-reviewer`. O guia com o papel de cada um, os limites e o
fluxo de validação está em [`AGENTS.md`](./AGENTS.md).

## Segurança

- `.env` nunca é versionado; apenas `.env.example`.
- `AUTH_SECRET` nunca deve ser reutilizado entre ambientes.
- Senhas de usuários do banco não são armazenadas em texto puro. A credencial
  administrativa é fornecida por variável de ambiente e não é persistida no
  banco.
- Cookie de sessão é `HttpOnly`, `Secure` em produção, `SameSite=Lax`, com
  `Path=/bc-core`, assinado e com validade de 8 horas.
- O login em `/bc-core/acesso` tem rate limit de 5 tentativas por minuto por IP,
  usando o cabeçalho de IP confiável da plataforma e comparando credenciais em
  tempo constante. O contador é em memória e, em múltiplas instâncias, o limite
  é aplicado por instância.
- O painel `/bc-core` exige sessão com `role = ADMIN`.
- O `/bc-core` não é divulgado no header nem no rodapé público.
- `/admin`, `/admin/login` e `/login` retornam 404, sem redirect para a rota
  privada.
- `robots.ts`, metadata `noindex` e `X-Robots-Tag` bloqueiam a indexação do
  backoffice.
- Cabeçalhos `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`,
  `Permissions-Policy` e HSTS são aplicados em `next.config.ts`.
- Leads só recebem confirmação depois de persistidos no PostgreSQL.
- Nenhuma mutação usa dados mock ou fallback silencioso.
- Dependências auditadas com `npm audit` antes de cada release. Os `overrides`
  do `package.json` mantêm `postcss` e `effect` corrigidos dentro de `next` e
  `@prisma/config`; revise-os a cada upgrade dessas dependências.

---

© BritosCode.Tech — BCTech

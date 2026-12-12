# Arquitetura

## Visão geral

O BCTech é uma aplicação **full-stack monolítica modular** da
**BritosCode.Tech**, baseada no App Router do Next.js 15. A apresentação, as
Server Actions e as rotas protegidas vivem no mesmo projeto, enquanto o acesso
a dados é isolado pelo Prisma ORM.

```
Navegador
   │
   ▼
Next.js 15 (App Router / React Server Components)
   │
   ├── src/app          → rotas, layouts, login e painel
   ├── src/components   → UI reutilizável
   ├── src/lib/auth     → sessão HMAC
   ├── src/lib/admin    → consultas e autenticação do painel
   ├── src/lib/cpf      → normalização, máscara e validação de CPF
   ├── src/lib/integrations → sincronização com sistemas integrados
   ├── src/lib/products → catálogo dos quatro sistemas
   │
   ▼
Prisma ORM ──► PostgreSQL
```

## Stack

| Camada | Tecnologia |
| --- | --- |
| Framework | Next.js 15.5 (App Router, Turbopack) |
| Linguagem | TypeScript 5 (modo `strict`) |
| Estilo | Tailwind CSS 4 + `tailwind-merge` + `clsx` |
| Ícones | `lucide-react` |
| ORM | Prisma 7 (`prisma-client` generator) |
| Banco | PostgreSQL |
| Auth | `node:crypto` (`timingSafeEqual` + HMAC-SHA256) |
| Qualidade | ESLint 9 + `eslint-config-next` |

## Estrutura de pastas

```
.
├── docs/                     # Documentação técnica (versionada)
├── prisma/
│   ├── schema.prisma         # Modelos e datasource
│   ├── seed.ts               # Seed idempotente
│   └── migrations/           # Histórico de migrations
├── public/                   # Assets estáticos
├── public/                   # Assets estáticos (inclui og.png)
├── src/
│   ├── app/
│   │   ├── acesso/           # Acesso rápido aos sistemas
│   │   ├── actions/          # Server Actions de leads
│   │   ├── bc-core/
│   │   │   ├── (painel)/     # Dashboard, escritório, monitoramento e CRM
│   │   │   ├── acesso/       # Login próprio
│   │   │   └── logout/       # Limpeza da sessão
│   │   ├── api/webhooks/     # Sincronização de clientes e chamados
│   │   ├── sistemas/[slug]/  # Páginas comerciais por sistema
│   │   ├── globals.css
│   │   ├── layout.tsx        # Layout raiz e metadados
│   │   ├── manifest.ts
│   │   ├── page.tsx          # Vitrine comercial
│   │   ├── robots.ts
│   │   └── sitemap.ts
│   ├── components/           # Brand, header, footer, formulário e cards
│   ├── generated/            # Prisma Client gerado (ignorado no Git)
│   └── lib/
│       ├── admin/            # Consultas do painel
│       ├── auth/             # session.ts e utilitário de senha
│       ├── cpf.ts            # normalização, máscara e validação de CPF
│       ├── integrations/     # Contrato e sincronização do Atos Office
│       ├── leads.ts          # Validação e mensagem do WhatsApp
│       ├── prisma.ts         # Client e conexão sem fallback silencioso
│       ├── products.ts       # Catálogo dos quatro sistemas
│       ├── seo.ts            # Canonical, Open Graph e Twitter
│       ├── site.ts           # Marca, URL e contatos
│       └── utils.ts          # cn(), formatCurrency(), formatDate()
├── .env.example              # Referência de variáveis (versionado)
├── .gitignore
├── next.config.ts
├── prisma.config.ts          # Configuração do Prisma 7
└── tsconfig.json
```

## Domínio

| Modelo | Papel |
| --- | --- |
| `User` | Identidade de usuários da plataforma (o `/bc-core` usa credenciais do ambiente) |
| `Product` | Catálogo dos quatro sistemas |
| `Client` | Empresa que contrata sistemas |
| `Lead` | Contato comercial do funil |
| `Subscription` | Contrato e billing por sistema |
| `Ticket` | Chamados de clientes e integrações, com categoria e metadados técnicos |
| `OfficeTask`, `OfficeNote` | Tarefas e notas internas multi-sistema |
| `DemoCredential` | Credenciais de demonstração visíveis apenas na sessão admin |
| `MessageTemplate`, `QuickShortcut` | Textos operacionais e atalhos configuráveis |
| `RoadmapItem` | Ideias, módulos e itens promovidos de chamados |
| `MonitoredService` | URLs, provedores, latência e estado de monitoramento |
| `ProspeccaoSistema`, `ProspeccaoCampanha`, `ProspeccaoLead` | Catálogo dinâmico de prospecção B2B, campanhas e leads por segmento |
| `ProspeccaoMensagem`, `ProspeccaoBlacklist` | Histórico idempotente de WhatsApp e bloqueio global de telefones |

O catálogo público em `src/lib/products.ts` é a fonte única para a vitrine,
páginas de detalhe, formulário e seed. O banco continua sendo a fonte
operacional de assinaturas, clientes, leads e chamados.

## Rotas públicas

| Rota | Conteúdo |
| --- | --- |
| `/` | Vitrine comercial, proposta de valor, sistemas, FAQ e formulário |
| `/sistemas/[slug]` | Detalhe do sistema, benefícios, recursos e demonstração |
| `/acesso` | Links rápidos para os sistemas já contratados |
| `/sitemap.xml` | Sitemap com as rotas públicas |
| `/robots.txt` | Regras de indexação, com `/bc-core` bloqueado |
| `/manifest.webmanifest` | Metadados de instalação |

O `/bc-core` permanece apenas como rota operacional, sem link no header ou no
rodapé público.

### Rotas privadas

| Rota | Conteúdo |
| --- | --- |
| `/bc-core` | Dashboard do backoffice, protegido por sessão `ADMIN` |
| `/bc-core/escritorio` | Tarefas, notas, credenciais demo, templates, atalhos e roadmap |
| `/bc-core/monitoramento` | Checagem de serviços, latência e edição de URLs |
| `/bc-core/tickets` | Fila de suporte com origem, categoria e promoção ao roadmap |
| `/bc-core/acesso` | Login por CPF + senha, com `noindex` |
| `/bc-core/logout` | `POST` que expira o cookie e volta ao acesso |

As rotas antigas `/admin`, `/admin/login` e `/login` retornam **404** e não
redirecionam para `/bc-core`, para não revelar a rota privada a robôs.

## Prospecção B2B (serverless)

Superfície interna em `/api/bc-core/prospeccao/*`, consumida pelo painel e por
jobs. Nenhum worker permanente: **Vercel** (Route Handlers curtos) + **Supabase
PostgreSQL** (Prisma 7) + **Upstash QStash** + gateway externo de WhatsApp.

| Rota | Método | Autenticação | Papel |
| --- | --- | --- | --- |
| `/garimpar` | `POST` | sessão `ADMIN` + `Origin` | Busca empresas (Serper Maps ou Receita), normaliza telefone, deduplica, consulta blacklist e grava até 20 leads `NA_FILA` |
| `/agendar` | `POST` | sessão `ADMIN` + `Origin` | Distribui leads `NA_FILA` em slots com jitter de 8–16 min e limite diário por campanha |
| `/agendar` | `GET` | token interno | Cron diário (11:00 UTC = 08:00 BRT) e Schedule do QStash |
| `/disparar` | `POST` | token interno | Job do QStash para um lead; corpo vazio executa o lote vencido |
| `/disparar` | `GET` | token interno | Cron de fallback a cada 5 minutos em dias úteis |
| `/api/webhooks/prospeccao-whatsapp` | `POST` | segredo do gateway | Normaliza WPPConnect/Evolution, registra mensagens, aplica opt-out/blacklist, responde com IA (máx. 3/dia) e faz handoff humano com alerta |

Regras do fluxo assíncrono:

- **Sem outbox dedicado:** o lead é gravado como `AGENDADO` com
  `agendadoPara` e o job é publicado no QStash logo depois. Se o publish
  falhar, o lead continua `AGENDADO` e o cron de `/disparar` o processa na
  janela — o banco permanece a fonte da verdade.
- **Idempotência:** dedupe do QStash `prospeccao:<leadId>:initial` e
  `ProspeccaoMensagem.idempotencyKey = initial:<leadId>` com unique constraint.
  Reserva de slot via `updateMany` condicional em `status = AGENDADO`.
- **Jitter e janela:** 8–16 minutos calculados no servidor com
  `crypto.randomInt`, janela seg–sex 08:30–17:30 em `America/Sao_Paulo`,
  feriados opcionais em `PROSPECCAO_FERIADOS`, horizonte de 7 dias e no máximo
  50 agendamentos por execução. O handler de disparo **revalida** janela,
  campanha, pausa humana e blacklist antes de enviar.
- **Gateway:** `whatsapp.ts` (checagem de número) e `gateway.ts` (envio)
  isolam WPPConnect/Z-API/UaZapi atrás de contrato tipado. URLs vêm apenas de
  `WHATSAPP_GATEWAY_URL` (sem entrada do usuário, evitando SSRF), com timeout
  curto e falha explícita; HTTP não-2xx nunca vira `SENT`.
- **SDR:** Gemini opcional (`GEMINI_API_KEY`/`GEMINI_MODEL`), timeout de 15 s e
  fallback determinístico. A primeira mensagem tem no máximo 600 caracteres,
  uma pergunta e nenhum link, preço, prazo ou garantia.
- **Dry run:** `PROSPECCAO_DRY_RUN=true` gera a prévia, reagenda o lead e não
  envia, não grava mensagem e não marca `ABORDADO`.
- **Privacidade:** logs apenas com IDs, status e código de erro. Telefone, CNPJ,
  e-mail e conteúdo de conversa nunca são logados.

## Captação de leads

1. O visitante preenche o formulário na vitrine ou na página do sistema.
2. A Server Action `submitLeadAction` valida os campos e grava em `Lead` via
   Prisma.
3. Se o PostgreSQL falhar, a ação retorna erro explícito e nenhum sucesso é
   exibido.
4. Após a gravação, a ação redireciona para o WhatsApp configurado em
   `NEXT_PUBLIC_WHATSAPP_NUMBER` com a mensagem formatada.
5. Sem número configurado, o lead permanece salvo e o usuário recebe uma
   confirmação sem redirecionamento.

## Integração com o Atos Office

O Atos Office (https://atosoffice.com) chama `POST /api/webhooks/sync-client`
com `Authorization: Bearer <BCTECH_SYNC_SECRET>`. O Route Handler:

1. compara o segredo em tempo constante e responde `401` quando ele está ausente
   ou inválido;
2. valida o JSON com Zod (`event`, `productSlug`, `client` e `subscription`);
3. localiza o produto pelo slug e o cliente por documento, `externalId` ou
   e-mail;
4. faz upsert do cliente e da assinatura, usando a chave única cliente +
   produto, e responde `{ ok: true, clientId, subscriptionId }`.

A regra completa e o código a ser instalado no Atos Office estão em
[`INTEGRACAO-ATOSOFFICE.md`](./INTEGRACAO-ATOSOFFICE.md).

Sistemas integrados enviam chamados para `POST /api/webhooks/sync-ticket` com
`Authorization: Bearer <BCTECH_WEBHOOK_SECRET>`. O endpoint valida os dados com
Zod, relaciona o produto e o cliente, e atualiza chamados reenviados usando a
chave `(sourceSystem, externalTicketId)`. O cliente e os metadados técnicos
opcionais não são incluídos nos logs da rota.

As Server Actions de `/bc-core/escritorio` e `/bc-core/monitoramento` verificam
a sessão `ADMIN` antes de consultar ou alterar dados. A checagem ativa busca
apenas serviços ativados, usa timeout de 8 segundos e grava estado e latência.

## Autenticação

- **Credenciais:** CPF e senha definidos em `ADMIN_CPF` e `ADMIN_PASSWORD`.
  O CPF aceita 11 dígitos limpos ou o formato `000.000.000-00` e é validado
  pelos dígitos verificadores antes da comparação.
- **Comparação:** CPF normalizado e senha são conferidos em tempo constante com
  `timingSafeEqual` sobre digests SHA-256.
- **Sessão:** payload JSON + assinatura HMAC-SHA256 em cookie `HttpOnly`,
  `SameSite=Lax`, `Secure` em produção e validade de 8 horas. O login grava
  dois cookies com o mesmo token: `bctech_admin_session` (`Path=/bc-core`) para
  as páginas e `bctech_admin_api_session` (`Path=/api/bc-core`) para as rotas
  internas de API. O logout limpa ambos; `getAdminApiSession()` aceita o cookie
  de API e, como fallback em chamadas servidor-a-servidor, o cookie de página.
- **Rate limit:** no máximo 5 tentativas de login por minuto por IP, em memória,
  com mensagem genérica. O IP vem de `x-real-ip` e, na ausência dele, da última
  entrada de `x-forwarded-for`; em múltiplas instâncias o limite é aplicado por
  instância.
- **Autorização:** o layout protegido do `/bc-core` valida a sessão e exige
  `role = ADMIN`.
- **Falha fechada:** sem `AUTH_SECRET`, `ADMIN_CPF` válido ou `ADMIN_PASSWORD`
  com pelo menos 12 caracteres, o login é bloqueado. Em produção a tela exibe
  uma mensagem genérica; os detalhes ficam restritos ao ambiente local e aos
  logs sanitizados do servidor.
- **Logout:** rota `POST /bc-core/logout` remove o cookie e redireciona para
  `/bc-core/acesso`.
- **Indexação:** `robots.ts` bloqueia `/bc-core`, o layout privado usa
  `robots: { index: false, follow: false }` e as respostas de `/bc-core`
  recebem `X-Robots-Tag: noindex, nofollow, noarchive`.
- **Cabeçalhos:** `next.config.ts` aplica `X-Frame-Options: DENY`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy:
  strict-origin-when-cross-origin`, `Permissions-Policy` e HSTS.

## Convenções

- **Alias de importação:** `@/*` aponta para `src/*`.
- **Componentes:** React Server Components por padrão; use `"use client"` apenas
  quando houver interatividade.
- **Tema:** o modo claro é o padrão. O `ThemeToggle` alterna para o modo escuro,
  salva a escolha em `localStorage` (`bctech-theme`) e um script
  `beforeInteractive` aplica a classe antes da pintura, sem flicker.
- **Identidade:** a logo fica em `public/logo-bc.jpeg`; favicon e apple-icon são
  derivados dela em `src/app/`.
- **Utilitário de classes:** sempre use `cn()` em vez de concatenar strings.
- **Acesso a dados:** concentre consultas no servidor (Server Components, Server
  Actions ou Route Handlers). Nunca exponha segredos com prefixo `NEXT_PUBLIC_`.
- **Mutações:** falhem explicitamente. Não existe fallback para dados mock.
- **Nomenclatura:** arquivos em `kebab-case`, componentes em `PascalCase`.

## Fluxo de desenvolvimento

1. Crie a branch a partir de `main`: `git switch -c feat/minha-feature`.
2. Desenvolva com `npm run dev`.
3. Valide com `npm run lint`, `npm run typecheck` e `npm run build`.
4. Abra o Pull Request para `main`.

## Decisões removidas

- Portal do cliente (`/portal`) — substituído pelo atendimento direto e pelo
  painel administrativo.
- Sandboxes de demonstração e cron de reset — removidos do domínio e da
  operação.
- Supabase Auth/Storage e o SDK `@supabase/supabase-js` — a autenticação é
  própria e o banco é acessado exclusivamente via Prisma.

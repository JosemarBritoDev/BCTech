# Especificação do Banco de Dados

Schema oficial do **BCTech / BritosCode.Tech** em PostgreSQL, modelado com
**Prisma 7**.

- Arquivo fonte: [`prisma/schema.prisma`](../prisma/schema.prisma)
- Configuração: [`prisma.config.ts`](../prisma.config.ts)
- Seed: [`prisma/seed.ts`](../prisma/seed.ts)
- Migration inicial: `prisma/migrations/20261209120000_init`
- Sincronização Atos Office:
  `prisma/migrations/20261210013332_atosoffice_sync_integration`
- Operações e monitoramento:
  `prisma/migrations/20261211120000_operacoes_escritorio_monitoramento`
- Enums operacionais:
  `20261211123000_tipos_operacionais` e `20261211124500_sistema_slug_enum`
- Prospecção B2B: `prisma/migrations/20261212024824_prospeccao_b2b`
- Agendamento de prospecção:
  `prisma/migrations/20261212030149_prospeccao_agendamento`
- Client gerado: `src/generated/prisma` (ignorado no Git)

## Diagrama de entidades

```mermaid
erDiagram
    Product ||--o{ Subscription : "vendido em"
    Client ||--o{ Subscription : "contrata"
    Product ||--o{ Ticket : "recebe"
    Client ||--o{ Ticket : "abre"
    Product ||--o{ Lead : "interessa"
    Product ||--o{ ProspeccaoSistema : "vincula"
    ProspeccaoSistema ||--o{ ProspeccaoCampanha : "gera"
    ProspeccaoCampanha ||--o{ ProspeccaoLead : "contém"
    ProspeccaoLead ||--o{ ProspeccaoMensagem : "troca"

    User {
        string id PK
        string name
        string email UK
        string passwordHash
        UserRole role
        string avatarUrl
        datetime createdAt
        datetime updatedAt
    }

    Product {
        string id PK
        string slug UK
        string name
        string description
        ProductStatus status
        string demoUrl
        string repositoryUrl
        datetime createdAt
        datetime updatedAt
    }

    Client {
        string id PK
        string name
        string email UK "opcional"
        string phone "opcional"
        string document UK "opcional"
        string externalId UK "opcional"
        datetime createdAt
        datetime updatedAt
    }

    Lead {
        string id PK
        string name
        string email
        string phone
        string company
        string message
        LeadStatus status
        string productId FK
        datetime createdAt
        datetime updatedAt
    }

    Subscription {
        string id PK
        string clientId FK
        string productId FK
        SubscriptionStatus status
        string planName
        decimal amount
        string asaasCustomerId
        string asaasSubscriptionId
        datetime currentPeriodEnd
        int dueDay
        datetime createdAt
        datetime updatedAt
    }

    Ticket {
        string id PK
        string clientId FK "opcional"
        string productId FK
        string title
        string description
        TicketCategory category
        TicketStatus status
        TicketPriority priority
        string sourceSystem
        string externalTicketId
        datetime createdAt
        datetime updatedAt
    }

    OfficeTask {
        string id PK
        string title
        OfficeTaskPriority priority
        string category
        OfficeSystemSlug systemSlug
        boolean completed
        datetime createdAt
        datetime updatedAt
    }

    OfficeNote {
        string id PK
        string title
        string content
        boolean pinned
        boolean archived
        OfficeSystemSlug systemSlug
    }

    RoadmapItem {
        string id PK
        string title
        OfficeSystemSlug systemSlug
        RoadmapStatus status
        RoadmapPriority priority
        string sourceTicketId UK
    }

    MonitoredService {
        string id PK
        string name
        OfficeSystemSlug systemSlug
        string healthUrl
        HostingProvider hostingProvider
        MonitoredServiceStatus lastStatus
        int lastLatencyMs
        datetime lastCheckedAt
    }

    ProspeccaoSistema {
        string id PK
        string nome
        string slug UK
        string urlSistema
        string publicoAlvo
        string doresResolvidas
        string instrucoesSdr
        boolean ativo
        string produtoId FK "opcional"
    }

    ProspeccaoCampanha {
        string id PK
        string sistemaId FK
        string nome
        string nichoBusca
        string cidade
        int limiteDiario
        ProspeccaoCampanhaStatus status
    }

    ProspeccaoLead {
        string id PK
        string campanhaId FK
        string nomeEmpresa
        string telefone UK "E.164 sem +"
        ProspeccaoOrigem origem
        ProspeccaoLeadStatus status
        ProspeccaoModoAtendimento modoAtendimento
        datetime agendadoPara
        datetime pausadoAte
        datetime ultimaInteracao
    }

    ProspeccaoMensagem {
        string id PK
        string leadId FK
        ProspeccaoMensagemDirecao direcao
        ProspeccaoMensagemAutor autor
        string conteudo
        string messageIdExterno UK
        string idempotencyKey UK
    }

    ProspeccaoBlacklist {
        string id PK
        string telefone UK
        string motivo
    }
```

## Enums

| Enum | Valores | Uso |
| --- | --- | --- |
| `UserRole` | `ADMIN`, `CLIENT` | Nível de acesso do usuário |
| `ProductStatus` | `ACTIVE`, `BETA`, `DEMO` | Estágio de cada sistema |
| `SubscriptionStatus` | `TRIAL`, `ACTIVE`, `INACTIVE`, `PAST_DUE`, `CANCELED` | Situação da assinatura |
| `TicketStatus` | `OPEN`, `IN_PROGRESS`, `RESOLVED` | Andamento do chamado |
| `TicketPriority` | `LOW`, `MEDIUM`, `HIGH`, `URGENT` | Urgência do chamado |
| `TicketCategory` | `BUG`, `IMPROVEMENT`, `FEATURE`, `SUPPORT` | Categoria do chamado |
| `LeadStatus` | `NEW`, `CONTACTED`, `QUALIFIED`, `CONVERTED`, `LOST` | Funil comercial |
| `OfficeTaskPriority` | `LOW`, `NORMAL`, `HIGH`, `URGENT` | Prioridade de tarefa interna |
| `OfficeSystemSlug` | `bctech`, `atosoffice`, `bchealth`, `bcmodas`, `matcom` | Sistema do escritório |
| `MessageChannel` | `WHATSAPP`, `EMAIL`, `COMMERCIAL`, `SUPPORT` | Canal de mensagem |
| `ShortcutGroup` | `INFRASTRUCTURE`, `FINANCIAL`, `MARKETING`, `DEVELOPMENT` | Grupo de atalhos |
| `RoadmapPriority` | `NORMAL`, `HIGH`, `URGENT` | Prioridade do roadmap |
| `RoadmapStatus` | `IDEA`, `PLANNING`, `IN_DEV`, `DEPLOYED` | Estado do roadmap |
| `HostingProvider` | `VERCEL`, `ORACLE_CLOUD_VPS`, `RENDER`, `SUPABASE` | Hospedagem monitorada |
| `MonitoredServiceStatus` | `ONLINE`, `DEGRADED`, `OFFLINE`, `UNKNOWN` | Último estado de saúde |
| `ProspeccaoCampanhaStatus` | `ATIVA`, `PAUSADA`, `CONCLUIDA` | Estado da campanha de prospecção |
| `ProspeccaoLeadStatus` | `NA_FILA`, `AGENDADO`, `ABORDADO`, `EM_CONVERSA`, `QUENTE_PROPOSTA`, `DESCARTADO`, `BLACKLIST` | Etapa do lead no funil |
| `ProspeccaoModoAtendimento` | `IA`, `HUMANO` | Condução da conversa (pausa humana) |
| `ProspeccaoMensagemDirecao` | `ENVIADA`, `RECEBIDA` | Direção da mensagem |
| `ProspeccaoMensagemAutor` | `IA`, `HUMANO`, `LEAD` | Autor da mensagem |
| `ProspeccaoOrigem` | `GOOGLE_MAPS`, `RECEITA_FEDERAL` | Origem pública do lead |

## Entidades

### `User` → tabela `users`

Modelo de identidade disponível no domínio para usuários da plataforma. O login
do painel `/bc-core` **não** consulta esta tabela: ele usa `ADMIN_CPF` e
`ADMIN_PASSWORD` definidos no ambiente.

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id` | `String` | PK, `cuid()` |
| `name` | `String` | Obrigatório |
| `email` | `String` | Único, obrigatório |
| `passwordHash` | `String` | Hash `scrypt` versionado |
| `role` | `UserRole` | Default `CLIENT` |
| `avatarUrl` | `String?` | Opcional |
| `createdAt` | `DateTime` | Default `now()` |
| `updatedAt` | `DateTime` | `@updatedAt` |

O hash segue o formato `scrypt$N$r$p$saltHex$hashHex`, permitindo migrar
parâmetros sem invalidar credenciais existentes.

### `Product` → tabela `products`

Catálogo dos cinco sistemas: Atos Office, MatCom, BritosCode Health, BCModas e MyCondo.

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id` | `String` | PK, `cuid()` |
| `slug` | `String` | Único, identificador de URL |
| `name` | `String` | Nome comercial |
| `description` | `String` | Descrição pública |
| `status` | `ProductStatus` | Default `ACTIVE` |
| `demoUrl` | `String?` | URL do ambiente do produto |
| `repositoryUrl` | `String?` | Repositório do produto |
| `createdAt` | `DateTime` | Default `now()` |
| `updatedAt` | `DateTime` | `@updatedAt` |

Relações: `subscriptions`, `tickets`, `leads`.

### `Client` → tabela `clients`

Empresa que contrata um ou mais sistemas.

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id` | `String` | PK, `cuid()` |
| `name` | `String` | Razão social ou nome fantasia |
| `email` | `String?` | Único; usado na sincronização com o Atos Office |
| `phone` | `String?` | Opcional |
| `document` | `String?` | Único (CPF/CNPJ); opcional para cadastros externos |
| `externalId` | `String?` | Único; ID imutável do cliente no Atos Office |
| `createdAt` | `DateTime` | Default `now()` |
| `updatedAt` | `DateTime` | `@updatedAt` |

Relações: `subscriptions`, `tickets`.

A sincronização do Atos Office localiza o cliente por `document`, depois por
`externalId` e, por fim, por `email`. Os três campos têm índice único.

### `Lead` → tabela `leads`

Contato comercial interessado em um dos sistemas.

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id` | `String` | PK, `cuid()` |
| `name` | `String` | Obrigatório |
| `email` | `String` | Obrigatório, indexado |
| `phone` | `String?` | Opcional |
| `company` | `String?` | Opcional |
| `message` | `String?` | Opcional |
| `status` | `LeadStatus` | Default `NEW` |
| `productId` | `String?` | FK → `Product.id`, `onDelete: SetNull` |
| `createdAt` | `DateTime` | Default `now()` |
| `updatedAt` | `DateTime` | `@updatedAt` |

Índices: `email`, `status`, `productId`.

### `Subscription` → tabela `subscriptions`

Contrato de billing entre cliente e sistema, com campos de integração Asaas.

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id` | `String` | PK, `cuid()` |
| `clientId` | `String` | FK → `Client.id`, `onDelete: Cascade` |
| `productId` | `String` | FK → `Product.id`, `onDelete: Restrict` |
| `status` | `SubscriptionStatus` | Default `ACTIVE` |
| `planName` | `String` | Nome do plano contratado |
| `amount` | `Decimal(10,2)` | Default `0` |
| `asaasCustomerId` | `String?` | ID do cliente no Asaas |
| `asaasSubscriptionId` | `String?` | ID da assinatura no Asaas |
| `currentPeriodEnd` | `DateTime?` | Fim do período vigente |
| `dueDay` | `Int?` | Dia fixo de vencimento (1 a 31) |
| `createdAt` | `DateTime` | Default `now()` |
| `updatedAt` | `DateTime` | `@updatedAt` |

Índices: `clientId`, `productId`, `status`, `currentPeriodEnd` e único composto
`(clientId, productId)`.

> `Restrict` no produto evita apagar um sistema que ainda possui assinaturas.
> O índice único composto garante que o webhook do Atos Office faça upsert sem
> duplicar a assinatura do mesmo cliente para o mesmo sistema.

### `Ticket` → tabela `tickets`

Chamado de suporte, bug ou sugestão associado a um sistema; vínculo do cliente
é opcional para integrações sem cadastro prévio.

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id` | `String` | PK, `cuid()` |
| `clientId` | `String?` | FK → `Client.id`, `onDelete: SetNull` |
| `productId` | `String` | FK → `Product.id`, `onDelete: Restrict` |
| `title` | `String` | Resumo do problema |
| `description` | `String` | Detalhamento |
| `category` | `TicketCategory` | Default `SUPPORT` |
| `status` | `TicketStatus` | Default `OPEN` |
| `priority` | `TicketPriority` | Default `MEDIUM` |
| `sourceSystem` | `String?` | Slug do sistema de origem |
| `reporterName`, `reporterContact` | `String?` | Solicitante e contato |
| `pageUrl`, `userAgent` | `String?` | Metadados técnicos opcionais |
| `externalTicketId` | `String?` | ID para upsert idempotente |
| `createdAt` | `DateTime` | Default `now()` |
| `updatedAt` | `DateTime` | `@updatedAt` |

Índice único composto: `(sourceSystem, externalTicketId)`; índices simples:
`clientId/status`, `productId`, `priority`, `category` e `sourceSystem`.

### Prospecção B2B

Módulo de prospecção serverless do `/bc-core`. O catálogo de sistemas é
**dinâmico** (tabela, não enum): novos sistemas entram por cadastro no painel,
sem deploy.

| Modelo | Tabela | Papel |
| --- | --- | --- |
| `ProspeccaoSistema` | `prospeccao_sistemas` | Sistema vendável com `slug` único, `publicoAlvo`, `doresResolvidas`, `instrucoesSdr` e vínculo opcional a `Product` (`SetNull`) |
| `ProspeccaoCampanha` | `prospeccao_campanhas` | Campanha por sistema e segmento; `limiteDiario` default 25, `status` default `ATIVA` |
| `ProspeccaoLead` | `prospeccao_leads` | Empresa prospectada com `telefone` único, origem, gancho, status, modo de atendimento e `agendadoPara` |
| `ProspeccaoMensagem` | `prospeccao_mensagens` | Histórico de mensagens com `messageIdExterno` e `idempotencyKey` únicos para idempotência de webhook e de envio |
| `ProspeccaoBlacklist` | `prospeccao_blacklist` | Bloqueio global por telefone único, com motivo e data |

Relações e integridade:

- `ProspeccaoSistema.produtoId` → `Product.id` com `onDelete: SetNull`; o sistema
  de prospecção sobrevive ao arquivamento do produto.
- `ProspeccaoCampanha.sistemaId` e `ProspeccaoLead.campanhaId` usam
  `onDelete: Restrict` para preservar histórico; arquive em vez de apagar.
- `ProspeccaoMensagem.leadId` usa `onDelete: Restrict`.
- Índices: `sistemas(ativo)`, `campanhas(sistemaId)`, `campanhas(status)`,
  `leads(campanhaId, status)`, `leads(status)`, `leads(status, agendadoPara)`,
  `leads(campanhaId, agendadoPara)`, `leads(modoAtendimento)`,
  `leads(ultimaInteracao)` e `mensagens(leadId, criadoEm)`.

> **Telefone:** `ProspeccaoLead.telefone` e `ProspeccaoBlacklist.telefone` são
> únicos e devem estar sempre normalizados em **E.164 sem `+`**, no formato
> `55DDDNUMERO` (ex.: `5511999999999`). Normalize antes de gravar, comparar ou
> enviar; nunca confie no formato digitado.
>
> `messageIdExterno` é o ID da mensagem no gateway de WhatsApp e garante que
> reentregas do webhook não dupliquem o histórico. `idempotencyKey` identifica a
> unidade de envio (ex.: `initial:<leadId>`) e impede que QStash, cron ou retry
> manual disparem a mesma mensagem duas vezes. `agendadoPara` guarda o instante
> UTC do slot com jitter; `pausadoAte` e `ultimaInteracao` apoiam a janela
> comercial, o limite diário e a pausa humana.

O seed cria o sistema `atos-office` uma única vez e **preserva edições feitas no
painel** (público-alvo, dores e instruções do SDR não são sobrescritos em
execuções seguintes).

### Operações internas

`OfficeTask`, `OfficeNote`, `DemoCredential`, `MessageTemplate`,
`QuickShortcut` e `RoadmapItem` armazenam os dados privados do Meu Escritório.
`MonitoredService` persiste URL, provedor, estado, latência e data da última
checagem. As páginas e Server Actions dessas tabelas exigem sessão `ADMIN`.
Credenciais demo não são inseridas pelo seed.

## Convenções de modelagem

- IDs opacos com `cuid()` — seguros para exposição em URLs.
- Nomes de tabelas em `snake_case` via `@@map`.
- `createdAt`/`updatedAt` em todas as entidades de domínio.
- Chaves estrangeiras sempre com ação explícita (`Cascade`, `Restrict` ou
  `SetNull`).
- Enums no banco (não strings livres) para estados de negócio.
- Índices em colunas usadas por filtros, ordenação e joins.

## Seed

`prisma/seed.ts` é **idempotente**: usa `upsert` para o catálogo oficial e cria
atalhos/serviços iniciais somente quando as tabelas estão vazias. Nenhum
cliente, assinatura, lead, chamado, usuário ou credencial fictícia é criado.
Os atalhos incluem Vercel, Supabase, Cloudflare, GitHub, GitHub Actions, Asaas,
PagBank, Google Search Console e Bing Webmaster Tools. BCModas fica sem URL de
health check até que o endpoint oficial esteja definido. O sistema de prospecção
`atos-office` é criado apenas se ainda não existir, preservando edições feitas no
painel `/bc-core`.

| Slug | Sistema | Status |
| --- | --- | --- |
| `atos-office` | Atos Office | `ACTIVE` |
| `matcom` | MatCom | `ACTIVE` |
| `britoscode-health` | BritosCode Health | `ACTIVE` |
| `bcmodas` | BCModas | `ACTIVE` |

As credenciais do `/bc-core` vêm de `ADMIN_CPF` e `ADMIN_PASSWORD` no ambiente, não
do seed e não da tabela `users`.

```bash
npm run db:seed
```

## Migrations

```bash
npx prisma validate
npx prisma migrate dev --name nome_da_migration
npx prisma generate
npm run db:seed
```

Em produção:

```bash
npx prisma migrate deploy
```

> A migration inicial `20261209120000_init` cria o schema atual do zero. Bancos
> antigos com `Tenant`, `SaasProduct`, `Account` ou `DemoSandbox` precisam de
> backup e de uma migration de transição (ou recriação do banco). A aplicação
> não executa nenhuma operação destrutiva automaticamente.

## Checklist de alteração de schema

- [ ] Modelo documentado neste arquivo.
- [ ] `npx prisma validate` sem erros.
- [ ] Migration revisada e versionada.
- [ ] `npx prisma generate` executado.
- [ ] Seed atualizado (se necessário) e idempotente.
- [ ] `npm run lint`, `npm run typecheck` e `npm run build` verdes.

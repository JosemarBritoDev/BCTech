# Ambiente

## Pré-requisitos

| Ferramenta | Versão mínima |
| --- | --- |
| Node.js | 20 LTS |
| npm | 10 |
| Git | 2.40 |
| PostgreSQL | 14 |

## Instalação

```bash
npm install
cp .env.example .env
```

Preencha o `.env` com a connection string do PostgreSQL e com um `AUTH_SECRET`
forte. O arquivo `.env` é ignorado pelo Git.

```bash
# gerar o segredo da sessão administrativa
openssl rand -base64 48
```

## Banco e catálogo

```bash
npx prisma migrate dev
npm run db:generate
npm run db:seed
```

O seed é idempotente e sincroniza **apenas** os quatro sistemas oficiais do
catálogo em `src/lib/products.ts`. Ele não cria clientes, assinaturas, leads,
chamados nem usuários fictícios.

O acesso ao `/bc-core` é configurado por CPF e senha no ambiente:

```env
ADMIN_NAME="Administrador BCTech"
# Exemplo válido — substitua pelo CPF real do administrador.
ADMIN_CPF="123.456.789-09"
ADMIN_PASSWORD="uma-senha-com-pelo-menos-12-caracteres"
```

`ADMIN_CPF` aceita 11 dígitos limpos ou o formato `000.000.000-00`, mas os
dígitos verificadores precisam ser válidos. `ADMIN_PASSWORD` deve ter pelo menos
12 caracteres. As credenciais são comparadas em tempo constante com
`timingSafeEqual`; não existe usuário administrador criado pelo seed. Mantenha
as duas variáveis configuradas no ambiente de produção.

## Execução

```bash
npm run dev        # http://localhost:3000
npm run build      # build de produção
npm run start      # servidor de produção
npm run lint       # ESLint
npm run typecheck  # TypeScript sem emitir arquivos
```

O painel fica em **http://localhost:3000/bc-core** e o login em
**http://localhost:3000/bc-core/acesso**. O login exige:

- `AUTH_SECRET` com pelo menos 32 caracteres;
- `ADMIN_CPF` válido, com 11 dígitos limpos ou no formato `000.000.000-00`;
- `ADMIN_PASSWORD` com pelo menos 12 caracteres.

O `DATABASE_URL` continua necessário para carregar e alterar os dados do painel,
mas a conferência das credenciais administrativas não consulta o banco.

As páginas públicas ficam em `/`, `/sistemas/[slug]` e `/acesso`.

## Variáveis de ambiente

| Variável | Escopo | Obrigatória | Descrição |
| --- | --- | --- | --- |
| `DATABASE_URL` | servidor | sim | Connection string PostgreSQL usada pelo Prisma |
| `NEXT_PUBLIC_SITE_URL` | público | recomendada | URL final do site para canonical, sitemap e Open Graph. Fallback: `http://localhost:3000` |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | público | opcional | WhatsApp comercial com DDI + DDD + número, somente dígitos. Padrão: `5511925191453` |
| `AUTH_SECRET` | servidor | sim (admin) | Segredo HMAC da sessão, mínimo 32 caracteres |
| `BCTECH_SYNC_SECRET` | servidor | sim (integração) | Segredo compartilhado com o Atos Office para o webhook `/api/webhooks/sync-client` |
| `ADMIN_NAME` | servidor | não | Nome exibido no painel para o administrador |
| `ADMIN_CPF` | servidor | sim (admin) | CPF do administrador, com 11 dígitos ou no formato `000.000.000-00` |
| `ADMIN_PASSWORD` | servidor | sim (admin) | Senha do administrador (mínimo 12 caracteres) |

Para o formulário de leads, configure:

```env
# Enquanto o domínio não estiver registrado, use o fallback local.
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
NEXT_PUBLIC_WHATSAPP_NUMBER="5511925191453"
```

O WhatsApp oficial da BCTech é **(11) 92519-1453**. Quando
`NEXT_PUBLIC_WHATSAPP_NUMBER` não é informado, esse número é usado como padrão.
Sem número válido, o lead é salvo no PostgreSQL, mas não há redirecionamento.
Os canais oficiais são: `contato@britoscode.tech` (geral e comercial),
`suporte@britoscode.tech` (suporte técnico), `privacidade@britoscode.tech`
(privacidade e DPO) e `operacional@britoscode.tech` (operacional e integrações).

Para receber cadastros e assinaturas do Atos Office, configure
`BCTECH_SYNC_SECRET` com o mesmo valor usado no Atos Office e consulte
[`INTEGRACAO-ATOSOFFICE.md`](./INTEGRACAO-ATOSOFFICE.md).

Não há mais variáveis do Supabase, `CRON_SECRET` ou sandboxes.

## Git

- Remoto: `origin` → https://github.com/JosemarBritoDev/BCTech.git
- Branch principal: `main`
- `docs/` é versionado; `node_modules/`, `.next/`, `.env` e `src/generated/` não
  são.

# Integração Atos Office → BCTech

Este guia liga os cadastros e as assinaturas do **Atos Office**
(https://atosoffice.com) ao backoffice do **BCTech**. O fluxo é unidirecional:
o Atos Office envia os eventos para o BCTech por HTTPS; o BCTech grava o cliente
e a assinatura no PostgreSQL.

```text
Atos Office (https://atosoffice.com)
   │  POST /api/webhooks/sync-client
   │  Authorization: Bearer <BCTECH_SYNC_SECRET>
   ▼
BCTech (Next.js / Vercel)
   │  valida o segredo e o payload com Zod
   ▼
PostgreSQL (Client + Subscription)
```

O endpoint é **idempotente**. O mesmo evento pode ser reenviado sem duplicar o
cliente nem a assinatura.

## 1. Configurar o segredo compartilhado

Gere um segredo forte uma única vez:

```bash
openssl rand -base64 48
```

Use **exatamente o mesmo valor** nos dois projetos.

### No BCTech (Vercel)

1. Abra o projeto do BCTech na Vercel.
2. Acesse **Settings → Environment Variables**.
3. Crie `BCTECH_SYNC_SECRET` com o valor gerado.
4. Marque os ambientes **Production**, **Preview** e **Development**.
5. Faça um novo deploy para a variável entrar em vigor.

Para desenvolvimento local, preencha o `.env` do BCTech:

```env
BCTECH_SYNC_SECRET="o-mesmo-segredo-usado-no-atos-office"
```

O endpoint fica em:

```text
POST https://<dominio-do-bctech>/api/webhooks/sync-client
```

### No Atos Office

Configure as variáveis **no servidor** do Atos Office (Vercel, Railway, VPS ou
qualquer plataforma usada no deploy):

```env
BCTECH_API_URL="https://<dominio-do-bctech>"
BCTECH_SYNC_SECRET="o-mesmo-segredo-usado-no-bctech"
```

Regras importantes:

- A variável **não** pode ter prefixo `NEXT_PUBLIC_`; o segredo é privado.
- Nunca coloque o segredo no código, no navegador ou em repositório.
- `BCTECH_API_URL` deve apontar para a URL pública do BCTech, sem barra no final.

Teste rápido com `curl`:

```bash
curl -X POST "https://<dominio-do-bctech>/api/webhooks/sync-client" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $BCTECH_SYNC_SECRET" \
  -d '{
    "event": "client.registered",
    "productSlug": "atos-office",
    "client": {
      "name": "Igreja Nova Vida",
      "email": "contato@igrejanovavida.com.br",
      "phone": "(11) 99999-9999",
      "document": "31.222.333/0001-44",
      "externalId": "igreja_nova_vida"
    },
    "subscription": {
      "planName": "Trial",
      "status": "TRIAL",
      "amount": 0,
      "billingCycle": "MONTHLY"
    }
  }'
```

Resposta esperada:

```json
{
  "ok": true,
  "clientId": "cm...",
  "subscriptionId": "cm..."
}
```

## 2. Contrato do endpoint

| Item | Valor |
| --- | --- |
| Método | `POST` |
| Rota | `/api/webhooks/sync-client` |
| Autenticação | `Authorization: Bearer <BCTECH_SYNC_SECRET>` |
| Sucesso | `200` com `{ ok: true, clientId, subscriptionId }` |
| Segredo ausente/inválido | `401` |
| JSON/payload inválido | `400` |
| Produto não encontrado | `404` |
| Conflito de documento/e-mail/externalId | `409` |
| Falha interna | `500` |

### Corpo aceito

```json
{
  "event": "client.registered",
  "productSlug": "atos-office",
  "client": {
    "name": "Igreja Nova Vida",
    "email": "contato@igrejanovavida.com.br",
    "phone": "(11) 99999-9999",
    "document": "31.222.333/0001-44",
    "externalId": "igreja_nova_vida"
  },
  "subscription": {
    "planName": "Igreja",
    "status": "ACTIVE",
    "amount": 299,
    "billingCycle": "MONTHLY",
    "nextBillingDate": "2027-01-10"
  }
}
```

Campos:

| Campo | Obrigatório | Regra |
| --- | --- | --- |
| `event` | sim | `client.registered`, `subscription.activated`, `subscription.overdue` ou `subscription.canceled` |
| `productSlug` | sim | Use `atos-office` |
| `client.name` | sim | 2 a 160 caracteres |
| `client.email` | sim | E-mail válido; é normalizado para minúsculas |
| `client.phone` | não | Até 40 caracteres |
| `client.document` | não | Até 32 caracteres; CPF/CNPJ |
| `client.externalId` | não | ID da igreja no Atos Office; até 120 caracteres |
| `subscription.planName` | não | Nome do plano |
| `subscription.status` | não | `TRIAL`, `ACTIVE`, `PAST_DUE` ou `CANCELED` |
| `subscription.amount` | não | Número maior ou igual a zero |
| `subscription.billingCycle` | não | `MONTHLY` ou `YEARLY` |
| `subscription.nextBillingDate` | não | `YYYY-MM-DD` ou data/hora ISO |

### Como o BCTech resolve cada evento

| Evento | Cliente | Status da assinatura |
| --- | --- | --- |
| `client.registered` | Cria ou atualiza | `TRIAL` (ou o `subscription.status` enviado); valor padrão `0` |
| `subscription.activated` | Cria ou atualiza | `ACTIVE` |
| `subscription.overdue` | Cria ou atualiza | `PAST_DUE` |
| `subscription.canceled` | Cria ou atualiza | `CANCELED` |

O cliente é localizado por `document` (quando enviado), depois por `externalId`
e, por fim, por `email`. A assinatura é localizada pela combinação
**cliente + produto**, portanto reenviar o evento atualiza o mesmo registro.

## 3. Código no Atos Office (copiar e colar)

Crie o arquivo `src/lib/bctech-sync.ts` no projeto do Atos Office. O helper usa
somente `fetch` nativo e variáveis de ambiente do servidor.

```ts
// src/lib/bctech-sync.ts

export type BctechEvent =
  | "client.registered"
  | "subscription.activated"
  | "subscription.overdue"
  | "subscription.canceled";

export type BctechSubscriptionStatus =
  | "TRIAL"
  | "ACTIVE"
  | "PAST_DUE"
  | "CANCELED";

export type BctechClientInput = {
  name: string;
  email: string;
  phone?: string;
  document?: string;
  externalId?: string;
};

export type BctechSubscriptionInput = {
  planName?: string;
  status?: BctechSubscriptionStatus;
  amount?: number;
  billingCycle?: "MONTHLY" | "YEARLY";
  nextBillingDate?: string;
};

type BctechSyncResponse = {
  ok: true;
  clientId: string;
  subscriptionId: string;
};

type BctechErrorResponse = {
  ok?: false;
  error?: string;
};

export async function syncWithBctech(
  event: BctechEvent,
  client: BctechClientInput,
  subscription?: BctechSubscriptionInput,
): Promise<BctechSyncResponse> {
  const apiUrl = process.env.BCTECH_API_URL?.replace(/\/+$/, "");
  const secret = process.env.BCTECH_SYNC_SECRET;

  if (!apiUrl) {
    throw new Error("BCTECH_API_URL não configurada no Atos Office.");
  }

  if (!secret) {
    throw new Error("BCTECH_SYNC_SECRET não configurada no Atos Office.");
  }

  const response = await fetch(`${apiUrl}/api/webhooks/sync-client`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${secret}`,
    },
    body: JSON.stringify({
      event,
      productSlug: "atos-office",
      client,
      subscription,
    }),
    cache: "no-store",
  });

  const data = (await response.json().catch(() => null)) as
    | BctechSyncResponse
    | BctechErrorResponse
    | null;

  if (!response.ok || !data || data.ok !== true) {
    const message =
      data && "error" in data && data.error
        ? data.error
        : `HTTP ${response.status}`;

    throw new Error(`Falha ao sincronizar com a BCTech: ${message}`);
  }

  return data;
}

export type AtosChurch = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  document?: string;
};

export type AtosPayment = {
  planName: string;
  amount: number;
  billingCycle: "MONTHLY" | "YEARLY";
  nextBillingDate: string;
};

function toBctechClient(church: AtosChurch): BctechClientInput {
  return {
    name: church.name,
    email: church.email,
    phone: church.phone,
    document: church.document,
    externalId: church.id,
  };
}

export async function registerChurchWithBctech(church: AtosChurch) {
  return syncWithBctech("client.registered", toBctechClient(church), {
    planName: "Trial",
    status: "TRIAL",
    amount: 0,
    billingCycle: "MONTHLY",
  });
}

export async function confirmBctechPayment(
  church: AtosChurch,
  payment: AtosPayment,
) {
  return syncWithBctech("subscription.activated", toBctechClient(church), {
    planName: payment.planName,
    status: "ACTIVE",
    amount: payment.amount,
    billingCycle: payment.billingCycle,
    nextBillingDate: payment.nextBillingDate,
  });
}

export async function markBctechSubscriptionOverdue(
  church: AtosChurch,
  payment: AtosPayment,
) {
  return syncWithBctech("subscription.overdue", toBctechClient(church), {
    planName: payment.planName,
    status: "PAST_DUE",
    amount: payment.amount,
    billingCycle: payment.billingCycle,
    nextBillingDate: payment.nextBillingDate,
  });
}

export async function cancelBctechSubscription(
  church: AtosChurch,
  payment: AtosPayment,
) {
  return syncWithBctech("subscription.canceled", toBctechClient(church), {
    planName: payment.planName,
    status: "CANCELED",
    amount: payment.amount,
    billingCycle: payment.billingCycle,
    nextBillingDate: payment.nextBillingDate,
  });
}
```

### 3.1. No cadastro da igreja

Chame **depois** de confirmar a gravação da igreja no banco do Atos Office.
Assim, mesmo se a sincronização falhar, o cadastro local não é perdido.

```ts
import { registerChurchWithBctech } from "@/lib/bctech-sync";

const church = await prisma.church.create({
  data: {
    name: form.name,
    email: form.email,
    phone: form.phone,
    document: form.document,
  },
});

try {
  await registerChurchWithBctech({
    id: church.id,
    name: church.name,
    email: church.email,
    phone: church.phone ?? undefined,
    document: church.document ?? undefined,
  });
} catch (error) {
  // O cadastro local já está salvo. Registre o erro e permita reenvio.
  console.error("Falha ao enviar cadastro para o BCTech:", error);
}
```

### 3.2. Na confirmação do pagamento

Chame após o pagamento ser confirmado e a assinatura local ser atualizada.

```ts
import { confirmBctechPayment } from "@/lib/bctech-sync";

await confirmBctechPayment(
  {
    id: church.id,
    name: church.name,
    email: church.email,
    phone: church.phone ?? undefined,
    document: church.document ?? undefined,
  },
  {
    planName: subscription.planName,
    amount: Number(payment.amount),
    billingCycle: subscription.billingCycle,
    nextBillingDate: payment.nextBillingDate.toISOString().slice(0, 10),
  },
);
```

### 3.3. Inadimplência e cancelamento

Use os mesmos dados da igreja e da assinatura:

```ts
import {
  cancelBctechSubscription,
  markBctechSubscriptionOverdue,
} from "@/lib/bctech-sync";

const churchInput = {
  id: church.id,
  name: church.name,
  email: church.email,
  phone: church.phone ?? undefined,
  document: church.document ?? undefined,
};

const paymentInput = {
  planName: subscription.planName,
  amount: Number(payment.amount),
  billingCycle: subscription.billingCycle,
  nextBillingDate: payment.nextBillingDate.toISOString().slice(0, 10),
};

await markBctechSubscriptionOverdue(churchInput, paymentInput);
await cancelBctechSubscription(churchInput, paymentInput);
```

## 4. Boas práticas de operação

- Envie o evento somente **após** a transação local ser concluída.
- Em caso de falha de rede, registre o erro e reenvie o mesmo evento depois; a
  rota é idempotente.
- Use `externalId` com o ID imutável da igreja no Atos Office. Ele evita
  duplicidade mesmo se o e-mail mudar.
- Não use `NEXT_PUBLIC_` no segredo.
- O BCTech responde `401` quando o segredo está ausente ou diferente. Confira se
  os dois ambientes usam exatamente o mesmo valor e se a Vercel foi redeployada.
- O BCTech responde `404` quando o produto `atos-office` não existe no banco.
  Rode o seed (`npm run db:seed`) no ambiente do BCTech.
- O BCTech responde `409` quando o documento, e-mail ou `externalId` já pertencem
  a outro cliente. Corrija o dado no Atos Office antes de reenviar.

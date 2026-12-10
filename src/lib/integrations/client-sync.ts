import { z } from "zod";

import { Prisma } from "@/generated/prisma/client";
import type { SubscriptionStatus } from "@/generated/prisma/enums";
import { requirePrismaClient } from "@/lib/prisma";

export const SYNC_EVENTS = [
  "client.registered",
  "subscription.activated",
  "subscription.overdue",
  "subscription.canceled",
] as const;

export const SYNC_SUBSCRIPTION_STATUSES = [
  "TRIAL",
  "ACTIVE",
  "PAST_DUE",
  "CANCELED",
] as const;

export type SyncEvent = (typeof SYNC_EVENTS)[number];
export type SyncSubscriptionStatus =
  (typeof SYNC_SUBSCRIPTION_STATUSES)[number];

function isValidDate(value: string) {
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T12:00:00.000Z`
    : value;

  return !Number.isNaN(new Date(normalized).getTime());
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `O campo deve ter no máximo ${max} caracteres.`)
    .optional();

const clientSchema = z.object({
  name: z
    .string({ error: "O nome do cliente é obrigatório." })
    .trim()
    .min(2, "O nome do cliente deve ter pelo menos 2 caracteres.")
    .max(160, "O nome do cliente deve ter no máximo 160 caracteres."),
  email: z
    .string({ error: "O e-mail do cliente é obrigatório." })
    .trim()
    .max(254, "O e-mail deve ter no máximo 254 caracteres.")
    .email("Informe um e-mail válido.")
    .transform((value) => value.toLowerCase()),
  phone: optionalText(40),
  document: optionalText(32),
  externalId: optionalText(120),
});

const subscriptionSchema = z.object({
  planName: optionalText(120),
  status: z.enum(SYNC_SUBSCRIPTION_STATUSES, {
    error: "Status de assinatura inválido.",
  }).optional(),
  amount: z
    .number({ error: "O valor da assinatura deve ser numérico." })
    .min(0, "O valor da assinatura não pode ser negativo.")
    .max(9_999_999.99, "O valor da assinatura é muito alto.")
    .optional(),
  billingCycle: z
    .enum(["MONTHLY", "YEARLY"], {
      error: "O ciclo de cobrança deve ser MONTHLY ou YEARLY.",
    })
    .optional(),
  nextBillingDate: z
    .string()
    .trim()
    .refine(isValidDate, "Informe uma data de vencimento válida.")
    .optional(),
});

export const clientSyncPayloadSchema = z.object({
  event: z.enum(SYNC_EVENTS, { error: "Evento de sincronização inválido." }),
  productSlug: z
    .string({ error: "O slug do produto é obrigatório." })
    .trim()
    .min(1, "O slug do produto é obrigatório.")
    .max(80, "O slug do produto deve ter no máximo 80 caracteres."),
  client: clientSchema,
  subscription: subscriptionSchema.optional(),
});

export type ClientSyncPayload = z.infer<typeof clientSyncPayloadSchema>;

export type ClientSyncResult = {
  clientId: string;
  subscriptionId: string;
};

export class SyncProductNotFoundError extends Error {
  constructor(productSlug: string) {
    super(`Produto "${productSlug}" não encontrado.`);
    this.name = "SyncProductNotFoundError";
  }
}

export class SyncClientConflictError extends Error {
  constructor() {
    super(
      "Os dados enviados conflitam com outro cliente já cadastrado (documento, e-mail ou externalId).",
    );
    this.name = "SyncClientConflictError";
  }
}

function normalizeOptional(value: string | undefined) {
  const normalized = value?.trim();

  return normalized ? normalized : null;
}

function parseNextBillingDate(value: string) {
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T12:00:00.000Z`
    : value;

  return new Date(normalized);
}

function resolveStatus(
  event: SyncEvent,
  providedStatus: SyncSubscriptionStatus | undefined,
): SubscriptionStatus {
  if (event === "client.registered") {
    return providedStatus ?? "TRIAL";
  }

  switch (event) {
    case "subscription.activated":
      return "ACTIVE";
    case "subscription.overdue":
      return "PAST_DUE";
    case "subscription.canceled":
      return "CANCELED";
  }
}

async function findClient(
  tx: Prisma.TransactionClient,
  identifiers: {
    document: string | null;
    externalId: string | null;
    email: string;
  },
) {
  if (identifiers.document) {
    const client = await tx.client.findUnique({
      where: { document: identifiers.document },
      select: { id: true },
    });

    if (client) {
      return client;
    }
  }

  if (identifiers.externalId) {
    const client = await tx.client.findUnique({
      where: { externalId: identifiers.externalId },
      select: { id: true },
    });

    if (client) {
      return client;
    }
  }

  return tx.client.findUnique({
    where: { email: identifiers.email },
    select: { id: true },
  });
}

/**
 * Sincroniza um cadastro do Atos Office com o backoffice BCTech.
 *
 * A operação é idempotente: localiza o cliente por documento, externalId ou
 * e-mail e faz upsert da assinatura pela chave composta cliente + produto.
 * Assim, o mesmo evento pode ser reenviado sem duplicar registros.
 */
export async function syncClientRegistration(
  payload: ClientSyncPayload,
): Promise<ClientSyncResult> {
  const prisma = requirePrismaClient();

  try {
    return await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { slug: payload.productSlug },
        select: { id: true, name: true },
      });

      if (!product) {
        throw new SyncProductNotFoundError(payload.productSlug);
      }

      const email = payload.client.email.trim().toLowerCase();
      const phone = normalizeOptional(payload.client.phone);
      const document = normalizeOptional(payload.client.document);
      const externalId = normalizeOptional(payload.client.externalId);

      let client = await findClient(tx, { document, externalId, email });

      if (client) {
        const identifiers: Prisma.ClientWhereInput[] = [{ email }];

        if (document) {
          identifiers.push({ document });
        }

        if (externalId) {
          identifiers.push({ externalId });
        }

        const conflict = await tx.client.findFirst({
          where: {
            id: { not: client.id },
            OR: identifiers,
          },
          select: { id: true },
        });

        if (conflict) {
          throw new SyncClientConflictError();
        }

        await tx.client.update({
          where: { id: client.id },
          data: {
            name: payload.client.name.trim(),
            email,
            phone: phone ?? undefined,
            document: document ?? undefined,
            externalId: externalId ?? undefined,
          },
        });
      } else {
        client = await tx.client.create({
          data: {
            name: payload.client.name.trim(),
            email,
            phone,
            document,
            externalId,
          },
          select: { id: true },
        });
      }

      const existingSubscription = await tx.subscription.findUnique({
        where: {
          clientId_productId: {
            clientId: client.id,
            productId: product.id,
          },
        },
        select: {
          planName: true,
          amount: true,
          currentPeriodEnd: true,
          dueDay: true,
        },
      });

      const status = resolveStatus(
        payload.event,
        payload.subscription?.status,
      );
      const planName =
        payload.subscription?.planName?.trim() ||
        existingSubscription?.planName ||
        (payload.event === "client.registered" ? "Trial" : product.name);
      const amount =
        payload.subscription?.amount ??
        existingSubscription?.amount ??
        0;
      const nextBillingDate = payload.subscription?.nextBillingDate
        ? parseNextBillingDate(payload.subscription.nextBillingDate)
        : null;
      const currentPeriodEnd =
        nextBillingDate ?? existingSubscription?.currentPeriodEnd ?? null;
      const dueDay = nextBillingDate
        ? nextBillingDate.getUTCDate()
        : (existingSubscription?.dueDay ?? null);

      const subscription = await tx.subscription.upsert({
        where: {
          clientId_productId: {
            clientId: client.id,
            productId: product.id,
          },
        },
        update: {
          status,
          planName,
          amount,
          currentPeriodEnd,
          dueDay,
        },
        create: {
          clientId: client.id,
          productId: product.id,
          status,
          planName,
          amount,
          currentPeriodEnd,
          dueDay,
        },
        select: { id: true },
      });

      return {
        clientId: client.id,
        subscriptionId: subscription.id,
      };
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new SyncClientConflictError();
    }

    throw error;
  }
}

import { createHash, timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";
import { z } from "zod";

import { Prisma } from "@/generated/prisma/client";
import type { TicketPriority } from "@/generated/prisma/enums";
import { requirePrismaClient } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ticketPayloadSchema = z.object({
  productSlug: z.string().trim().min(1).max(80),
  externalTicketId: z.string().trim().min(1).max(120).optional(),
  category: z.enum(["BUG", "IMPROVEMENT", "FEATURE", "SUPPORT"]),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).default("NORMAL"),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(4_000),
  client: z
    .object({
      externalId: z.string().trim().min(1).max(120).optional(),
      document: z.string().trim().min(1).max(32).optional(),
      email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()).optional(),
      name: z.string().trim().min(2).max(160),
    })
    .refine(
      (client) =>
        Boolean(client.externalId || client.document || client.email),
      { message: "Informe externalId, documento ou e-mail para identificar o cliente." },
    )
    .optional(),
  reporterName: z.string().trim().min(1).max(160).optional(),
  reporterContact: z.string().trim().min(1).max(254).optional(),
  pageUrl: z.string().trim().url().max(2_000).optional(),
  userAgent: z.string().trim().max(1_000).optional(),
});

type TicketPayload = z.infer<typeof ticketPayloadSchema>;

class ClientIdentityConflictError extends Error {
  constructor() {
    super("Os identificadores do cliente apontam para cadastros diferentes.");
    this.name = "ClientIdentityConflictError";
  }
}

function isAuthorized(request: Request): boolean {
  const secret = process.env.BCTECH_WEBHOOK_SECRET;
  const authorization = request.headers.get("authorization");

  if (!secret || !authorization) {
    return false;
  }

  const expected = createHash("sha256")
    .update(`Bearer ${secret}`, "utf8")
    .digest();
  const provided = createHash("sha256").update(authorization, "utf8").digest();

  return timingSafeEqual(expected, provided);
}

function databaseProductSlug(productSlug: string): string {
  const aliases: Record<string, string> = {
    atosoffice: "atos-office",
    bchealth: "britoscode-health",
  };

  return aliases[productSlug] ?? productSlug;
}

function ticketPriority(priority: TicketPayload["priority"]): TicketPriority {
  switch (priority) {
    case "LOW":
      return "LOW";
    case "NORMAL":
      return "MEDIUM";
    case "HIGH":
      return "HIGH";
    case "URGENT":
      return "URGENT";
  }
}

async function findOrCreateClient(
  tx: Prisma.TransactionClient,
  client: TicketPayload["client"],
): Promise<string | null> {
  if (!client) {
    return null;
  }

  const matches = await Promise.all([
    client.externalId
      ? tx.client.findUnique({
          where: { externalId: client.externalId },
          select: { id: true },
        })
      : Promise.resolve(null),
    client.document
      ? tx.client.findUnique({
          where: { document: client.document },
          select: { id: true },
        })
      : Promise.resolve(null),
    client.email
      ? tx.client.findUnique({
          where: { email: client.email },
          select: { id: true },
        })
      : Promise.resolve(null),
  ]);
  const matchingIds = new Set(
    matches
      .map((match) => match?.id)
      .filter((id): id is string => Boolean(id)),
  );
  if (matchingIds.size > 1) {
    throw new ClientIdentityConflictError();
  }
  const existingId = matchingIds.values().next().value;
  if (existingId) {
    return existingId;
  }

  const created = await tx.client.create({
    data: {
      name: client.name,
      externalId: client.externalId,
      document: client.document,
      email: client.email,
    },
    select: { id: true },
  });

  return created.id;
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { ok: false, error: "Não autorizado." },
      { status: 401 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Corpo da requisição deve ser um JSON válido." },
      { status: 400 },
    );
  }

  const parsed = ticketPayloadSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Payload inválido.",
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  const payload = parsed.data;
  const prisma = requirePrismaClient();

  try {
    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { slug: databaseProductSlug(payload.productSlug) },
        select: { id: true },
      });

      if (!product) {
        return null;
      }

      const clientId = await findOrCreateClient(tx, payload.client);
      const priority = ticketPriority(payload.priority);
      const data = {
        productId: product.id,
        title: payload.title,
        description: payload.description,
        category: payload.category,
        priority,
        sourceSystem: payload.productSlug,
        externalTicketId: payload.externalTicketId,
        reporterName: payload.reporterName,
        reporterContact: payload.reporterContact,
        pageUrl: payload.pageUrl,
        userAgent: payload.userAgent,
      };

      if (payload.externalTicketId) {
        const existing = await tx.ticket.findUnique({
          where: {
            sourceSystem_externalTicketId: {
              sourceSystem: payload.productSlug,
              externalTicketId: payload.externalTicketId,
            },
          },
          select: { id: true },
        });
        const ticket = await tx.ticket.upsert({
          where: {
            sourceSystem_externalTicketId: {
              sourceSystem: payload.productSlug,
              externalTicketId: payload.externalTicketId,
            },
          },
          update: { ...data, clientId: clientId ?? undefined },
          create: { ...data, clientId },
          select: { id: true },
        });

        return { id: ticket.id, created: !existing };
      }

      const ticket = await tx.ticket.create({
        data: { ...data, clientId },
        select: { id: true },
      });

      return { id: ticket.id, created: true };
    });

    if (!result) {
      return NextResponse.json(
        { ok: false, error: "Sistema não encontrado." },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { ok: true, ticketId: result.id, created: result.created },
      { status: result.created ? 201 : 200 },
    );
  } catch (error) {
    if (error instanceof ClientIdentityConflictError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 409 },
      );
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { ok: false, error: "Dados do cliente conflitam com outro cadastro." },
        { status: 409 },
      );
    }

    console.error("[webhook] Falha ao sincronizar chamado.", {
      name: error instanceof Error ? error.name : "UnknownError",
      code:
        error instanceof Prisma.PrismaClientKnownRequestError
          ? error.code
          : undefined,
    });
    return NextResponse.json(
      { ok: false, error: "Não foi possível sincronizar o chamado." },
      { status: 500 },
    );
  }
}

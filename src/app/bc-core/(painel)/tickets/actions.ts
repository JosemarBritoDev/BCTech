"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth/session";
import {
  firstValidationError,
  formDataToObject,
  ticketSchema,
} from "@/lib/admin/schemas";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";

export type TicketActionState = {
  error: string | null;
};

async function validateRelations(clientId: string, productId: string) {
  const prisma = requirePrismaClient();
  const [client, product] = await Promise.all([
    prisma.client.findUnique({
      where: { id: clientId },
      select: { id: true },
    }),
    prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    }),
  ]);

  if (!client) {
    return "Cliente não encontrado. Selecione um cliente válido.";
  }

  if (!product) {
    return "Sistema não encontrado. Selecione um sistema válido.";
  }

  return null;
}

export async function createTicketAction(
  _previousState: TicketActionState,
  formData: FormData,
): Promise<TicketActionState> {
  await requireAdmin();

  const parsed = ticketSchema.safeParse(formDataToObject(formData));

  if (!parsed.success) {
    return { error: firstValidationError(parsed.error) };
  }

  try {
    const relationError = await validateRelations(
      parsed.data.clientId,
      parsed.data.productId,
    );

    if (relationError) {
      return { error: relationError };
    }

    const prisma = requirePrismaClient();

    await prisma.ticket.create({
      data: {
        clientId: parsed.data.clientId,
        productId: parsed.data.productId,
        title: parsed.data.title,
        description: parsed.data.description,
        status: parsed.data.status,
        priority: parsed.data.priority,
      },
    });
  } catch (error) {
    logServerError("[admin] Falha ao criar chamado:", error);

    return {
      error:
        "Não foi possível criar o chamado. Verifique os dados e a conexão com o banco.",
    };
  }

  revalidatePath("/bc-core");
  revalidatePath("/bc-core/tickets");

  redirect("/bc-core/tickets?ok=chamado-criado");
}

export async function updateTicketAction(
  _previousState: TicketActionState,
  formData: FormData,
): Promise<TicketActionState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim();
  const parsed = ticketSchema.safeParse(formDataToObject(formData));

  if (!id) {
    return { error: "Chamado inválido para edição." };
  }

  if (!parsed.success) {
    return { error: firstValidationError(parsed.error) };
  }

  try {
    const relationError = await validateRelations(
      parsed.data.clientId,
      parsed.data.productId,
    );

    if (relationError) {
      return { error: relationError };
    }

    const prisma = requirePrismaClient();

    await prisma.ticket.update({
      where: { id },
      data: {
        clientId: parsed.data.clientId,
        productId: parsed.data.productId,
        title: parsed.data.title,
        description: parsed.data.description,
        status: parsed.data.status,
        priority: parsed.data.priority,
      },
    });
  } catch (error) {
    logServerError("[admin] Falha ao atualizar chamado:", error);

    return {
      error:
        "Não foi possível atualizar o chamado. Verifique os dados e a conexão com o banco.",
    };
  }

  revalidatePath("/bc-core");
  revalidatePath("/bc-core/tickets");
  revalidatePath(`/bc-core/tickets/${id}`);

  redirect(`/bc-core/tickets/${id}?ok=chamado-atualizado`);
}

export async function resolveTicketAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim();

  if (!id) {
    redirect(
      `/bc-core/tickets?erro=${encodeURIComponent("Chamado inválido.")}`,
    );
  }

  try {
    const prisma = requirePrismaClient();

    await prisma.ticket.update({
      where: { id },
      data: { status: "RESOLVED" },
    });
  } catch (error) {
    logServerError("[admin] Falha ao resolver chamado:", error);

    redirect(
      `/bc-core/tickets?erro=${encodeURIComponent(
        "Não foi possível marcar o chamado como resolvido.",
      )}`,
    );
  }

  revalidatePath("/bc-core");
  revalidatePath("/bc-core/tickets");
  revalidatePath(`/bc-core/tickets/${id}`);

  redirect("/bc-core/tickets?ok=chamado-resolvido");
}

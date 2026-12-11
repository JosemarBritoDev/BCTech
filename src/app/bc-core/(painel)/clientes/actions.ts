"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth/session";
import {
  clientSchema,
  firstValidationError,
  formDataToObject,
} from "@/lib/admin/schemas";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";

export type ClientActionState = {
  error: string | null;
};

export async function createClientAction(
  _previousState: ClientActionState,
  formData: FormData,
): Promise<ClientActionState> {
  await requireAdmin();

  const parsed = clientSchema.safeParse(formDataToObject(formData));

  if (!parsed.success) {
    return { error: firstValidationError(parsed.error) };
  }

  try {
    const prisma = requirePrismaClient();
    const { name, email, phone, document } = parsed.data;
    const identifiers: { document?: string; email?: string }[] = [];

    if (document) {
      identifiers.push({ document });
    }

    if (email) {
      identifiers.push({ email });
    }

    const existing = await prisma.client.findFirst({
      where: { OR: identifiers },
      select: { id: true, document: true, email: true },
    });

    if (existing) {
      return {
        error:
          document && existing.document === document
            ? "Já existe um cliente com este CPF/CNPJ cadastrado."
            : "Já existe um cliente com este e-mail cadastrado.",
      };
    }

    await prisma.client.create({
      data: {
        name,
        email,
        phone,
        document,
      },
    });
  } catch (error) {
    logServerError("[admin] Falha ao criar cliente:", error);

    return {
      error:
        "Não foi possível criar o cliente. Verifique os dados e a conexão com o banco.",
    };
  }

  revalidatePath("/bc-core");
  revalidatePath("/bc-core/clientes");

  redirect("/bc-core/clientes?ok=cliente-criado");
}

export async function updateClientAction(
  _previousState: ClientActionState,
  formData: FormData,
): Promise<ClientActionState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim();
  const parsed = clientSchema.safeParse(formDataToObject(formData));

  if (!id) {
    return { error: "Cliente inválido para edição." };
  }

  if (!parsed.success) {
    return { error: firstValidationError(parsed.error) };
  }

  try {
    const prisma = requirePrismaClient();
    const current = await prisma.client.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!current) {
      return { error: "Cliente não encontrado. Ele pode ter sido removido." };
    }

    const { name, email, phone, document } = parsed.data;
    const identifiers: { document?: string; email?: string }[] = [];

    if (document) {
      identifiers.push({ document });
    }

    if (email) {
      identifiers.push({ email });
    }

    const conflict = await prisma.client.findFirst({
      where: {
        id: { not: id },
        OR: identifiers,
      },
      select: { id: true, document: true, email: true },
    });

    if (conflict) {
      return {
        error:
          document && conflict.document === document
            ? "Já existe outro cliente com este CPF/CNPJ cadastrado."
            : "Já existe outro cliente com este e-mail cadastrado.",
      };
    }

    await prisma.client.update({
      where: { id },
      data: {
        name,
        email,
        phone,
        document,
      },
    });
  } catch (error) {
    logServerError("[admin] Falha ao atualizar cliente:", error);

    return {
      error:
        "Não foi possível atualizar o cliente. Verifique os dados e a conexão com o banco.",
    };
  }

  revalidatePath("/bc-core");
  revalidatePath("/bc-core/clientes");
  revalidatePath(`/bc-core/clientes/${id}`);

  redirect(`/bc-core/clientes/${id}?ok=cliente-atualizado`);
}

export async function setClientArchivedAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim();
  const nextArchived = formData.get("nextArchived") === "true";

  if (!id) {
    redirect(
      `/bc-core/clientes?erro=${encodeURIComponent("Cliente inválido.")}`,
    );
  }

  try {
    const prisma = requirePrismaClient();

    await prisma.client.update({
      where: { id },
      data: { archived: nextArchived },
    });
  } catch (error) {
    logServerError("[admin] Falha ao alterar arquivamento do cliente:", error);

    redirect(
      `/bc-core/clientes?erro=${encodeURIComponent(
        "Não foi possível alterar o arquivamento do cliente.",
      )}`,
    );
  }

  revalidatePath("/bc-core");
  revalidatePath("/bc-core/clientes");
  revalidatePath(`/bc-core/clientes/${id}`);

  redirect(
    nextArchived
      ? "/bc-core/clientes?ok=cliente-arquivado"
      : "/bc-core/clientes?ok=cliente-restaurado",
  );
}

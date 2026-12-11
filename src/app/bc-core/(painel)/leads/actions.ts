"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth/session";
import { requirePrismaClient } from "@/lib/prisma";
import {
  firstValidationError,
  formDataToObject,
  leadUpdateSchema,
} from "@/lib/admin/schemas";
import { logServerError } from "@/lib/security/log";

export type LeadActionState = {
  error: string | null;
};

export async function updateLeadAction(
  _previousState: LeadActionState,
  formData: FormData,
): Promise<LeadActionState> {
  await requireAdmin();

  const parsed = leadUpdateSchema.safeParse(formDataToObject(formData));

  if (!parsed.success) {
    return { error: firstValidationError(parsed.error) };
  }

  try {
    const prisma = requirePrismaClient();

    await prisma.lead.update({
      where: { id: parsed.data.id },
      data: {
        status: parsed.data.status,
        internalNotes: parsed.data.internalNotes,
      },
    });
  } catch (error) {
    logServerError("[admin] Falha ao atualizar lead:", error);

    return {
      error:
        "Não foi possível atualizar o lead. Verifique a conexão com o banco e tente novamente.",
    };
  }

  revalidatePath("/bc-core");
  revalidatePath("/bc-core/leads");
  revalidatePath(`/bc-core/leads/${parsed.data.id}`);

  redirect(`/bc-core/leads/${parsed.data.id}?ok=lead-atualizado`);
}

export async function deleteLeadAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim();

  if (!id) {
    redirect(
      `/bc-core/leads?erro=${encodeURIComponent("Lead inválido para exclusão.")}`,
    );
  }

  try {
    const prisma = requirePrismaClient();

    await prisma.lead.delete({ where: { id } });
  } catch (error) {
    logServerError("[admin] Falha ao excluir lead:", error);

    redirect(
      `/bc-core/leads?erro=${encodeURIComponent(
        "Não foi possível excluir o lead. Ele pode já ter sido removido.",
      )}`,
    );
  }

  revalidatePath("/bc-core");
  revalidatePath("/bc-core/leads");

  redirect("/bc-core/leads?ok=lead-excluido");
}

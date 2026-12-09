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
    console.error("[admin] Falha ao atualizar lead:", error);

    return {
      error:
        "Não foi possível atualizar o lead. Verifique a conexão com o banco e tente novamente.",
    };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/leads");
  revalidatePath(`/admin/leads/${parsed.data.id}`);

  redirect(`/admin/leads/${parsed.data.id}?ok=lead-atualizado`);
}

export async function deleteLeadAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim();

  if (!id) {
    redirect(
      `/admin/leads?erro=${encodeURIComponent("Lead inválido para exclusão.")}`,
    );
  }

  try {
    const prisma = requirePrismaClient();

    await prisma.lead.delete({ where: { id } });
  } catch (error) {
    console.error("[admin] Falha ao excluir lead:", error);

    redirect(
      `/admin/leads?erro=${encodeURIComponent(
        "Não foi possível excluir o lead. Ele pode já ter sido removido.",
      )}`,
    );
  }

  revalidatePath("/admin");
  revalidatePath("/admin/leads");

  redirect("/admin/leads?ok=lead-excluido");
}

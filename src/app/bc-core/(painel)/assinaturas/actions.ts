"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth/session";
import {
  firstValidationError,
  formDataToObject,
  parseDateOnly,
  subscriptionQuickUpdateSchema,
  subscriptionSchema,
} from "@/lib/admin/schemas";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";

export type SubscriptionActionState = {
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

export async function createSubscriptionAction(
  _previousState: SubscriptionActionState,
  formData: FormData,
): Promise<SubscriptionActionState> {
  await requireAdmin();

  const parsed = subscriptionSchema.safeParse(formDataToObject(formData));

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

    await prisma.subscription.create({
      data: {
        clientId: parsed.data.clientId,
        productId: parsed.data.productId,
        planName: parsed.data.planName,
        amount: parsed.data.amount,
        status: parsed.data.status,
        currentPeriodEnd: parseDateOnly(parsed.data.currentPeriodEnd),
        dueDay: parsed.data.dueDay,
        asaasCustomerId: parsed.data.asaasCustomerId,
        asaasSubscriptionId: parsed.data.asaasSubscriptionId,
      },
    });
  } catch (error) {
    logServerError("[admin] Falha ao criar assinatura:", error);

    return {
      error:
        "Não foi possível criar a assinatura. Verifique os dados e a conexão com o banco.",
    };
  }

  revalidatePath("/bc-core");
  revalidatePath("/bc-core/assinaturas");

  redirect("/bc-core/assinaturas?ok=assinatura-criada");
}

export async function updateSubscriptionAction(
  _previousState: SubscriptionActionState,
  formData: FormData,
): Promise<SubscriptionActionState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim();
  const parsed = subscriptionSchema.safeParse(formDataToObject(formData));

  if (!id) {
    return { error: "Assinatura inválida para edição." };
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

    await prisma.subscription.update({
      where: { id },
      data: {
        clientId: parsed.data.clientId,
        productId: parsed.data.productId,
        planName: parsed.data.planName,
        amount: parsed.data.amount,
        status: parsed.data.status,
        currentPeriodEnd: parseDateOnly(parsed.data.currentPeriodEnd),
        dueDay: parsed.data.dueDay,
        asaasCustomerId: parsed.data.asaasCustomerId,
        asaasSubscriptionId: parsed.data.asaasSubscriptionId,
      },
    });
  } catch (error) {
    logServerError("[admin] Falha ao atualizar assinatura:", error);

    return {
      error:
        "Não foi possível atualizar a assinatura. Verifique os dados e a conexão com o banco.",
    };
  }

  revalidatePath("/bc-core");
  revalidatePath("/bc-core/assinaturas");
  revalidatePath(`/bc-core/assinaturas/${id}`);

  redirect(`/bc-core/assinaturas/${id}?ok=assinatura-atualizada`);
}

export async function quickUpdateSubscriptionAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();

  const parsed = subscriptionQuickUpdateSchema.safeParse(
    formDataToObject(formData),
  );

  if (!parsed.success) {
    redirect(
      `/bc-core/assinaturas?erro=${encodeURIComponent(
        firstValidationError(parsed.error),
      )}`,
    );
  }

  try {
    const prisma = requirePrismaClient();

    await prisma.subscription.update({
      where: { id: parsed.data.id },
      data: {
        status: parsed.data.status,
        dueDay: parsed.data.dueDay,
      },
    });
  } catch (error) {
    logServerError("[admin] Falha ao atualizar status da assinatura:", error);

    redirect(
      `/bc-core/assinaturas?erro=${encodeURIComponent(
        "Não foi possível atualizar o status da assinatura.",
      )}`,
    );
  }

  revalidatePath("/bc-core");
  revalidatePath("/bc-core/assinaturas");
  revalidatePath(`/bc-core/assinaturas/${parsed.data.id}`);

  redirect("/bc-core/assinaturas?ok=assinatura-status");
}

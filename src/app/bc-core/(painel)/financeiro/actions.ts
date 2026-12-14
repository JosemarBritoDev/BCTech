"use server";

import { revalidatePath } from "next/cache";

import { Prisma } from "@/generated/prisma/client";
import {
  financialEntryCreateSchema,
  financialEntryDeleteSchema,
  financialEntryUpdateSchema,
} from "@/lib/admin/office-schemas";
import { firstValidationError, formDataToObject } from "@/lib/admin/schemas";
import { requireAdmin } from "@/lib/auth/session";
import { requirePrismaClient } from "@/lib/prisma";

const FINANCEIRO_PATH = "/bc-core/financeiro";

function occurredAtToDate(value: string): Date {
  return new Date(`${value.trim()}T12:00:00.000Z`);
}

function normalize(formData: FormData) {
  const input = formDataToObject(formData);
  const kind = String(input.kind ?? "");

  return {
    ...input,
    systemSlug: kind === "COST_SYSTEM" ? input.systemSlug : "",
  };
}

export async function criarFinancialEntryAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();
  const parsed = financialEntryCreateSchema.safeParse(normalize(formData));

  if (!parsed.success) {
    throw new Error(firstValidationError(parsed.error));
  }

  const { amount, occurredAt, ...rest } = parsed.data;

  await requirePrismaClient().financialEntry.create({
    data: {
      ...rest,
      amount: new Prisma.Decimal(amount),
      occurredAt: occurredAtToDate(occurredAt),
    },
  });

  revalidatePath(FINANCEIRO_PATH);
}

export async function atualizarFinancialEntryAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();
  const parsed = financialEntryUpdateSchema.safeParse(normalize(formData));

  if (!parsed.success) {
    throw new Error(firstValidationError(parsed.error));
  }

  const { id, amount, occurredAt, ...rest } = parsed.data;

  await requirePrismaClient().financialEntry.update({
    where: { id },
    data: {
      ...rest,
      amount: new Prisma.Decimal(amount),
      occurredAt: occurredAtToDate(occurredAt),
    },
  });

  revalidatePath(FINANCEIRO_PATH);
}

export async function excluirFinancialEntryAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();
  const parsed = financialEntryDeleteSchema.safeParse(
    formDataToObject(formData),
  );

  if (!parsed.success) {
    throw new Error(firstValidationError(parsed.error));
  }

  await requirePrismaClient().financialEntry.delete({
    where: { id: parsed.data.id },
  });

  revalidatePath(FINANCEIRO_PATH);
}

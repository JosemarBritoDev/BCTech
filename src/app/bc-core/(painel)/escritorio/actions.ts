"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth/session";
import type { OfficeSystemSlug } from "@/generated/prisma/enums";
import {
  demoCredentialCreateSchema,
  demoCredentialDeleteSchema,
  demoCredentialUpdateSchema,
  messageTemplateCreateSchema,
  officeIdSchema,
  officeImplementationCreateSchema,
  officeImplementationUpdateSchema,
  officeNoteCreateSchema,
  officeTaskCreateSchema,
  officeTaskUpdateSchema,
  quickShortcutCreateSchema,
  quickShortcutUpdateSchema,
  roadmapItemCreateSchema,
  roadmapItemStatusUpdateSchema,
} from "@/lib/admin/office-schemas";
import { firstValidationError, formDataToObject } from "@/lib/admin/schemas";
import { requirePrismaClient } from "@/lib/prisma";

const OFFICE_PATH = "/bc-core/escritorio";

function parsed<T>(
  schema: z.ZodType<T>,
  input: unknown,
): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new Error(firstValidationError(result.error));
  }
  return result.data;
}

function formId(formData: FormData): string {
  return parsed(officeIdSchema, String(formData.get("id") ?? ""));
}

function revalidateOffice() {
  revalidatePath(OFFICE_PATH);
  revalidatePath("/bc-core");
}

export async function createOfficeTaskAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const input = parsed(officeTaskCreateSchema, formDataToObject(formData));
  await requirePrismaClient().officeTask.create({ data: input });
  revalidateOffice();
}

export async function updateOfficeTaskAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const input = parsed(officeTaskUpdateSchema, formDataToObject(formData));
  await requirePrismaClient().officeTask.update({
    where: { id: input.id },
    data: {
      title: input.title,
      priority: input.priority,
      category: input.category,
      systemSlug: input.systemSlug,
    },
  });
  revalidateOffice();
}

export async function toggleOfficeTaskAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = formId(formData);
  const prisma = requirePrismaClient();
  const task = await prisma.officeTask.findUnique({
    where: { id },
    select: { completed: true },
  });
  if (!task) throw new Error("Tarefa não encontrada.");
  await prisma.officeTask.update({
    where: { id },
    data: { completed: !task.completed },
  });
  revalidateOffice();
}

export async function deleteOfficeTaskAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await requirePrismaClient().officeTask.delete({ where: { id: formId(formData) } });
  revalidateOffice();
}

export async function createOfficeNoteAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const input = parsed(officeNoteCreateSchema, formDataToObject(formData));
  await requirePrismaClient().officeNote.create({ data: input });
  revalidateOffice();
}

export async function updateOfficeNoteAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = formId(formData);
  const input = parsed(officeNoteCreateSchema, formDataToObject(formData));
  await requirePrismaClient().officeNote.update({ where: { id }, data: input });
  revalidateOffice();
}

export async function toggleOfficeNoteFieldAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = formId(formData);
  const field = String(formData.get("field") ?? "");
  const prisma = requirePrismaClient();
  const note = await prisma.officeNote.findUnique({
    where: { id },
    select: { pinned: true, archived: true },
  });
  if (!note || (field !== "pinned" && field !== "archived")) {
    throw new Error("Nota ou ação inválida.");
  }
  await prisma.officeNote.update({
    where: { id },
    data: field === "pinned" ? { pinned: !note.pinned } : { archived: !note.archived },
  });
  revalidateOffice();
}

export async function deleteOfficeNoteAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await requirePrismaClient().officeNote.delete({ where: { id: formId(formData) } });
  revalidateOffice();
}

export async function createDemoCredentialAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const input = parsed(demoCredentialCreateSchema, formDataToObject(formData));
  await requirePrismaClient().demoCredential.create({ data: input });
  revalidateOffice();
}

export async function updateDemoCredentialAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const input = parsed(demoCredentialUpdateSchema, formDataToObject(formData));
  const { id, secretValue, ...data } = input;
  await requirePrismaClient().demoCredential.update({
    where: { id },
    data: secretValue ? { ...data, secretValue } : data,
  });
  revalidateOffice();
}

export async function deleteDemoCredentialAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const input = parsed(demoCredentialDeleteSchema, formDataToObject(formData));
  await requirePrismaClient().demoCredential.delete({ where: { id: input.id } });
  revalidateOffice();
}

export async function createMessageTemplateAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const input = parsed(messageTemplateCreateSchema, formDataToObject(formData));
  await requirePrismaClient().messageTemplate.create({ data: input });
  revalidateOffice();
}

export async function createQuickShortcutAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const input = parsed(quickShortcutCreateSchema, formDataToObject(formData));
  await requirePrismaClient().quickShortcut.create({ data: input });
  revalidateOffice();
}

export async function updateQuickShortcutAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const input = parsed(quickShortcutUpdateSchema, formDataToObject(formData));
  await requirePrismaClient().quickShortcut.update({
    where: { id: input.id },
    data: { name: input.name, url: input.url, group: input.group },
  });
  revalidateOffice();
}

export async function deleteQuickShortcutAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await requirePrismaClient().quickShortcut.delete({ where: { id: formId(formData) } });
  revalidateOffice();
}

export async function createOfficeImplementationAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const input = parsed(officeImplementationCreateSchema, formDataToObject(formData));
  const toDate = (v: string | null | undefined) =>
    v && v.trim() ? new Date(`${v.trim()}T12:00:00.000Z`) : null;
  await requirePrismaClient().officeImplementation.create({
    data: {
      title: input.title,
      description: input.description,
      systemSlug: input.systemSlug,
      status: input.status,
      startedAt: toDate(input.startedAt),
      finishedAt: toDate(input.finishedAt),
    },
  });
  revalidateOffice();
}

export async function updateOfficeImplementationAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const input = parsed(officeImplementationUpdateSchema, formDataToObject(formData));
  const { id, startedAt, finishedAt, ...rest } = input;
  const toDate = (v: string | null | undefined) =>
    v && v.trim() ? new Date(`${v.trim()}T12:00:00.000Z`) : null;
  await requirePrismaClient().officeImplementation.update({
    where: { id },
    data: {
      ...rest,
      startedAt: toDate(startedAt),
      finishedAt: toDate(finishedAt),
    },
  });
  revalidateOffice();
}

export async function deleteOfficeImplementationAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await requirePrismaClient().officeImplementation.delete({
    where: { id: formId(formData) },
  });
  revalidateOffice();
}

export async function createRoadmapItemAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const input = parsed(roadmapItemCreateSchema, formDataToObject(formData));
  await requirePrismaClient().roadmapItem.create({ data: input });
  revalidateOffice();
}

export async function updateRoadmapStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const input = parsed(roadmapItemStatusUpdateSchema, formDataToObject(formData));
  await requirePrismaClient().roadmapItem.update({
    where: { id: input.id },
    data: { status: input.status },
  });
  revalidateOffice();
}

export async function promoteTicketToRoadmapAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = formId(formData);
  const prisma = requirePrismaClient();
  const ticket = await prisma.ticket.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      description: true,
      sourceSystem: true,
      pageUrl: true,
      reporterName: true,
      product: { select: { slug: true, name: true } },
    },
  });
  if (!ticket) throw new Error("Chamado não encontrado.");

  const rawSlug = ticket.sourceSystem?.trim() || ticket.product.slug;
  const systemSlug: OfficeSystemSlug =
    rawSlug === "atos-office" || rawSlug === "atosoffice"
      ? "atosoffice"
      : rawSlug === "britoscode-health" || rawSlug === "bchealth"
        ? "bchealth"
        : rawSlug === "bcmodas"
          ? "bcmodas"
          : rawSlug === "matcom"
            ? "matcom"
            : "bctech";
  await prisma.roadmapItem.upsert({
    where: { sourceTicketId: ticket.id },
    update: {},
    create: {
      title: ticket.title,
      systemSlug,
      moduleTag: "Chamado",
      priority: "NORMAL",
      status: "IDEA",
      scopeDescription: [
        ticket.description,
        ticket.pageUrl ? `Página: ${ticket.pageUrl}` : null,
        ticket.reporterName ? `Solicitante: ${ticket.reporterName}` : null,
      ]
        .filter(Boolean)
        .join("\n\n"),
      sourceTicketId: ticket.id,
    },
  });
  revalidateOffice();
  revalidatePath("/bc-core/tickets");
}

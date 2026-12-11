"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth/session";
import {
  monitoredServiceCheckSchema,
  monitoredServiceCreateSchema,
  monitoredServiceUpdateSchema,
} from "@/lib/admin/office-schemas";
import { firstValidationError, formDataToObject } from "@/lib/admin/schemas";
import { requirePrismaClient } from "@/lib/prisma";

const MONITORING_PATH = "/bc-core/monitoramento";

function parseForm<T>(schema: z.ZodType<T>, formData: FormData): T {
  const parsed = schema.safeParse(formDataToObject(formData));
  if (!parsed.success) {
    throw new Error(firstValidationError(parsed.error));
  }
  return parsed.data;
}

function parseId(formData: FormData) {
  const parsed = monitoredServiceCheckSchema.safeParse(
    formDataToObject(formData),
  );
  if (!parsed.success) {
    throw new Error(firstValidationError(parsed.error));
  }
  return parsed.data.id;
}

async function checkService(id: string): Promise<void> {
  const prisma = requirePrismaClient();
  const service = await prisma.monitoredService.findUnique({
    where: { id },
    select: { healthUrl: true, active: true },
  });
  if (!service) throw new Error("Serviço monitorado não encontrado.");

  const checkedAt = new Date();
  if (!service.active || !service.healthUrl) {
    await prisma.monitoredService.update({
      where: { id },
      data: {
        lastStatus: "UNKNOWN",
        lastLatencyMs: null,
        lastCheckedAt: checkedAt,
      },
    });
    return;
  }

  const startedAt = performance.now();
  let status: "ONLINE" | "DEGRADED" | "OFFLINE" = "OFFLINE";
  let latencyMs = 0;

  try {
    const response = await fetch(service.healthUrl, {
      method: "GET",
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(8_000),
      headers: {
        "User-Agent": "BritosCode-HealthCheck/1.0",
        Accept: "application/json,text/html",
      },
    });
    latencyMs = Math.max(0, Math.round(performance.now() - startedAt));
    status =
      response.status >= 500
        ? "OFFLINE"
        : latencyMs >= 2_500
          ? "DEGRADED"
          : "ONLINE";
  } catch {
    latencyMs = Math.max(0, Math.round(performance.now() - startedAt));
  }

  await prisma.monitoredService.update({
    where: { id },
    data: { lastStatus: status, lastLatencyMs: latencyMs, lastCheckedAt: checkedAt },
  });
}

export async function createMonitoredServiceAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();
  const input = parseForm(monitoredServiceCreateSchema, formData);
  await requirePrismaClient().monitoredService.create({ data: input });
  revalidatePath(MONITORING_PATH);
}

export async function updateMonitoredServiceAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();
  const input = parseForm(monitoredServiceUpdateSchema, formData);
  const { id, ...data } = input;
  await requirePrismaClient().monitoredService.update({ where: { id }, data });
  revalidatePath(MONITORING_PATH);
}

export async function toggleMonitoredServiceAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();
  const id = parseId(formData);
  const prisma = requirePrismaClient();
  const service = await prisma.monitoredService.findUnique({
    where: { id },
    select: { active: true },
  });
  if (!service) throw new Error("Serviço monitorado não encontrado.");
  await prisma.monitoredService.update({
    where: { id },
    data: { active: !service.active },
  });
  revalidatePath(MONITORING_PATH);
}

export async function checkMonitoredServiceAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();
  await checkService(parseId(formData));
  revalidatePath(MONITORING_PATH);
}

export async function checkAllMonitoredServicesAction(): Promise<void> {
  await requireAdmin();
  const services = await requirePrismaClient().monitoredService.findMany({
    where: { active: true },
    select: { id: true },
  });
  await Promise.all(services.map((service) => checkService(service.id)));
  revalidatePath(MONITORING_PATH);
}

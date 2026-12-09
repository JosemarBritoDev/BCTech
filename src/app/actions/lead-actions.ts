"use server";

import { redirect } from "next/navigation";

import {
  buildLeadWhatsAppMessage,
  parseLeadFormData,
  type LeadFormState,
} from "@/lib/leads";
import { getProductBySlug } from "@/lib/products";
import { requirePrismaClient } from "@/lib/prisma";
import { whatsappHref } from "@/lib/site";

const databaseError =
  "Não conseguimos registrar seu contato agora. Tente novamente em instantes ou fale com a equipe pelo WhatsApp.";

export async function submitLeadAction(
  _previousState: LeadFormState,
  formData: FormData,
): Promise<LeadFormState> {
  // Campo invisível para bloquear envios automatizados.
  if (String(formData.get("website") ?? "").trim()) {
    return {
      status: "success",
      message: "Contato recebido. A equipe BCTech falará com você em breve.",
      whatsappUrl: null,
    };
  }

  const parsed = parseLeadFormData(formData);

  if (!parsed.ok) {
    return { status: "error", message: parsed.message };
  }

  const lead = parsed.data;
  const product = lead.productSlug ? getProductBySlug(lead.productSlug) : null;

  try {
    const prisma = requirePrismaClient();
    let productId: string | null = null;

    if (product) {
      const productRecord = await prisma.product.findUnique({
        where: { slug: product.slug },
        select: { id: true },
      });

      productId = productRecord?.id ?? null;
    }

    await prisma.lead.create({
      data: {
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        company: lead.company,
        message: lead.message,
        productId,
      },
    });
  } catch (error) {
    console.error("[leads] Falha ao registrar lead no PostgreSQL:", error);

    return { status: "error", message: databaseError };
  }

  const message = buildLeadWhatsAppMessage(lead, product?.name ?? null);
  const whatsappUrl = whatsappHref(message);

  if (whatsappUrl) {
    redirect(whatsappUrl);
  }

  console.warn(
    "[leads] NEXT_PUBLIC_WHATSAPP_NUMBER não configurado: o lead foi salvo, mas o redirecionamento para o WhatsApp não ocorreu.",
  );

  return {
    status: "success",
    message:
      "Contato registrado com sucesso. A equipe BCTech falará com você em breve.",
    whatsappUrl: null,
  };
}

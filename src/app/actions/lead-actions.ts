"use server";

import { redirect } from "next/navigation";

import {
  buildLeadWhatsAppMessage,
  parseLeadFormData,
  type LeadFormState,
} from "@/lib/leads";
import { requirePrismaClient } from "@/lib/prisma";
import { getProductBySlug } from "@/lib/products";
import { whatsappHref } from "@/lib/site";
import { logServerError } from "@/lib/security/log";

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
  let product: { id: string | null; name: string } | null = null;

  try {
    const prisma = requirePrismaClient();

    if (lead.productSlug) {
      const record = await prisma.product.findUnique({
        where: { slug: lead.productSlug },
        select: { id: true, name: true, published: true },
      });

      if (record) {
        if (!record.published) {
          return {
            status: "error",
            message:
              "O sistema selecionado não está disponível. Escolha outra opção ou fale com a equipe.",
          };
        }

        product = { id: record.id, name: record.name };
      } else {
        const editorial = getProductBySlug(lead.productSlug);

        if (!editorial) {
          return {
            status: "error",
            message:
              "O sistema selecionado não está disponível. Escolha outra opção ou fale com a equipe.",
          };
        }

        product = { id: null, name: editorial.name };
      }
    }

    await prisma.lead.create({
      data: {
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        company: lead.company,
        message: lead.message,
        productId: product?.id ?? null,
      },
    });
  } catch (error) {
    logServerError("[leads] Falha ao registrar lead no PostgreSQL:", error);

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

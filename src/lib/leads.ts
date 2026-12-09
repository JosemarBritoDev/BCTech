import { PRODUCT_SLUGS, type ProductSlug } from "@/lib/products";

export type LeadFormState = {
  status: "idle" | "error" | "success";
  message: string | null;
  whatsappUrl?: string | null;
};

export type LeadPayload = {
  name: string;
  email: string;
  phone: string;
  company: string | null;
  message: string | null;
  productSlug: ProductSlug | null;
};

export type LeadParseResult =
  | { ok: true; data: LeadPayload }
  | { ok: false; message: string };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function readField(formData: FormData, key: string, maxLength: number): string {
  return String(formData.get(key) ?? "")
    .trim()
    .slice(0, maxLength);
}

export function parseLeadFormData(formData: FormData): LeadParseResult {
  const name = readField(formData, "name", 120);
  const email = readField(formData, "email", 180).toLowerCase();
  const phone = readField(formData, "phone", 30);
  const company = readField(formData, "company", 120);
  const message = readField(formData, "message", 2000);
  const rawProductSlug = readField(formData, "productSlug", 60);

  if (name.length < 2) {
    return { ok: false, message: "Informe seu nome para continuarmos." };
  }

  if (!emailPattern.test(email)) {
    return {
      ok: false,
      message: "Informe um e-mail válido para que a equipe possa responder.",
    };
  }

  const phoneDigits = phone.replace(/\D/g, "");

  if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    return {
      ok: false,
      message: "Informe um WhatsApp válido com DDD.",
    };
  }

  if (
    rawProductSlug &&
    !PRODUCT_SLUGS.includes(rawProductSlug as ProductSlug)
  ) {
    return {
      ok: false,
      message: "Escolha um sistema válido para direcionar seu atendimento.",
    };
  }

  return {
    ok: true,
    data: {
      name,
      email,
      phone,
      company: company || null,
      message: message || null,
      productSlug: (rawProductSlug as ProductSlug) || null,
    },
  };
}

export function buildLeadWhatsAppMessage(
  lead: LeadPayload,
  productName: string | null,
): string {
  const lines = [
    "Olá, equipe BCTech!",
    "",
    "Acabei de enviar meu contato pelo site.",
    "",
    `Nome: ${lead.name}`,
    `E-mail: ${lead.email}`,
    `WhatsApp: ${lead.phone}`,
    `Empresa: ${lead.company ?? "Não informada"}`,
    `Sistema de interesse: ${productName ?? "Ainda não definido"}`,
  ];

  if (lead.message) {
    lines.push(`Mensagem: ${lead.message}`);
  }

  return lines.join("\n");
}

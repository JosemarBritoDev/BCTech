const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "http://localhost:3000";

const OFFICIAL_WHATSAPP_NUMBER = "5511925191453";
const OFFICIAL_WHATSAPP_DISPLAY = "(11) 92519-1453";
const OFFICIAL_EMAIL = "operacional.bctech@gmail.com";

const rawWhatsappNumber =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() || OFFICIAL_WHATSAPP_NUMBER;
const whatsappNumber = rawWhatsappNumber.replace(/\D/g, "");

export const SITE = {
  name: "BCTech",
  company: "BritosCode Tecnologia",
  companyShort: "BritosCode Tech",
  founder: "Josemar Brito",
  signature: "BritosCode Tech / BritosCode Tecnologia | Josemar Brito",
  url: siteUrl,
  email: OFFICIAL_EMAIL,
  supportEmail: OFFICIAL_EMAIL,
  whatsappNumber,
  whatsappDisplay: OFFICIAL_WHATSAPP_DISPLAY,
  whatsappUrl: whatsappNumber ? `https://wa.me/${whatsappNumber}` : null,
  repositoryUrl: "https://github.com/JosemarBritoDev/BCTech",
} as const;

/**
 * Monta um link de WhatsApp com mensagem pré-formatada.
 * Retorna `null` quando o número não está configurado.
 */
export function whatsappHref(message?: string): string | null {
  if (!SITE.whatsappUrl) {
    return null;
  }

  if (!message) {
    return SITE.whatsappUrl;
  }

  return `${SITE.whatsappUrl}?text=${encodeURIComponent(message)}`;
}

export function contactHref(subject: string) {
  return `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}`;
}

export function supportHref(subject = "Suporte BCTech") {
  return `mailto:${SITE.supportEmail}?subject=${encodeURIComponent(subject)}`;
}

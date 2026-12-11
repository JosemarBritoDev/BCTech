const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "http://localhost:3000";

const OFFICIAL_WHATSAPP_NUMBER = "5511925191453";
const OFFICIAL_WHATSAPP_DISPLAY = "(11) 92519-1453";

/**
 * Canais oficiais do ecossistema BritosCode.Tech.
 * Cada endereço tem uma finalidade específica e deve ser usado no rodapé,
 * nas páginas legais e nos fluxos de atendimento.
 */
const OFFICIAL_CONTACT_EMAIL = "contato@britoscode.tech";
const OFFICIAL_SUPPORT_EMAIL = "suporte@britoscode.tech";
const OFFICIAL_PRIVACY_EMAIL = "privacidade@britoscode.tech";
const OFFICIAL_OPERATIONAL_EMAIL = "operacional@britoscode.tech";

const rawWhatsappNumber =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() || OFFICIAL_WHATSAPP_NUMBER;
const whatsappNumber = rawWhatsappNumber.replace(/\D/g, "");

export const SITE = {
  name: "BCTech",
  company: "BritosCode.Tech",
  companyShort: "BritosCode.Tech",
  founder: "Josemar Brito",
  signature: "BritosCode.Tech · Josemar Brito",
  url: siteUrl,
  email: OFFICIAL_CONTACT_EMAIL,
  contactEmail: OFFICIAL_CONTACT_EMAIL,
  supportEmail: OFFICIAL_SUPPORT_EMAIL,
  privacyEmail: OFFICIAL_PRIVACY_EMAIL,
  operationalEmail: OFFICIAL_OPERATIONAL_EMAIL,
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
  return `mailto:${SITE.contactEmail}?subject=${encodeURIComponent(subject)}`;
}

export function supportHref(subject = "Suporte BCTech") {
  return `mailto:${SITE.supportEmail}?subject=${encodeURIComponent(subject)}`;
}

export function privacyHref(subject = "Privacidade e proteção de dados") {
  return `mailto:${SITE.privacyEmail}?subject=${encodeURIComponent(subject)}`;
}

export function operationalHref(subject = "Integrações e operação") {
  return `mailto:${SITE.operationalEmail}?subject=${encodeURIComponent(subject)}`;
}

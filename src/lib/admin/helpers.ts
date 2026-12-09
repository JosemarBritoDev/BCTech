import { SITE } from "@/lib/site";

export const ADMIN_PAGE_SIZE = 10;

export function toProtocol(id: string) {
  const normalized = id.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();

  return `SUP-${normalized.slice(-6)}`;
}

export function normalizePhoneDigits(phone: string | null | undefined) {
  return (phone ?? "").replace(/\D/g, "");
}

/**
 * Monta o link de WhatsApp para o administrador falar com o lead.
 * Números brasileiros de 10 ou 11 dígitos recebem o DDI 55.
 */
export function leadWhatsAppHref(
  phone: string | null | undefined,
  leadName: string,
) {
  const digits = normalizePhoneDigits(phone);

  if (digits.length < 10) {
    return null;
  }

  const international =
    digits.length <= 11 ? `55${digits}` : digits;
  const firstName = leadName.trim().split(/\s+/)[0] || leadName;
  const message = `Olá, ${firstName}! Aqui é a equipe ${SITE.company}. Recebemos o seu contato pelo site da BCTech e queremos entender melhor a sua necessidade. Podemos conversar?`;

  return `https://wa.me/${international}?text=${encodeURIComponent(message)}`;
}

export function startOfTodayUtc(now = new Date()) {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

export function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);

  return result;
}

export function toDateInputValue(date: Date | null | undefined) {
  if (!date) {
    return "";
  }

  return date.toISOString().slice(0, 10);
}

export function formatDateUtc(
  date: Date,
  options: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  },
) {
  return new Intl.DateTimeFormat("pt-BR", {
    ...options,
    timeZone: "UTC",
  }).format(date);
}

export function dueDayLabel(dueDay: number | null | undefined) {
  return dueDay ? `Todo dia ${dueDay}` : "Dia não definido";
}

export function readPageParam(
  value: string | string[] | undefined,
  fallback = 1,
) {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number.parseInt(raw ?? "", 10);

  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }

  return parsed;
}

export function readStringParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function buildPageHref(
  basePath: string,
  params: Record<string, string | string[] | undefined>,
  page: number,
) {
  const search = new URLSearchParams();

  for (const [key, rawValue] of Object.entries(params)) {
    if (key === "page" || key === "ok" || key === "erro") {
      continue;
    }

    const value = readStringParam(rawValue);

    if (value) {
      search.set(key, value);
    }
  }

  if (page > 1) {
    search.set("page", String(page));
  }

  const query = search.toString();

  return query ? `${basePath}?${query}` : basePath;
}

export function totalPagesFor(total: number, pageSize = ADMIN_PAGE_SIZE) {
  return Math.max(1, Math.ceil(total / pageSize));
}

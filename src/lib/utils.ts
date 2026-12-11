import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Combina classes CSS condicionais e resolve conflitos do Tailwind.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formata valores monetários em BRL.
 */
export function formatCurrency(
  value: number,
  options: Intl.NumberFormatOptions = {},
) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    ...options,
  }).format(value);
}

export const APP_TIME_ZONE = "America/Sao_Paulo";

/**
 * Formata datas em pt-BR no fuso oficial de Brasília/São Paulo.
 * O fuso é sempre aplicado, mesmo em SSR na Vercel (UTC).
 */
export function formatDate(
  value: string | Date,
  options: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  },
) {
  const date = typeof value === "string" ? new Date(value) : value;

  return new Intl.DateTimeFormat("pt-BR", {
    ...options,
    timeZone: APP_TIME_ZONE,
  }).format(date);
}

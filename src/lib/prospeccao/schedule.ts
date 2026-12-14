import { randomInt } from "node:crypto";

import {
  JANELA_PADRAO,
  janelaComoTexto,
  parseTime,
  weekdayFromWall,
  type JanelaComercial,
} from "./janela-comercial";

/**
 * Regras de janela e jitter do módulo de prospecção.
 *
 * Fuso oficial: America/Sao_Paulo (BRT, UTC-3, sem horário de verão desde
 * 2019). Os instantes trafegam em UTC; a aritmética de janela é feita sobre um
 * "relógio de parede" deslocado em -03:00 para que os getters UTC representem
 * a hora local.
 */
export const SAO_PAULO_TIME_ZONE = "America/Sao_Paulo";
export const BUSINESS_START_MINUTES = 8 * 60 + 30;
export const BUSINESS_END_MINUTES = 19 * 60;
export const MIN_JITTER_MINUTES = 8;
export const MAX_JITTER_MINUTES = 16;

const BRT_OFFSET_MS = -3 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

export type JitterProvider = () => number;

export function parseHolidays(raw: string | undefined): Set<string> {
  const holidays = new Set<string>();

  if (!raw) {
    return holidays;
  }

  for (const entry of raw.split(",")) {
    const value = entry.trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      holidays.add(value);
    }
  }

  return holidays;
}

export function loadHolidays(): Set<string> {
  return parseHolidays(process.env.PROSPECCAO_FERIADOS);
}

function toWallClock(instant: Date): Date {
  return new Date(instant.getTime() + BRT_OFFSET_MS);
}

function fromWallClock(wall: Date): Date {
  return new Date(wall.getTime() - BRT_OFFSET_MS);
}

function wallAt(wall: Date, hour: number, minute: number): Date {
  return new Date(
    Date.UTC(
      wall.getUTCFullYear(),
      wall.getUTCMonth(),
      wall.getUTCDate(),
      hour,
      minute,
      0,
      0,
    ),
  );
}

function addMinutes(wall: Date, minutes: number): Date {
  return new Date(wall.getTime() + minutes * MINUTE_MS);
}

function addDays(wall: Date, days: number): Date {
  return new Date(
    Date.UTC(
      wall.getUTCFullYear(),
      wall.getUTCMonth(),
      wall.getUTCDate() + days,
    ),
  );
}

function toDateKeyFromWall(wall: Date): string {
  return wall.toISOString().slice(0, 10);
}

export function toSaoPauloDateKey(instant: Date): string {
  return toDateKeyFromWall(toWallClock(instant));
}

/**
 * Considera todos os dias da semana habilitados (incluindo sábado e domingo),
 * exceto feriados explícitos cadastrados em PROSPECCAO_FERIADOS.
 */
export function isBusinessDay(
  wall: Date,
  holidays: Set<string>,
  janela: JanelaComercial = JANELA_PADRAO,
): boolean {
  return (
    janela.activeWeekdays.includes(weekdayFromWall(wall)) &&
    !holidays.has(toDateKeyFromWall(wall))
  );
}

export function isWithinBusinessWindow(
  instant: Date,
  holidays: Set<string> = loadHolidays(),
  janela: JanelaComercial = JANELA_PADRAO,
): boolean {
  const wall = toWallClock(instant);

  if (!isBusinessDay(wall, holidays, janela)) {
    return false;
  }

  const inicio = parseTime(janela.startTime);
  const fim = parseTime(janela.endTime);
  const start = wallAt(wall, inicio.hour, inicio.minute);
  const end = wallAt(wall, fim.hour, fim.minute);

  return wall >= start && wall <= end;
}

/**
 * Início do dia corrente no fuso America/Sao_Paulo, em UTC.
 */
export function startOfTodaySaoPaulo(now = new Date()): Date {
  const wall = toWallClock(now);

  return fromWallClock(
    new Date(
      Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate()),
    ),
  );
}

function nextBusinessStartWall(
  fromWall: Date,
  holidays: Set<string>,
  janela: JanelaComercial = JANELA_PADRAO,
): Date {
  let wall = fromWall;
  const inicio = parseTime(janela.startTime);
  const todayStart = wallAt(wall, inicio.hour, inicio.minute);

  if (wall >= todayStart || !isBusinessDay(wall, holidays, janela)) {
    wall = addDays(wall, 1);
  }

  while (!isBusinessDay(wall, holidays, janela)) {
    wall = addDays(wall, 1);
  }

  return wallAt(wall, inicio.hour, inicio.minute);
}

/**
 * Próximo início de janela diária a partir de um instante. Se o instante ainda
 * for antes da abertura de um dia habilitado, devolve o mesmo dia.
 */
export function nextBusinessStart(
  from: Date,
  holidays: Set<string> = loadHolidays(),
  janela: JanelaComercial = JANELA_PADRAO,
): Date {
  return fromWallClock(nextBusinessStartWall(toWallClock(from), holidays, janela));
}

/**
 * Cursor inicial da agenda: agora, se estiver dentro da janela; início do dia
 * corrente se ainda for cedo; ou início do próximo dia habilitado.
 */
export function getInitialCursor(
  now: Date,
  holidays: Set<string> = loadHolidays(),
  janela: JanelaComercial = JANELA_PADRAO,
): Date {
  const wall = toWallClock(now);
  const inicio = parseTime(janela.startTime);
  const fim = parseTime(janela.endTime);

  if (isBusinessDay(wall, holidays, janela)) {
    const start = wallAt(wall, inicio.hour, inicio.minute);
    const end = wallAt(wall, fim.hour, fim.minute);

    if (wall >= start && wall <= end) {
      return now;
    }

    if (wall < start) {
      return fromWallClock(start);
    }
  }

  return fromWallClock(nextBusinessStartWall(wall, holidays, janela));
}

export function cryptoJitter(): number {
  return (
    MIN_JITTER_MINUTES +
    randomInt(0, MAX_JITTER_MINUTES - MIN_JITTER_MINUTES + 1)
  );
}

function resolveJitter(jitter: JitterProvider): number {
  const value = jitter();

  if (!Number.isFinite(value)) {
    return MIN_JITTER_MINUTES;
  }

  return Math.min(
    MAX_JITTER_MINUTES,
    Math.max(MIN_JITTER_MINUTES, Math.round(value)),
  );
}

/**
 * Próximo slot após `cursor`, com jitter de 8 a 16 minutos dentro da janela
 * configurada. Fora da janela, usa o próximo dia útil configurado.
 */
export function nextScheduledSlot(
  cursor: Date,
  holidays: Set<string> = loadHolidays(),
  jitter: JitterProvider = cryptoJitter,
  janela: JanelaComercial = JANELA_PADRAO,
): Date {
  const cursorWall = toWallClock(cursor);
  let candidate = addMinutes(cursorWall, resolveJitter(jitter));
  const inicio = parseTime(janela.startTime);
  const fim = parseTime(janela.endTime);
  const dayStart = wallAt(candidate, inicio.hour, inicio.minute);
  const dayEnd = wallAt(candidate, fim.hour, fim.minute);

  if (!isBusinessDay(candidate, holidays, janela) || candidate > dayEnd) {
    candidate = addMinutes(
      nextBusinessStartWall(candidate, holidays, janela),
      resolveJitter(jitter),
    );
  } else if (candidate < dayStart) {
    candidate = addMinutes(dayStart, resolveJitter(jitter));
  }

  return fromWallClock(candidate);
}

/**
 * Reagenda a partir de uma pausa humana: usa o fim da pausa (ou agora, se já
 * passou) como cursor e aplica jitter/janela.
 */
export function planNextSlotAfter(
  pausadoAte: Date | null,
  now: Date,
  holidays: Set<string> = loadHolidays(),
  jitter: JitterProvider = cryptoJitter,
  janela: JanelaComercial = JANELA_PADRAO,
): Date {
  const base =
    pausadoAte && pausadoAte.getTime() > now.getTime() ? pausadoAte : now;

  return nextScheduledSlot(
    getInitialCursor(base, holidays, janela),
    holidays,
    jitter,
    janela,
  );
}

/**
 * Soma `days` dias habilitados a um instante.
 */
export function addBusinessDays(
  from: Date,
  days: number,
  holidays: Set<string> = loadHolidays(),
  janela: JanelaComercial = JANELA_PADRAO,
): Date {
  let wall = toWallClock(from);
  let remaining = Math.max(0, Math.floor(days));

  while (remaining > 0) {
    wall = addDays(wall, 1);
    if (isBusinessDay(wall, holidays, janela)) {
      remaining -= 1;
    }
  }

  return fromWallClock(wall);
}

export { janelaComoTexto };

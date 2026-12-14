import { requirePrismaClient } from "@/lib/prisma";

export type JanelaComercial = {
  activeWeekdays: readonly number[];
  startTime: string;
  endTime: string;
  timezone: string;
};

export const JANELA_PADRAO: JanelaComercial = {
  activeWeekdays: [1, 2, 3, 4, 5],
  startTime: "08:30",
  endTime: "19:00",
  timezone: "America/Sao_Paulo",
};

function parseWeekdays(value: unknown): number[] {
  if (!Array.isArray(value)) return [...JANELA_PADRAO.activeWeekdays];

  const days = value
    .filter((item): item is number => typeof item === "number")
    .filter((day) => Number.isInteger(day) && day >= 1 && day <= 7);

  return days.length ? [...new Set(days)].sort() : [...JANELA_PADRAO.activeWeekdays];
}

function validTime(value: unknown, fallback: string): string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
    ? value
    : fallback;
}

/** Lê a janela persistida; usa Seg–Sex 08:30–19:00 BRT se não houver registro. */
export async function carregarJanelaComercial(): Promise<JanelaComercial> {
  try {
    const settings = await requirePrismaClient().prospeccaoSettings.findUnique({
      where: { id: "default" },
      select: {
        activeWeekdays: true,
        startTime: true,
        endTime: true,
      },
    });

    if (!settings) return { ...JANELA_PADRAO, activeWeekdays: [...JANELA_PADRAO.activeWeekdays] };

    return {
      activeWeekdays: parseWeekdays(settings.activeWeekdays),
      startTime: validTime(settings.startTime, JANELA_PADRAO.startTime),
      endTime: validTime(settings.endTime, JANELA_PADRAO.endTime),
      // Allowlist explícita: somente o fuso oficial é aceito na leitura.
      timezone: JANELA_PADRAO.timezone,
    };
  } catch {
    return { ...JANELA_PADRAO, activeWeekdays: [...JANELA_PADRAO.activeWeekdays] };
  }
}

export function weekdayFromWall(wall: Date): number {
  const day = wall.getUTCDay();
  return day === 0 ? 7 : day;
}

export function parseTime(value: string): { hour: number; minute: number } {
  const [hour, minute] = value.split(":").map(Number);
  return { hour, minute };
}

export function janelaComoTexto(janela: JanelaComercial): string {
  const nomes = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const dias = janela.activeWeekdays.map((day) => nomes[day % 7]).join(", ");

  return `${dias}, ${janela.startTime} às ${janela.endTime} (${janela.timezone})`;
}

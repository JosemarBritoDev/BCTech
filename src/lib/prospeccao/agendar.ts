import type { PrismaClient } from "@/generated/prisma/client";
import { requirePrismaClient } from "@/lib/prisma";

import {
  getInitialCursor,
  loadHolidays,
  nextBusinessStart,
  nextScheduledSlot,
  startOfTodaySaoPaulo,
  toSaoPauloDateKey,
} from "./schedule";
import {
  isQstashConfigured,
  publishDisparoJobs,
  type QstashJob,
} from "./qstash";

const MAX_AGENDAMENTOS_POR_EXECUCAO = 50;
const HORIZONTE_DIAS = 7;
const MAX_DIAS_SEM_VAGA = 60;

export type AgendarSkips = {
  limiteDiarioZero: number;
  horizonte: number;
};

export type AgendarResultado = {
  ok: true;
  campanhasProcessadas: number;
  leadsAgendados: number;
  porDia: Record<string, number>;
  jobsPublicados: number;
  jobsFalhos: number;
  modoJobs: "qstash" | "cron";
  dryRun: boolean;
  skips: AgendarSkips;
  motivo?: string;
};

async function getContagensPorDia(
  prisma: PrismaClient,
  campanhaId: string,
  inicio: Date,
  fim: Date,
): Promise<Map<string, Set<string>>> {
  const existentes = await prisma.prospeccaoLead.findMany({
    where: {
      campanhaId,
      OR: [
        { agendadoPara: { gte: inicio, lte: fim } },
        { ultimaInteracao: { gte: inicio, lte: fim } },
      ],
    },
    select: {
      id: true,
      agendadoPara: true,
      ultimaInteracao: true,
    },
  });

  const contagens = new Map<string, Set<string>>();

  function registrar(data: Date | null, leadId: string): void {
    if (!data) {
      return;
    }

    const key = toSaoPauloDateKey(data);
    const set = contagens.get(key) ?? new Set<string>();

    set.add(leadId);
    contagens.set(key, set);
  }

  for (const lead of existentes) {
    registrar(lead.agendadoPara, lead.id);
    registrar(lead.ultimaInteracao, lead.id);
  }

  return contagens;
}

/**
 * Distribui leads `NA_FILA` em slots com jitter de 8 a 16 minutos, dentro da
 * janela de dias úteis 08:30–17:30 BRT, respeitando o limite diário de cada
 * campanha e um horizonte de 7 dias. Leads que não couberem permanecem
 * `NA_FILA` para a próxima execução.
 */
export async function agendarProspeccao(
  now = new Date(),
): Promise<AgendarResultado> {
  const prisma = requirePrismaClient();
  const holidays = loadHolidays();
  const horizonEnd = new Date(
    now.getTime() + HORIZONTE_DIAS * 24 * 60 * 60 * 1000,
  );
  const inicioDoDia = startOfTodaySaoPaulo(now);

  const campanhas = await prisma.prospeccaoCampanha.findMany({
    where: {
      status: "ATIVA",
      sistema: { ativo: true },
    },
    orderBy: { criadoEm: "asc" },
    select: { id: true, limiteDiario: true },
  });

  const porDia = new Map<string, number>();
  const jobs: QstashJob[] = [];
  const skips: AgendarSkips = {
    limiteDiarioZero: 0,
    horizonte: 0,
  };
  let cursor = getInitialCursor(now, holidays);
  let total = 0;

  for (const campanha of campanhas) {
    if (total >= MAX_AGENDAMENTOS_POR_EXECUCAO) {
      break;
    }

    const limiteDiario = Math.max(0, campanha.limiteDiario);

    if (limiteDiario === 0) {
      skips.limiteDiarioZero += 1;
      continue;
    }

    const contagens = await getContagensPorDia(
      prisma,
      campanha.id,
      inicioDoDia,
      horizonEnd,
    );
    const leads = await prisma.prospeccaoLead.findMany({
      where: {
        campanhaId: campanha.id,
        status: "NA_FILA",
      },
      orderBy: { criadoEm: "asc" },
      select: { id: true },
      take: MAX_AGENDAMENTOS_POR_EXECUCAO,
    });

    for (let index = 0; index < leads.length; index += 1) {
      if (total >= MAX_AGENDAMENTOS_POR_EXECUCAO) {
        break;
      }

      let slot = nextScheduledSlot(cursor, holidays);
      let guard = 0;

      while (
        (contagens.get(toSaoPauloDateKey(slot))?.size ?? 0) >= limiteDiario &&
        slot <= horizonEnd &&
        guard < MAX_DIAS_SEM_VAGA
      ) {
        slot = nextScheduledSlot(nextBusinessStart(slot, holidays), holidays);
        guard += 1;
      }

      if (slot > horizonEnd) {
        skips.horizonte += leads.length - index;
        break;
      }

      const updated = await prisma.prospeccaoLead.updateMany({
        where: {
          id: leads[index].id,
          status: "NA_FILA",
        },
        data: {
          status: "AGENDADO",
          agendadoPara: slot,
        },
      });

      if (updated.count === 0) {
        continue;
      }

      total += 1;
      cursor = slot;

      const key = toSaoPauloDateKey(slot);
      const set = contagens.get(key) ?? new Set<string>();

      set.add(leads[index].id);
      contagens.set(key, set);
      porDia.set(key, (porDia.get(key) ?? 0) + 1);
      jobs.push({ leadId: leads[index].id, notBefore: slot });
    }
  }

  const dryRun =
    process.env.PROSPECCAO_DRY_RUN?.trim().toLowerCase() === "true";
  const qstashAtivo = !dryRun && isQstashConfigured();
  let jobsPublicados = 0;
  let jobsFalhos = 0;

  if (qstashAtivo && jobs.length > 0) {
    const publicacao = await publishDisparoJobs(jobs);

    jobsPublicados = publicacao.publicados;
    jobsFalhos = publicacao.falhos;
  }

  const porDiaOrdenado: Record<string, number> = {};

  for (const key of [...porDia.keys()].sort()) {
    porDiaOrdenado[key] = porDia.get(key) ?? 0;
  }

  return {
    ok: true,
    campanhasProcessadas: campanhas.length,
    leadsAgendados: total,
    porDia: porDiaOrdenado,
    jobsPublicados,
    jobsFalhos,
    modoJobs: qstashAtivo ? "qstash" : "cron",
    dryRun,
    skips,
    motivo: dryRun
      ? "PROSPECCAO_DRY_RUN ativo; jobs do QStash não foram publicados."
      : qstashAtivo
        ? undefined
        : "QStash não configurado; modo Cron/DB ativo.",
  };
}

import type { PrismaClient } from "@/generated/prisma/client";
import { requirePrismaClient } from "@/lib/prisma";

import { SISTEMA_PROSPECCAO_PERMITIDO } from "./escopo";
import { carregarJanelaComercial } from "./janela-comercial";
import {
  addBusinessDays,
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
const DIAS_PARA_FOLLOWUP_1 = 2;
const DIAS_PARA_FOLLOWUP_2 = 3;
const DIAS_PARA_DESCARTE = 2;

export type AgendarSkips = {
  limiteDiarioZero: number;
  horizonte: number;
};

export type AgendarResultado = {
  ok: true;
  campanhasProcessadas: number;
  leadsAgendados: number;
  followupsAgendados: number;
  leadsDescartados: number;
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
 * Distribui leads `NA_FILA` e follow-ups vencidos (`ABORDADO` sem resposta)
 * em slots com jitter de 8 a 16 minutos, dentro da janela diária 08:30–19:00
 * BRT todos os dias, respeitando o limite diário de cada campanha.
 */
export async function agendarProspeccao(
  now = new Date(),
): Promise<AgendarResultado> {
  const prisma = requirePrismaClient();
  const holidays = loadHolidays();
  const janela = await carregarJanelaComercial();
  const horizonEnd = new Date(
    now.getTime() + HORIZONTE_DIAS * 24 * 60 * 60 * 1000,
  );
  const inicioDoDia = startOfTodaySaoPaulo(now);

  const campanhas = await prisma.prospeccaoCampanha.findMany({
    where: {
      status: "ATIVA",
      // Trava de escopo: só o Atos Office entra na cadência. Campanhas de
      // outros sistemas ficam paradas mesmo que ainda estejam marcadas como
      // ativas no banco.
      sistema: { ativo: true, slug: SISTEMA_PROSPECCAO_PERMITIDO },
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
  let cursor = getInitialCursor(now, holidays, janela);
  let total = 0;
  let followupsAgendados = 0;
  let leadsDescartados = 0;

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

    const abordados = await prisma.prospeccaoLead.findMany({
      where: {
        campanhaId: campanha.id,
        status: "ABORDADO",
        modoAtendimento: "IA",
        ultimaInteracao: { not: null },
        OR: [{ pausadoAte: null }, { pausadoAte: { lte: now } }],
      },
      orderBy: { ultimaInteracao: "asc" },
      select: {
        id: true,
        ultimaInteracao: true,
        mensagens: {
          select: {
            direcao: true,
            idempotencyKey: true,
          },
        },
      },
      take: MAX_AGENDAMENTOS_POR_EXECUCAO,
    });

    const candidatosFollowup: string[] = [];

    for (const lead of abordados) {
      if (!lead.ultimaInteracao) {
        continue;
      }

      const jaRespondeu = lead.mensagens.some((m) => m.direcao === "RECEBIDA");
      if (jaRespondeu) {
        continue;
      }

      const keys = new Set(
        lead.mensagens
          .map((m) => m.idempotencyKey)
          .filter((k): k is string => Boolean(k)),
      );

      const temInitial = keys.has(`initial:${lead.id}`);
      const temFollowup1 = keys.has(`followup1:${lead.id}`);
      const temFollowup2 = keys.has(`followup2:${lead.id}`);

      if (temFollowup2) {
        const prazoDescarte = addBusinessDays(
          lead.ultimaInteracao,
          DIAS_PARA_DESCARTE,
          holidays,
          janela,
        );

        if (now >= prazoDescarte) {
          const descartado = await prisma.prospeccaoLead.updateMany({
            where: { id: lead.id, status: "ABORDADO" },
            data: { status: "DESCARTADO", agendadoPara: null },
          });

          if (descartado.count > 0) {
            leadsDescartados += 1;
          }
        }
        continue;
      }

      const diasEspera = temFollowup1
        ? DIAS_PARA_FOLLOWUP_2
        : temInitial
          ? DIAS_PARA_FOLLOWUP_1
          : DIAS_PARA_FOLLOWUP_1;

      const elegivelEm = addBusinessDays(
        lead.ultimaInteracao,
        diasEspera,
        holidays,
        janela,
      );

      if (now >= elegivelEm) {
        candidatosFollowup.push(lead.id);
      }
    }

    const novosLeads = await prisma.prospeccaoLead.findMany({
      where: {
        campanhaId: campanha.id,
        status: "NA_FILA",
      },
      orderBy: { criadoEm: "asc" },
      select: { id: true },
      take: MAX_AGENDAMENTOS_POR_EXECUCAO,
    });

    const filaUnificada: Array<{
      id: string;
      origemStatus: "ABORDADO" | "NA_FILA";
    }> = [
      ...candidatosFollowup.map((id) => ({
        id,
        origemStatus: "ABORDADO" as const,
      })),
      ...novosLeads.map((l) => ({ id: l.id, origemStatus: "NA_FILA" as const })),
    ];

    for (let index = 0; index < filaUnificada.length; index += 1) {
      if (total >= MAX_AGENDAMENTOS_POR_EXECUCAO) {
        break;
      }

      const item = filaUnificada[index];
      let slot = nextScheduledSlot(cursor, holidays, undefined, janela);
      let guard = 0;

      while (
        (contagens.get(toSaoPauloDateKey(slot))?.size ?? 0) >= limiteDiario &&
        slot <= horizonEnd &&
        guard < MAX_DIAS_SEM_VAGA
      ) {
        slot = nextScheduledSlot(
          nextBusinessStart(slot, holidays, janela),
          holidays,
          undefined,
          janela,
        );
        guard += 1;
      }

      if (slot > horizonEnd) {
        skips.horizonte += filaUnificada.length - index;
        break;
      }

      const updated = await prisma.prospeccaoLead.updateMany({
        where: {
          id: item.id,
          status: item.origemStatus,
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
      if (item.origemStatus === "ABORDADO") {
        followupsAgendados += 1;
      }
      cursor = slot;

      const key = toSaoPauloDateKey(slot);
      const set = contagens.get(key) ?? new Set<string>();

      set.add(item.id);
      contagens.set(key, set);
      porDia.set(key, (porDia.get(key) ?? 0) + 1);
      jobs.push({ leadId: item.id, notBefore: slot });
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
    followupsAgendados,
    leadsDescartados,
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

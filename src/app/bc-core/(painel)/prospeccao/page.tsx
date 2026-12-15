import type { Metadata } from "next";
import Link from "next/link";
import { UsersRound } from "lucide-react";

import { AdminFlash } from "@/components/admin/admin-flash";
import { AdminDataError } from "@/components/admin/data-error";
import { PageHeader } from "@/components/admin/page-header";
import {
  readPageParam,
  readStringParam,
  totalPagesFor,
} from "@/lib/admin/helpers";
import { prospeccaoCampanhaIdSchema } from "@/lib/admin/prospeccao-schemas";
import {
  buildProspeccaoHref,
  isProspeccaoLeadStatus,
  type ProspeccaoLeadListItem,
} from "@/lib/admin/prospeccao-ui";
import { requirePrismaClient } from "@/lib/prisma";
import { slugNoEscopoProspeccao } from "@/lib/prospeccao/escopo";
import { carregarJanelaComercial } from "@/lib/prospeccao/janela-comercial";
import { intervaloDoDiaSaoPaulo } from "@/lib/prospeccao/painel-data";
import { logServerError } from "@/lib/security/log";
import { CampaignModal } from "./campaign-modal";
import { CampaignsBar } from "./campaigns-bar";
import { GatewayHeader } from "./gateway-header";
import { JanelaComercialForm } from "./janela-comercial-form";
import { LeadDrawer, type LeadDrawerData } from "./lead-drawer";
import { LeadsPanel } from "./leads-panel";
import { SystemsBar, type SistemaPainel } from "./systems-bar";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Prospecção B2B",
  description:
    "Painel operacional de prospecção: sistemas, campanhas, funil de leads e gateway de WhatsApp.",
  robots: { index: false, follow: false },
};

const PROSPECCAO_PAGE_SIZE = 20;
const MAX_LEAD_ID_LENGTH = 64;

type ProspeccaoPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ProspeccaoPage({
  searchParams,
}: ProspeccaoPageProps) {
  const params = await searchParams;
  const page = readPageParam(params.page);
  const statusParam = readStringParam(params.status);
  const statusAtual =
    statusParam && isProspeccaoLeadStatus(statusParam) ? statusParam : null;
  const sistemaParam = readStringParam(params.sistema);
  const campanhaParam = readStringParam(params.campanha);
  const campanhaIdValidado = (() => {
    if (!campanhaParam) {
      return null;
    }

    const parsed = prospeccaoCampanhaIdSchema.safeParse(campanhaParam);

    return parsed.success ? parsed.data : null;
  })();
  const leadParam = readStringParam(params.lead);
  const leadId =
    leadParam && leadParam.length <= MAX_LEAD_ID_LENGTH ? leadParam : null;
  const ok = readStringParam(params.ok);
  const erro = readStringParam(params.erro);

  try {
    const prisma = requirePrismaClient();
    const { inicio, fim } = intervaloDoDiaSaoPaulo();
    const janela = await carregarJanelaComercial();

    const [sistemas, produtos, campanhas, enviadosHoje, leadDetalhe] =
      await Promise.all([
        prisma.prospeccaoSistema.findMany({
          orderBy: [{ ativo: "desc" }, { nome: "asc" }],
          select: {
            id: true,
            nome: true,
            slug: true,
            ativo: true,
            urlSistema: true,
            publicoAlvo: true,
            doresResolvidas: true,
            instrucoesSdr: true,
            produtoId: true,
            produto: { select: { id: true, name: true, slug: true } },
            _count: { select: { campanhas: true } },
          },
        }),
        prisma.product.findMany({
          orderBy: { name: "asc" },
          select: { id: true, name: true, slug: true },
        }),
        prisma.prospeccaoCampanha.findMany({
          orderBy: { criadoEm: "desc" },
          select: {
            id: true,
            nome: true,
            nichoBusca: true,
            cidade: true,
            status: true,
            limiteDiario: true,
            _count: { select: { leads: true } },
            sistema: {
              select: { id: true, nome: true, slug: true, ativo: true },
            },
          },
        }),
        prisma.prospeccaoMensagem.count({
          where: {
            direcao: "ENVIADA",
            autor: "IA",
            criadoEm: { gte: inicio, lt: fim },
          },
        }),
        leadId
          ? prisma.prospeccaoLead.findUnique({
              where: { id: leadId },
              select: {
                id: true,
                nomeEmpresa: true,
                telefone: true,
                endereco: true,
                siteUrl: true,
                ganchoAbordagem: true,
                status: true,
                modoAtendimento: true,
                pausadoAte: true,
                ultimaInteracao: true,
                campanha: {
                  select: {
                    nome: true,
                    cidade: true,
                    nichoBusca: true,
                    sistema: { select: { id: true, nome: true, slug: true } },
                  },
                },
                mensagens: {
                  orderBy: { criadoEm: "asc" },
                  take: 100,
                  select: {
                    id: true,
                    direcao: true,
                    autor: true,
                    conteudo: true,
                    criadoEm: true,
                  },
                },
              },
            })
          : Promise.resolve(null),
      ]);

    const sistemaAtual =
      sistemas.find((sistema) => sistema.id === sistemaParam) ?? null;
    const campanhaAtual = campanhaIdValidado
      ? (campanhas.find(
          (campanha) =>
            campanha.id === campanhaIdValidado &&
            (!sistemaAtual || campanha.sistema.id === sistemaAtual.id),
        ) ?? null)
      : null;

    const leadWhere = {
      ...(sistemaAtual
        ? { campanha: { sistemaId: sistemaAtual.id } }
        : {}),
      ...(campanhaAtual ? { campanhaId: campanhaAtual.id } : {}),
      ...(statusAtual ? { status: statusAtual } : {}),
    };

    const [leads, totalLeads, descartadosParaLimpar] = await Promise.all([
      prisma.prospeccaoLead.findMany({
        where: leadWhere,
        orderBy: { criadoEm: "desc" },
        skip: (page - 1) * PROSPECCAO_PAGE_SIZE,
        take: PROSPECCAO_PAGE_SIZE,
        select: {
          id: true,
          nomeEmpresa: true,
          telefone: true,
          endereco: true,
          siteUrl: true,
          temSite: true,
          origem: true,
          ganchoAbordagem: true,
          status: true,
          modoAtendimento: true,
          ultimaInteracao: true,
          criadoEm: true,
          campanha: {
            select: {
              id: true,
              nome: true,
              cidade: true,
              nichoBusca: true,
              sistema: { select: { id: true, nome: true, slug: true } },
            },
          },
        },
      }),
      prisma.prospeccaoLead.count({ where: leadWhere }),
      prisma.prospeccaoLead.count({
        where: {
          status: "DESCARTADO",
          ...(campanhaAtual
            ? { campanhaId: campanhaAtual.id }
            : sistemaAtual
              ? { campanha: { sistemaId: sistemaAtual.id } }
              : {}),
        },
      }),
    ]);

    const sistemasPainel: SistemaPainel[] = sistemas.map((sistema) => ({
      id: sistema.id,
      nome: sistema.nome,
      slug: sistema.slug,
      ativo: sistema.ativo,
      urlSistema: sistema.urlSistema,
      publicoAlvo: sistema.publicoAlvo,
      doresResolvidas: sistema.doresResolvidas,
      instrucoesSdr: sistema.instrucoesSdr,
      produtoId: sistema.produtoId,
      produto: sistema.produto,
      campanhasCount: sistema._count.campanhas,
    }));

    const sistemasAtivos = sistemasPainel
      .filter(
        (sistema) =>
          sistema.ativo && slugNoEscopoProspeccao(sistema.slug),
      )
      .map((sistema) => ({ id: sistema.id, nome: sistema.nome }));

    const sistemaPadraoCampanha =
      sistemaAtual?.ativo && slugNoEscopoProspeccao(sistemaAtual.slug)
        ? sistemaAtual.id
        : (sistemasAtivos[0]?.id ?? null);

    const limiteTotal = campanhas
      .filter((campanha) => campanha.status !== "CONCLUIDA")
      .reduce((total, campanha) => total + campanha.limiteDiario, 0);
    const campanhasAtivas = campanhas.filter(
      (campanha) => campanha.status === "ATIVA",
    ).length;
    const campanhasPausadas = campanhas.filter(
      (campanha) => campanha.status === "PAUSADA",
    ).length;

    const leadsPainel: ProspeccaoLeadListItem[] = leads.map((lead) => ({
      id: lead.id,
      nomeEmpresa: lead.nomeEmpresa,
      telefone: lead.telefone,
      endereco: lead.endereco,
      siteUrl: lead.siteUrl,
      temSite: lead.temSite,
      origem: lead.origem,
      ganchoAbordagem: lead.ganchoAbordagem,
      status: lead.status,
      modoAtendimento: lead.modoAtendimento,
      ultimaInteracao: lead.ultimaInteracao,
      criadoEm: lead.criadoEm,
      campanha: lead.campanha,
    }));

    const totalPages = totalPagesFor(totalLeads, PROSPECCAO_PAGE_SIZE);

    const leadDrawerData: LeadDrawerData | null = leadDetalhe
      ? {
          id: leadDetalhe.id,
          nomeEmpresa: leadDetalhe.nomeEmpresa,
          telefone: leadDetalhe.telefone,
          endereco: leadDetalhe.endereco,
          siteUrl: leadDetalhe.siteUrl,
          ganchoAbordagem: leadDetalhe.ganchoAbordagem,
          status: leadDetalhe.status,
          modoAtendimento: leadDetalhe.modoAtendimento,
          pausadoAte: leadDetalhe.pausadoAte?.toISOString() ?? null,
          pausadoAtivo: Boolean(
            leadDetalhe.pausadoAte &&
              leadDetalhe.pausadoAte.getTime() > Date.now(),
          ),
          ultimaInteracao: leadDetalhe.ultimaInteracao?.toISOString() ?? null,
          campanha: leadDetalhe.campanha,
          mensagens: leadDetalhe.mensagens.map((mensagem) => ({
            id: mensagem.id,
            direcao: mensagem.direcao,
            autor: mensagem.autor,
            conteudo: mensagem.conteudo,
            criadoEm: mensagem.criadoEm.toISOString(),
          })),
        }
      : null;

    const filtrosHref = {
      sistema: sistemaAtual?.id ?? null,
      campanha: campanhaAtual?.id ?? null,
      status: statusAtual,
      page,
    };

    const returnTo = leadDrawerData
      ? buildProspeccaoHref({ ...filtrosHref, lead: leadDrawerData.id })
      : null;
    const closeHref = leadDrawerData
      ? buildProspeccaoHref(filtrosHref)
      : null;
    const flashLimpezaOk =
      ok === "leads-descartados-limpos" || ok === "leads-descartados-vazio"
        ? ok
        : null;
    const exibirAdminFlashNoTopo =
      !leadDrawerData && flashLimpezaOk === null;

    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          eyebrow="Prospecção"
          title="Prospecção B2B"
          description="Sistemas vendáveis, campanhas e funil de conversas do SDR, com busca real no Google Maps ou na Receita Federal."
          actions={
            <>
              <Link
                href="#leads"
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-brand/40 hover:text-brand"
              >
                <UsersRound className="size-4" aria-hidden="true" />
                Ver leads
              </Link>
              <CampaignModal
                sistemas={sistemasAtivos}
                sistemaPadraoId={sistemaPadraoCampanha}
              />
            </>
          }
        />

        {exibirAdminFlashNoTopo ? <AdminFlash ok={ok} erro={erro} /> : null}

        <GatewayHeader
          enviadosHoje={enviadosHoje}
          limiteTotal={limiteTotal}
          totalCampanhas={campanhas.length}
          campanhasAtivas={campanhasAtivas}
          campanhasPausadas={campanhasPausadas}
        />

        <SystemsBar
          sistemas={sistemasPainel}
          produtos={produtos}
          sistemaAtualId={sistemaAtual?.id ?? null}
          campanhaAtualId={campanhaAtual?.id ?? null}
          statusAtual={statusAtual}
        />

        <LeadsPanel
          leads={leadsPainel}
          total={totalLeads}
          page={page}
          totalPages={totalPages}
          pageSize={PROSPECCAO_PAGE_SIZE}
          sistemas={sistemasPainel.map((sistema) => ({
            id: sistema.id,
            nome: sistema.nome,
            ativo: sistema.ativo,
          }))}
          campanhas={campanhas.map((campanha) => ({
            id: campanha.id,
            nome: campanha.nome,
            sistemaId: campanha.sistema.id,
            sistemaNome: campanha.sistema.nome,
          }))}
          sistemaAtualId={sistemaAtual?.id ?? null}
          campanhaAtualId={campanhaAtual?.id ?? null}
          statusAtual={statusAtual}
          descartadosParaLimpar={descartadosParaLimpar}
          flashLimpezaOk={flashLimpezaOk}
        />

        <CampaignsBar
          campanhas={campanhas.map((campanha) => ({
            id: campanha.id,
            nome: campanha.nome,
            nichoBusca: campanha.nichoBusca,
            cidade: campanha.cidade,
            limiteDiario: campanha.limiteDiario,
            status: campanha.status,
            leadsCount: campanha._count.leads,
            sistema: {
              id: campanha.sistema.id,
              nome: campanha.sistema.nome,
            },
          }))}
          sistemaAtualId={sistemaAtual?.id ?? null}
        />

        <JanelaComercialForm janela={janela} />

        {leadDrawerData && returnTo && closeHref ? (
          <LeadDrawer
            lead={leadDrawerData}
            returnTo={returnTo}
            closeHref={closeHref}
            erro={erro ?? null}
          />
        ) : null}
      </div>
    );
  } catch (error) {
    logServerError("[prospeccao] Falha ao carregar o painel:", error);

    return (
      <AdminDataError
        title="Não foi possível carregar a prospecção"
        description="O PostgreSQL não respondeu ou uma consulta falhou. Nenhum dado de demonstração é exibido. Tente atualizar a página."
      />
    );
  }
}

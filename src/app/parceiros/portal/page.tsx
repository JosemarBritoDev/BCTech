import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import * as QRCode from "qrcode";
import {
  ArrowUpRight,
  BadgePercent,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Handshake,
  QrCode,
  ShieldAlert,
  Sparkles,
  UsersRound,
  Wallet,
} from "lucide-react";

import { SiteFooter } from "@/components/site-footer";
import { StatusBadge } from "@/components/status-badge";
import { CopyLinkButton } from "@/app/parceiros/portal/copy-link-button";
import { PortalHeader } from "@/app/parceiros/portal/portal-header";
import {
  montarLinkIndicacao,
  mascararDocumento,
  mascararChavePix,
} from "@/lib/parceiros/format";
import { decimalParaNumero } from "@/lib/parceiros/numero";
import { cicloAtual } from "@/lib/parceiros/periodo";
import { calcularPrevisaoPortal } from "@/lib/parceiros/previsao-portal";
import { getParceiroSession } from "@/lib/parceiros/session";
import {
  competenciaLabel,
  CICLO_STATUS_META,
  INDICACAO_ORIGEM_LABELS,
  INDICACAO_STATUS_META,
  PARCEIRO_STATUS_META,
} from "@/lib/parceiros/status";
import { requirePrismaClient } from "@/lib/prisma";
import { logServerError } from "@/lib/security/log";
import { SITE } from "@/lib/site";
import { formatCurrency, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Portal do Parceiro",
  description: "Portal privado do parceiro BCTech.",
  robots: { index: false, follow: false },
};

function montarLinkFallback(codigo: string): string {
  return `${SITE.url}/parceiros?ref=${codigo}`;
}

export default async function ParceiroPortalPage() {
  const session = await getParceiroSession();

  if (!session) {
    redirect("/parceiros?modo=login");
  }

  let erroCarga = false;
  let parceiro: Awaited<ReturnType<typeof carregarParceiro>> = null;

  try {
    parceiro = await carregarParceiro(session.sub);
  } catch (error) {
    erroCarga = true;
    logServerError("[parceiros] Falha ao carregar portal do parceiro:", error);
  }

  if (!erroCarga && !parceiro) {
    redirect("/parceiros?modo=login");
  }

  if (erroCarga || !parceiro) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <PortalHeader />
        <main
          id="conteudo"
          className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-start gap-4 px-4 py-16 sm:px-6 lg:px-8"
        >
          <span className="grid size-11 place-items-center rounded-full bg-red-500/10 text-red-700 dark:text-red-300">
            <ShieldAlert className="size-5" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-bold text-zinc-50">
            Não foi possível carregar o portal agora
          </h1>
          <p className="text-sm leading-relaxed text-zinc-400">
            Tente novamente em instantes. Seus dados continuam seguros e nenhuma
            informação foi alterada.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/parceiros/portal"
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-500"
            >
              Tentar novamente
            </Link>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const agora = new Date();
  const statusMeta = PARCEIRO_STATUS_META[parceiro.status];
  const codigo = parceiro.codigoRef;

  if (parceiro.status !== "ATIVO") {
    const bloqueado = parceiro.status === "BLOQUEADO";
    const sistemasSolicitados = parceiro.produtos
      .filter((vinculo) => vinculo.habilitado)
      .map((vinculo) => vinculo.produto.nome);

    return (
      <div className="flex min-h-screen flex-col bg-background">
        <PortalHeader nome={parceiro.nome} />
        <main
          id="conteudo"
          className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3.5 py-1.5 text-xs font-medium text-brand">
                <Handshake className="size-3.5" aria-hidden="true" />
                Portal do parceiro BCTech
              </span>
              <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl">
                Olá, {parceiro.nome}
              </h1>
              <p className="mt-1 text-sm text-zinc-400">
                Código de indicação{" "}
                <span className="font-mono font-semibold text-zinc-200">
                  {codigo}
                </span>{" "}
                · {mascararDocumento(parceiro.cpfCnpj)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge label={statusMeta.label} tone={statusMeta.tone} />
            </div>
          </div>

          <div
            role={bloqueado ? "alert" : "status"}
            className={
              bloqueado
                ? "mt-8 rounded-2xl border border-red-500/30 bg-red-500/5 p-6"
                : "mt-8 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6"
            }
          >
            <span
              className={
                bloqueado
                  ? "grid size-11 place-items-center rounded-full bg-red-500/10 text-red-700 dark:text-red-300"
                  : "grid size-11 place-items-center rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300"
              }
            >
              {bloqueado ? (
                <ShieldAlert className="size-5" aria-hidden="true" />
              ) : (
                <Clock className="size-5" aria-hidden="true" />
              )}
            </span>
            <h2 className="mt-4 text-lg font-semibold text-zinc-50">
              {bloqueado
                ? "Conta de parceiro bloqueada"
                : "Cadastro em análise pela equipe BCTech"}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
              {bloqueado
                ? "Seu acesso ao portal e seus links de indicação ficam suspensos enquanto a conta estiver bloqueada. Fale com o suporte da BritosCode.Tech para entender o motivo e regularizar a situação."
                : "Recebemos seu cadastro. Assim que a equipe aprovar seu vínculo, seus links exclusivos, carteirinha digital e carteira de indicações ficam disponíveis neste portal. Você não precisa se cadastrar novamente."}
            </p>
            {sistemasSolicitados.length > 0 ? (
              <p className="mt-3 text-xs text-zinc-400">
                Sistemas solicitados:{" "}
                <span className="font-medium text-zinc-200">
                  {sistemasSolicitados.join(", ")}
                </span>
              </p>
            ) : null}
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const vinculosAtivos = parceiro.produtos.filter(
    (vinculo) => vinculo.habilitado && vinculo.produto.ativo,
  );

  const links = await Promise.all(
    vinculosAtivos.map(async (vinculo) => {
      const link = montarLinkIndicacao(
        vinculo.produto.urlDestino,
        parceiro.codigoRef,
      );
      const qrSvg = await QRCode.toString(link, {
        type: "svg",
        margin: 1,
        width: 220,
        color: { dark: "#0b0713", light: "#ffffff" },
      }).catch(() => "");

      return {
        id: vinculo.produto.id,
        nome: vinculo.produto.nome,
        segmento: vinculo.produto.segmento,
        link,
        qrSvg,
        ticketBase: decimalParaNumero(vinculo.produto.ticketBaseDecimal),
        comissaoCustom:
          vinculo.comissaoCustom !== null
            ? decimalParaNumero(vinculo.comissaoCustom)
            : null,
        mesesVigencia: vinculo.produto.mesesVigencia,
        diasCookie: vinculo.produto.diasCookie,
        regraUnidade: vinculo.produto.regraUnidade,
      };
    }),
  );

  const linkPrincipal = links[0]?.link ?? montarLinkFallback(codigo);
  const qrCarteirinha =
    links[0]?.qrSvg ??
    (await QRCode.toString(linkPrincipal, {
      type: "svg",
      margin: 1,
      width: 220,
      color: { dark: "#0b0713", light: "#ffffff" },
    }).catch(() => ""));

  const previsao = calcularPrevisaoPortal(
    parceiro.indicacoes,
    parceiro.produtos,
    agora,
  );
  const ciclo = cicloAtual(agora);
  const comissaoEstimadaMensal = previsao.total;

  const repassesPagos = parceiro.repasses
    .filter((repasse) => repasse.status === "PAGO")
    .reduce(
      (total, repasse) =>
        total + decimalParaNumero(repasse.valorComissao),
      0,
    );
  const repassesAReceber = parceiro.repasses
    .filter((repasse) => repasse.status !== "PAGO")
    .reduce(
      (total, repasse) =>
        total + decimalParaNumero(repasse.valorComissao),
      0,
    );

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PortalHeader nome={parceiro.nome} />

      <main id="conteudo" className="flex-1">
        <section className="border-b border-zinc-800/70 bg-surface/40">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3.5 py-1.5 text-xs font-medium text-brand">
                  <Handshake className="size-3.5" aria-hidden="true" />
                  Portal do parceiro BCTech
                </span>
                <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl">
                  Olá, {parceiro.nome}
                </h1>
                <p className="mt-1 text-sm text-zinc-400">
                  Código{" "}
                  <span className="font-mono font-semibold text-zinc-200">
                    {codigo}
                  </span>{" "}
                  · {mascararDocumento(parceiro.cpfCnpj)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge label={statusMeta.label} tone={statusMeta.tone} />
              </div>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: "Clientes indicados",
                  value: String(previsao.quantidade),
                  helper: "Indicações ATIVAS dentro da vigência",
                  icon: UsersRound,
                },
                {
                  label: "Comissão estimada/mês",
                  value: formatCurrency(comissaoEstimadaMensal),
                  helper: "Cálculo pelas faixas vigentes",
                  icon: BadgePercent,
                },
                {
                  label: "Repasses recebidos",
                  value: formatCurrency(repassesPagos),
                  helper: "Repasses marcados como pagos",
                  icon: CheckCircle2,
                },
                {
                  label: "Liberado para repasse (Pix dia 10)",
                  value: formatCurrency(repassesAReceber),
                  helper: "Saldo consolidado — não é saque sob demanda",
                  icon: Wallet,
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <article
                    key={item.label}
                    className="rounded-2xl border border-zinc-800 bg-surface p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-zinc-400">{item.label}</p>
                      <Icon
                        className="size-4 text-brand"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-2 text-2xl font-semibold text-zinc-50">
                      {item.value}
                    </p>
                    <p className="mt-1 text-[11px] text-zinc-500">
                      {item.helper}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
          <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
            <article className="relative overflow-hidden rounded-3xl border border-brand/30 bg-gradient-to-br from-[#1a0e33] via-[#0d0819] to-[#07040f] p-5 text-white shadow-2xl shadow-violet-950/20 sm:p-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-violet-500/25 blur-3xl"
              />
              <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-white">
                    <Sparkles className="size-3.5" aria-hidden="true" />
                    PARCEIRO INDICADOR AUTÔNOMO • SEM VÍNCULO EMPREGATÍCIO
                  </p>
                  <div className="mt-4 flex items-center gap-3">
                    <div className="grid aspect-square size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/20 bg-white text-xl font-bold text-[#1a0e33]" aria-label={`Foto de perfil de ${parceiro.nome}`}>
                      {parceiro.nome
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((parte) => parte[0]?.toUpperCase() ?? "")
                        .join("") || "P"}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xl font-bold tracking-tight sm:text-2xl">
                        {parceiro.nome}
                      </p>
                      <p className="mt-1 break-all font-mono text-sm text-white">
                        Código de indicação: {codigo}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="shrink-0 rounded-xl border border-white/20 bg-white p-4">
                  {qrCarteirinha ? (
                    <div
                      role="img"
                      aria-label={`QR Code do link de indicação com código ${codigo}`}
                      className="size-24 overflow-hidden rounded-lg bg-white [&_svg]:size-full"
                      // SVG gerado localmente pela biblioteca qrcode a partir do
                      // link de indicação controlado pelo próprio parceiro.
                      dangerouslySetInnerHTML={{ __html: qrCarteirinha }}
                    />
                  ) : (
                    <span className="grid size-24 place-items-center text-zinc-500">
                      <QrCode className="size-8" aria-hidden="true" />
                    </span>
                  )}
                </div>
              </div>

              <div className="relative mt-6 grid gap-2 border-t border-white/20 pt-4 text-xs text-white">
                <p>
                  <span className="font-semibold text-white/75">Status:</span>{" "}
                  <span className="rounded-full border border-white/30 bg-white/10 px-2 py-0.5 font-bold">{statusMeta.label.toUpperCase()}</span>
                </p>
                <p>
                  <span className="font-semibold text-white/75">Titular:</span>{" "}
                  {mascararDocumento(parceiro.cpfCnpj)}
                </p>
                <p>
                  <span className="font-semibold text-white/75">Chave Pix cadastrada:</span>{" "}
                  {mascararChavePix(parceiro.chavePix)}
                </p>
                <p>
                  <span className="font-semibold text-white/75">Versão do contrato:</span>{" "}
                  {parceiro.contratoVersao}
                </p>
                <p>
                  <span className="font-semibold text-white/75">Data de validação:</span>{" "}
                  {parceiro.contratoAceitoEm
                    ? formatDate(parceiro.contratoAceitoEm, {
                        dateStyle: "short",
                        timeStyle: "short",
                      })
                    : "Não registrada"}
                </p>
                <p>
                  <span className="font-semibold text-white/75">Sistemas habilitados:</span>{" "}
                  {links.length > 0
                    ? links.map((item) => item.nome).join(", ")
                    : "Nenhum sistema ativo no momento"}
                </p>
              </div>

              <p className="relative mt-5 rounded-xl border border-white/25 bg-white/10 p-3 text-xs font-medium leading-relaxed text-white">
                Credencial exclusivamente promocional. Não é crachá de funcionário/CLT nem procuração.
                É proibido receber pagamentos ou emitir recibos em nome da BritosCode.Tech.
              </p>
            </article>

            <div className="space-y-4">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-50">
                  <ExternalLink className="size-4 text-brand" aria-hidden="true" />
                  Seus links de indicação
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Divulgue o link com <span className="font-mono">?ref=CODIGO</span>{" "}
                  ou oriente o cliente a informar o código{" "}
                  <span className="font-mono font-medium text-zinc-200">
                    {codigo}
                  </span>{" "}
                  no cadastro inicial.
                </p>
              </div>

              {links.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-800 bg-surface p-5 text-sm text-zinc-400">
                  Nenhum sistema ativo está vinculado ao seu cadastro agora.
                  Fale com a equipe BCTech para solicitar a habilitação de novos
                  sistemas.
                </div>
              ) : (
                <div className="space-y-3">
                  {links.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-2xl border border-zinc-800 bg-surface p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-zinc-50">
                            {item.nome}
                          </h3>
                          <p className="text-xs text-zinc-400">
                            {item.segmento} · ticket base{" "}
                            {formatCurrency(item.ticketBase)}/mês
                            {item.comissaoCustom !== null
                              ? ` · comissão personalizada ${item.comissaoCustom.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`
                              : ""}
                          </p>
                        </div>
                        <CopyLinkButton
                          value={item.link}
                          label="Copiar link"
                          ariaLabel={`Copiar link de indicação do ${item.nome}`}
                        />
                      </div>
                      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                        {item.qrSvg ? (
                          <div
                            role="img"
                            aria-label={`QR Code do link de indicação para ${item.nome}`}
                            className="size-20 shrink-0 overflow-hidden rounded-xl border border-zinc-800 bg-white p-1.5 [&_svg]:size-full"
                            // SVG gerado localmente pela biblioteca qrcode a
                            // partir do link de indicação do próprio parceiro.
                            dangerouslySetInnerHTML={{ __html: item.qrSvg }}
                          />
                        ) : null}
                        <p className="min-w-0 flex-1 break-all rounded-xl border border-zinc-800 bg-background px-3 py-2 font-mono text-xs text-zinc-300">
                          {item.link}
                        </p>
                      </div>
                      <dl className="mt-3 grid gap-2 text-[11px] text-zinc-500 sm:grid-cols-3">
                        <div>
                          <dt className="inline">Vigência: </dt>
                          <dd className="inline font-medium text-zinc-300">
                            {item.mesesVigencia} meses
                          </dd>
                        </div>
                        <div>
                          <dt className="inline">Cookie: </dt>
                          <dd className="inline font-medium text-zinc-300">
                            {item.diasCookie} dias
                          </dd>
                        </div>
                        <div>
                          <dt className="inline">Unidade: </dt>
                          <dd className="inline font-medium text-zinc-300">
                            {item.regraUnidade}
                          </dd>
                        </div>
                      </dl>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-50">
                  <CalendarDays className="size-4 text-brand" aria-hidden="true" />
                  Minhas indicações e vendas
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Acompanhe o funil de cada cliente indicado. Somente
                  indicações ATIVAS e dentro da vigência entram na comissão.
                </p>
              </div>
              <Link
                href="/parceiros#faq"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-brand transition-colors hover:text-brand/80"
              >
                <FileText className="size-3.5" aria-hidden="true" />
                Regras e contrato
              </Link>
            </div>

            {parceiro.indicacoes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-800 bg-surface p-6 text-sm text-zinc-400">
                Você ainda não tem indicações registradas. Compartilhe seu link
                e acompanhe aqui quando o primeiro cliente aparecer.
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
                <div className="overflow-x-auto lg:overflow-x-visible">
                  <table className="w-full min-w-[860px] table-fixed text-left text-[13px] lg:min-w-0">
                    <caption className="sr-only">
                      Indicações e vendas do parceiro
                    </caption>
                    <colgroup>
                      <col className="w-[22%]" />
                      <col className="w-[14%]" />
                      <col className="w-[15%]" />
                      <col className="w-[15%]" />
                      <col className="w-[20%]" />
                      <col className="w-[14%]" />
                    </colgroup>
                    <thead className="border-b border-zinc-800 bg-surface-elevated/50 text-[11px] uppercase tracking-wider text-zinc-500">
                      <tr>
                        <th scope="col" className="px-3 py-3 font-medium">
                          Cliente
                        </th>
                        <th scope="col" className="px-3 py-3 font-medium">
                          Status
                        </th>
                        <th scope="col" className="px-3 py-3 font-medium">
                          Valor mensal
                        </th>
                        <th scope="col" className="px-3 py-3 font-medium">
                          Sua comissão
                        </th>
                        <th scope="col" className="px-3 py-3 font-medium">
                          Plano / add-ons
                        </th>
                        <th scope="col" className="px-3 py-3 font-medium">
                          Vigência
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70">
                      {parceiro.indicacoes.map((indicacao) => {
                        const statusIndicacao =
                          INDICACAO_STATUS_META[indicacao.status];
                        const comissao = previsao.comissoes.get(indicacao.id);

                        return (
                          <tr key={indicacao.id}>
                            <td className="px-3 py-3 align-top [overflow-wrap:anywhere]">
                              <p className="font-semibold text-zinc-100">
                                {indicacao.clienteNome}
                              </p>
                              <p className="mt-0.5 text-xs leading-snug text-zinc-400">
                                {indicacao.produto.nome} ·{" "}
                                {INDICACAO_ORIGEM_LABELS[indicacao.origem]}
                              </p>
                              {indicacao.revisaoMotivo ? (
                                <p className="mt-0.5 text-[11px] text-zinc-500">
                                  Revisão: {indicacao.revisaoMotivo}
                                </p>
                              ) : null}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 align-top">
                              <StatusBadge
                                label={statusIndicacao.label}
                                tone={statusIndicacao.tone}
                                className="whitespace-nowrap"
                              />
                            </td>
                            <td className="px-3 py-3 align-top text-zinc-300">
                              <span className="whitespace-nowrap">
                                {formatCurrency(
                                  decimalParaNumero(indicacao.valorMensal),
                                )}
                              </span>
                              <p className="mt-0.5 text-xs text-zinc-400 first-letter:uppercase [overflow-wrap:anywhere]">
                                {indicacao.periodicidade || "mensal"}
                              </p>
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 align-top text-zinc-100">
                              {comissao ? (
                                <>
                                  <span className="font-semibold">
                                    {formatCurrency(comissao.comissaoMensal)}
                                  </span>
                                  <span className="block text-xs text-zinc-400">
                                    {comissao.percentual}%
                                  </span>
                                </>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="px-3 py-3 align-top text-xs leading-snug text-zinc-300 [overflow-wrap:anywhere]">
                              <p className="font-semibold">{indicacao.planoNome || "Plano padrão"}</p>
                              {indicacao.addonsResumo ? (
                                <p className="mt-0.5 text-xs leading-snug text-zinc-400">{indicacao.addonsResumo}</p>
                              ) : null}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 align-top text-zinc-300">
                              {indicacao.dataAtivacao
                                ? formatDate(indicacao.dataAtivacao)
                                : "—"}
                              <p className="mt-0.5 text-xs text-zinc-400">
                                até{" "}
                                {indicacao.dataFimVigencia
                                  ? formatDate(indicacao.dataFimVigencia)
                                  : "—"}
                              </p>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          <section className="space-y-4">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-50">
                <Wallet className="size-4 text-brand" aria-hidden="true" />
                Meus repasses Pix
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                Fechamentos do dia 25 ao 24 com pagamento previsto para o dia 10
                do mês seguinte, na chave Pix cadastrada.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-surface p-5 sm:p-6">
              <h3 className="text-base font-semibold text-zinc-100">
                Previsão do ciclo atual
              </h3>
              <dl className="mt-4 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-5">
                <div>
                  <dt className="text-xs text-zinc-400">Período do ciclo atual</dt>
                  <dd className="mt-1 text-sm font-medium text-zinc-100">
                    {formatDate(ciclo.inicioEm)} a {formatDate(ciclo.fimEm)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-400">Fechamento previsto</dt>
                  <dd className="mt-1 text-sm font-medium text-zinc-100">
                    {formatDate(ciclo.fimEm)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-400">Recebimento previsto (Pix)</dt>
                  <dd className="mt-1 text-sm font-medium text-zinc-100">
                    {formatDate(ciclo.pagamentoEm)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-400">Indicações elegíveis</dt>
                  <dd className="mt-1 text-sm font-medium text-zinc-100">
                    {previsao.quantidade}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-400">Total previsto no ciclo</dt>
                  <dd className="mt-1 text-lg font-bold text-brand">
                    {formatCurrency(previsao.total)}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 text-xs leading-relaxed text-zinc-400">
                Valor estimado com base nas indicações ativas e dentro da vigência de
                12 meses, sujeito à confirmação de adimplência no fechamento.
              </p>
            </div>

            {parceiro.repasses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-800 bg-surface p-6 text-sm text-zinc-400">
                Nenhum repasse gerado ainda. Assim que o primeiro ciclo com
                clientes ativos for fechado pela equipe BCTech, ele aparece
                aqui com status, data de pagamento e comprovante.
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-surface">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[920px] text-left text-sm">
                    <caption className="sr-only">
                      Repasses de comissão do parceiro
                    </caption>
                    <thead className="border-b border-zinc-800 bg-surface-elevated/50 text-[11px] uppercase tracking-[0.12em] text-zinc-500">
                      <tr>
                        <th scope="col" className="px-5 py-3 font-medium">
                          Competência
                        </th>
                        <th scope="col" className="px-5 py-3 font-medium">
                          Sistema
                        </th>
                        <th scope="col" className="px-5 py-3 font-medium">
                          Clientes
                        </th>
                        <th scope="col" className="px-5 py-3 font-medium">
                          Base
                        </th>
                        <th scope="col" className="px-5 py-3 font-medium">
                          Comissão
                        </th>
                        <th scope="col" className="px-5 py-3 font-medium">
                          Status
                        </th>
                        <th scope="col" className="px-5 py-3 font-medium">
                          Pago em
                        </th>
                        <th scope="col" className="px-5 py-3 font-medium">
                          Comprovante
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70">
                      {parceiro.repasses.map((repasse) => {
                        const statusCiclo =
                          CICLO_STATUS_META[repasse.status];

                        return (
                          <tr key={repasse.id}>
                            <td className="px-5 py-3.5 font-medium text-zinc-100">
                              {competenciaLabel(repasse.ciclo.mesReferencia)}
                            </td>
                            <td className="px-5 py-3.5 text-zinc-300">
                              {repasse.produto.nome}
                            </td>
                            <td className="px-5 py-3.5 text-zinc-300">
                              {repasse.indicacoesAtivas}
                            </td>
                            <td className="px-5 py-3.5 text-zinc-300">
                              {formatCurrency(
                                decimalParaNumero(repasse.baseCalculo),
                              )}
                            </td>
                            <td className="px-5 py-3.5 font-semibold text-zinc-100">
                              {formatCurrency(
                                decimalParaNumero(repasse.valorComissao),
                              )}
                            </td>
                            <td className="px-5 py-3.5">
                              <StatusBadge
                                label={statusCiclo.label}
                                tone={statusCiclo.tone}
                              />
                            </td>
                            <td className="px-5 py-3.5 text-xs text-zinc-400">
                              {repasse.pagoEm
                                ? formatDate(repasse.pagoEm)
                                : "—"}
                            </td>
                            <td className="px-5 py-3.5 text-xs text-zinc-400">
                              {repasse.comprovanteRef || "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          <section className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-zinc-100">
                  Precisa de ajuda com indicações ou repasses?
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
                  Fale com a equipe BCTech pelo e-mail de suporte ou consulte as
                  regras completas do programa.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/parceiros#faq"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-brand/40 hover:text-zinc-50"
              >
                Perguntas frequentes
              </Link>
              <Link
                href="/parceiros/contrato"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-brand/40 hover:text-zinc-50"
              >
                Contrato vigente
              </Link>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

async function carregarParceiro(id: string) {
  const prisma = requirePrismaClient();

  return prisma.parceiro.findUnique({
    where: { id },
    include: {
      produtos: {
        include: {
          produto: true,
        },
        orderBy: { createdAt: "asc" },
      },
      indicacoes: {
        orderBy: { createdAt: "desc" },
        include: {
          produto: {
            select: {
              id: true,
              nome: true,
              slug: true,
              degrausJson: true,
              mesesVigencia: true,
            },
          },
        },
      },
      repasses: {
        orderBy: { createdAt: "desc" },
        include: {
          ciclo: {
            select: {
              mesReferencia: true,
              inicioEm: true,
              fimEm: true,
              pagamentoEm: true,
            },
          },
          produto: {
            select: {
              nome: true,
            },
          },
        },
      },
    },
  });
}

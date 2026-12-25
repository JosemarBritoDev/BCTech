import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import {
  ArrowRight,
  BadgePercent,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Cookie,
  Handshake,
  QrCode,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  listarProdutosAfiliaveisAtivos,
  type ProdutoAfiliavelPublico,
} from "@/lib/parceiros/catalogo";
import { rotuloFaixaDegrau } from "@/lib/parceiros/calc";
import { normalizarCodigoRef } from "@/lib/parceiros/format";
import { logServerError } from "@/lib/security/log";
import { buildMetadata } from "@/lib/seo";
import { formatCurrency } from "@/lib/utils";
import { ParceiroForm } from "./parceiro-form";
import { ParceiroLoginForm } from "./parceiro-login-form";
import { ParceiroSimulador } from "./parceiro-simulador";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "Programa de Parceiros — indique clientes e receba recorrente",
  description:
    "Indique clientes para os sistemas da BritosCode.Tech e receba comissão recorrente escalonada de 20% a 40%, com apuração do dia 25 ao 24 e pagamento via Pix no dia 10. Cadastro gratuito e multi-sistema.",
  path: "/parceiros",
  keywords: [
    "programa de parceiros",
    "afiliados BCTech",
    "indique clientes",
    "comissão recorrente",
    "parceiro Atos Office",
    "parceiro MyCondo",
    "BritosCode.Tech",
    "BCTech",
  ],
});

type ParceirosPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const REF_COOKIE = "bctech_ref";

function readParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function formatarPercentual(value: number): string {
  return `${value.toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}%`;
}

const regras = [
  {
    icon: BadgePercent,
    title: "Comissão recorrente",
    description:
      "Você recebe todos os meses sobre cada cliente pago e ativo que indicou, dentro do prazo de vigência do sistema (12 meses por padrão).",
  },
  {
    icon: CalendarDays,
    title: "Apuração de 25 a 24",
    description:
      "As faturas efetivamente pagas entre o dia 25 de um mês e o dia 24 do mês seguinte formam o ciclo de fechamento da comissão.",
  },
  {
    icon: Wallet,
    title: "Pagamento no dia 10 via Pix",
    description:
      "O repasse do ciclo é enviado no dia 10 do mês seguinte ao fechamento, exclusivamente para chave Pix do mesmo titular do cadastro.",
  },
  {
    icon: ShieldCheck,
    title: "Revisão excepcional em 7 dias",
    description:
      "Exceções de vínculo podem ser solicitadas em até 7 dias corridos após o cadastro do cliente, com prova objetiva da indicação. A análise é registrada e discricionária.",
  },
  {
    icon: Cookie,
    title: "Cookie de rastreamento",
    description:
      "Seu link com ?ref=CODIGO registra a indicação por 30 dias. O código informado no cadastro inicial tem precedência sobre o cookie.",
  },
  {
    icon: Building2,
    title: "Regra de unidade por sistema",
    description:
      "Cada sistema define o que conta como um cadastro. Unidades, sedes ou imóveis vinculados podem contar como um único cliente, conforme a regra do sistema.",
  },
] as const;

type FaqItem = {
  question: string;
  answer: string;
};

function buildFaq(produtos: readonly ProdutoAfiliavelPublico[]): FaqItem[] {
  const regrasPorSistema =
    produtos.length > 0
      ? ` As regras atuais por sistema são: ${produtos
          .map((produto) => `${produto.nome} — ${produto.regraUnidade}`)
          .join("; ")}.`
      : "";

  return [
    {
      question: "Como o link identifica o cliente que indiquei?",
      answer:
        "O link exclusivo registra a indicação por um cookie de 30 dias. Se o cliente informar um código no cadastro inicial, esse código tem precedência sobre o cookie. A comissão é calculada separadamente por sistema, conforme as regras e faixas exibidas nesta página.",
    },
    {
      question: "Quando o repasse é feito?",
      answer:
        "A apuração considera as faturas pagas do dia 25 ao dia 24. O valor consolidado é repassado via Pix no dia 10 do mês seguinte ao fechamento. Se o dia 10 cair em fim de semana ou feriado, o pagamento é operacionalizado no próximo dia útil.",
    },
    {
      question: "E se o cliente se cadastrar sem meu código ou usar outro código?",
      answer:
        "Sem código nem rastreamento válido, a indicação não é vinculada automaticamente. Se outro código válido for informado no cadastro, ele prevalece; vínculos ou rastreios anteriores também podem impedir uma nova atribuição. Você pode pedir uma revisão excepcional em até 7 dias corridos do cadastro, apresentando comprovação objetiva da indicação.",
    },
    {
      question: "Planos gratuitos ou período de teste geram comissão?",
      answer:
        "Não. Planos gratuitos, testes e períodos de avaliação não geram comissão, mesmo que o cliente venha a contratar depois. A base considera clientes pagos e ativos, e somente faturas efetivamente pagas.",
    },
    {
      question: "Unidades/congregações adicionais geram várias comissões?",
      answer:
        `Não. A comissão incide sobre a conta ou sede principal contratada; unidades incluídas no mesmo pacote não geram comissões adicionais. Por exemplo, congregações incluídas no pacote do AtosOffice contam junto à conta principal.${regrasPorSistema}`,
    },
    {
      question: "O que acontece se um cliente atrasar ou completar 12 meses?",
      answer:
        "Enquanto estiver atrasado, o cliente não entra na base de cálculo; só faturas pagas de clientes ativos geram comissão. Cada indicação gera comissão por até 12 meses a partir da ativação e, ao fim desse prazo, o vínculo com a carteira de indicações é encerrado. Estornos e chargebacks também cancelam a comissão correspondente.",
    },
    {
      question: "Posso pedir revisão do vínculo depois do cadastro? Em quanto tempo?",
      answer:
        "Sim. Solicite a revisão excepcional em até 7 dias corridos após o cadastro do cliente e apresente comprovação objetiva da indicação. A equipe BCTech analisa e registra o pedido; não há vínculo retroativo fora desse prazo.",
    },
    {
      question: "A chave Pix precisa estar no meu CPF ou CNPJ?",
      answer:
        "Sim. A chave Pix deve pertencer ao mesmo titular e documento (CPF ou CNPJ) informado no cadastro do parceiro. Chaves de terceiros ou com titularidade divergente suspendem o repasse até a regularização.",
    },
    {
      question: "Para que serve a carteirinha digital do parceiro e como uso o QR Code?",
      answer:
        "No portal, a carteirinha mostra sua identificação de parceiro e o QR Code do link exclusivo. Compartilhe ou apresente o QR Code para que o cliente abra seu link de indicação. A carteirinha é apenas visual e promocional: não autoriza receber pagamentos ou representar os sistemas e perde a validade se a parceria for suspensa, bloqueada ou encerrada.",
    },
  ];
}

export default async function ParceirosPage({
  searchParams,
}: ParceirosPageProps) {
  const params = await searchParams;
  const modoLogin = readParam(params.modo) === "login";

  let produtos: ProdutoAfiliavelPublico[] = [];
  let erroCarga = false;

  try {
    produtos = await listarProdutosAfiliaveisAtivos();
  } catch (error) {
    erroCarga = true;
    logServerError("[parceiros] Falha ao carregar sistemas afiliáveis:", error);
  }

  const cookieStore = await cookies();
  const refParam = normalizarCodigoRef(readParam(params.ref));
  const refCookie = normalizarCodigoRef(cookieStore.get(REF_COOKIE)?.value ?? "");
  const codigoInicial = /^[A-Z0-9]{3,24}$/.test(refParam)
    ? refParam
    : /^[A-Z0-9]{3,24}$/.test(refCookie)
      ? refCookie
      : "";

  if (modoLogin) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <SiteHeader />
        <main
          id="conteudo"
          className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-14 sm:px-6 lg:px-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(124,58,237,0.18),transparent_65%)]"
          />
          <div className="relative grid w-full max-w-5xl items-center gap-10 lg:grid-cols-[1fr_420px]">
            <div className="hidden lg:block">
              <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3.5 py-1.5 text-xs font-medium text-brand">
                <Handshake className="size-3.5" aria-hidden="true" />
                Portal do parceiro BCTech
              </span>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-zinc-50">
                Acompanhe suas indicações e repasses em um só lugar.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-400">
                Acesse com seu CPF/CNPJ ou e-mail cadastrado para ver seu link
                exclusivo, sua carteirinha digital com QR Code, o funil de
                clientes indicados e o histórico de comissões e repasses Pix.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-zinc-300">
                {[
                  "Links exclusivos por sistema com ?ref=CODIGO",
                  "Carteirinha digital com QR Code para divulgação",
                  "Comissão calculada por degraus e por sistema",
                  "Fechamento 25–24 e repasses via Pix no dia 10",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
                      <Check className="size-3" aria-hidden="true" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <ParceiroLoginForm />
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const faq = buildFaq(produtos);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />

      <main id="conteudo" className="flex-1">
        <section className="relative overflow-hidden border-b border-zinc-800/60 bg-background dark:border-0 dark:bg-[#07040f]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-violet-500/15 blur-[140px] dark:bg-violet-600/25"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-grid-pattern [mask-image:radial-gradient(ellipse_65%_55%_at_50%_0%,black,transparent)] dark:hidden"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)] dark:block"
          />

          <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 lg:px-8 lg:pb-28 lg:pt-24">
            <div className="mx-auto max-w-3xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-4 py-1.5 text-xs font-medium text-brand dark:border-violet-400/30 dark:bg-violet-500/15 dark:text-violet-200">
                <Sparkles className="size-3.5" aria-hidden="true" />
                Programa de Parceiros BCTech · multi-sistema
              </span>

              <h1 className="mt-6 text-balance text-4xl font-extrabold leading-[1.08] tracking-tight text-zinc-50 dark:text-white sm:text-5xl lg:text-6xl">
                Indique clientes.{" "}
                <span className="bg-gradient-to-r from-brand via-fuchsia-400 to-brand bg-clip-text text-transparent dark:from-violet-300 dark:via-fuchsia-300 dark:to-violet-200">
                  Receba recorrentemente.
                </span>
              </h1>

              <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-zinc-300 sm:text-lg dark:text-zinc-400">
                Indique clientes para os sistemas da BritosCode.Tech, como
                Atos Office e MyCondo, com um único cadastro. A BCTech cuida da
                venda, da cobrança e do suporte — e você recebe comissão
                escalonada de até 40% sobre cada cliente ativo, todo mês.
              </p>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                <a
                  href="#cadastro-parceiro"
                  className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-violet-600/25 transition-colors hover:bg-violet-500"
                >
                  Quero ser parceiro
                  <ArrowRight className="size-4" aria-hidden="true" />
                </a>
                <Link
                  href="/parceiros?modo=login"
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-surface/60 px-6 py-3 text-sm font-semibold text-zinc-200 transition-colors hover:border-brand/50 hover:bg-brand/5 hover:text-brand dark:bg-white/5 dark:text-zinc-100 dark:hover:border-violet-400/50 dark:hover:bg-white/10 dark:hover:text-zinc-100"
                >
                  Já sou parceiro
                </Link>
                <a
                  href="#faixas"
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-surface/60 px-6 py-3 text-sm font-semibold text-zinc-200 transition-colors hover:border-brand/50 hover:bg-brand/5 hover:text-brand dark:bg-white/5 dark:text-zinc-100 dark:hover:border-violet-400/50 dark:hover:bg-white/10 dark:hover:text-zinc-100"
                >
                  Ver as faixas
                </a>
              </div>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-zinc-400">
                {[
                  "Comissão recorrente por 12 meses",
                  "Apuração do dia 25 ao 24",
                  "Pix no dia 10",
                  "Revisão excepcional em 7 dias",
                ].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircle2
                      className="size-3.5 text-brand dark:text-violet-300"
                      aria-hidden="true"
                    />
                    {item}
                  </span>
                ))}
              </div>

              {produtos.length > 0 ? (
                <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
                  <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-400 dark:text-zinc-500">
                    Sistemas disponíveis
                  </span>
                  {produtos.map((produto) => (
                    <span
                      key={produto.id}
                      className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-surface/60 px-3.5 py-1.5 text-xs text-zinc-200 dark:border-white/10 dark:bg-white/5 dark:text-zinc-200"
                    >
                      <span className="font-semibold">{produto.nome}</span>
                      <span className="text-zinc-500">·</span>
                      <span className="text-zinc-400">{produto.segmento}</span>
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </section>

        {erroCarga ? (
          <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
            <p
              role="alert"
              className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/5 dark:text-amber-200"
            >
              Não foi possível carregar os sistemas afiliáveis neste momento.
              As regras e o contrato continuam disponíveis; tente novamente em
              instantes para ver as faixas e simular valores.
            </p>
          </div>
        ) : null}

        <section
          id="faixas"
          className="scroll-mt-20 border-b border-zinc-800/70 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
                Comissão escalonada por degraus
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl">
                Cada cliente ocupa um degrau. Cada sistema tem sua tabela.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
                Quanto mais clientes pagos e ativos você mantém, maior o
                percentual dos próximos degraus. As faixas são cadastradas por
                sistema e exibidas aqui automaticamente, inclusive para novos
                sistemas adicionados no painel BCTech.
              </p>
            </div>

            {produtos.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed border-zinc-800 bg-surface p-6 text-sm text-zinc-400">
                Nenhum sistema afiliável ativo para exibir faixas neste momento.
              </div>
            ) : (
              <div className="mt-8 grid gap-5 lg:grid-cols-2">
                {produtos.map((produto) => (
                  <article
                    key={produto.id}
                    className="flex flex-col overflow-hidden rounded-3xl border border-zinc-800 bg-surface"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 p-6">
                      <div>
                        <h3 className="text-lg font-semibold text-zinc-50">
                          {produto.nome}
                        </h3>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          {produto.segmento}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[11px] uppercase tracking-wide text-zinc-500">
                          Ticket base
                        </p>
                        <p className="text-xl font-bold text-zinc-50">
                          {formatCurrency(produto.ticketBase)}
                          <span className="text-xs font-medium text-zinc-400">
                            /mês
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[420px] text-left text-sm">
                        <caption className="sr-only">
                          Faixas de comissão do sistema {produto.nome}
                        </caption>
                        <thead className="border-b border-zinc-800 bg-surface-elevated/50 text-[11px] uppercase tracking-[0.12em] text-zinc-500">
                          <tr>
                            <th scope="col" className="px-6 py-3 font-medium">
                              Faixa de clientes ativos
                            </th>
                            <th scope="col" className="px-6 py-3 font-medium">
                              Comissão
                            </th>
                            <th scope="col" className="px-6 py-3 font-medium">
                              Exemplo por cliente
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800/70">
                          {produto.degraus.map((degrau) => (
                            <tr key={`${degrau.min}-${degrau.max ?? "inf"}`}>
                              <td className="px-6 py-3.5 font-medium text-zinc-100">
                                {rotuloFaixaDegrau(degrau)}
                              </td>
                              <td className="px-6 py-3.5 font-semibold text-brand">
                                {formatarPercentual(degrau.percentual)}
                              </td>
                              <td className="px-6 py-3.5 text-zinc-300">
                                {formatCurrency(
                                  (produto.ticketBase * degrau.percentual) / 100,
                                )}
                                /mês
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <dl className="mt-auto grid gap-3 border-t border-zinc-800 p-6 text-xs sm:grid-cols-3">
                      <div>
                        <dt className="text-zinc-500">Vigência</dt>
                        <dd className="mt-0.5 font-medium text-zinc-200">
                          {produto.mesesVigencia} meses por cliente
                        </dd>
                      </div>
                      <div>
                        <dt className="text-zinc-500">Cookie</dt>
                        <dd className="mt-0.5 font-medium text-zinc-200">
                          {produto.diasCookie} dias
                        </dd>
                      </div>
                      <div>
                        <dt className="text-zinc-500">Regra de unidade</dt>
                        <dd className="mt-0.5 font-medium text-zinc-200">
                          {produto.regraUnidade}
                        </dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>
            )}

            <p className="mt-5 text-xs leading-relaxed text-zinc-500">
              Valores de exemplo calculados sobre o ticket base cadastrado.
              Somente faturas efetivamente pagas, com cliente ativo e dentro da
              vigência, entram na base de cálculo. A BritosCode.Tech pode
              autorizar percentual personalizado para parceiros específicos.
            </p>
          </div>
        </section>

        <section
          id="simulador"
          className="scroll-mt-20 border-b border-zinc-800/70 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
                Simulador interativo
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl">
                Veja sua comissão recorrente mês a mês
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
                Escolha um sistema e arraste o número de clientes ativos para
                ver a comissão mensal, o ganho projetado em 12 meses, a média
                ponderada e o detalhamento degrau por degrau.
              </p>
            </div>
            <ParceiroSimulador produtos={produtos} />
          </div>
        </section>

        <section
          id="guia-comissao"
          className="scroll-mt-20 border-b border-zinc-800/70 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
                Regras em resumo
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl">
                Guia rápido: como sua comissão é calculada
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
                Entenda como os degraus funcionam e confira os principais
                prazos e critérios do programa centralizado de parceiros
                BritosCode.Tech.
              </p>
            </div>

            <div className="mt-8 grid gap-4 lg:grid-cols-2">
              <article className="rounded-2xl border border-zinc-800 bg-surface p-5 sm:p-6">
                <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
                  <BadgePercent className="size-3.5" aria-hidden="true" />
                  Conta escalonada por degraus
                </span>
                <p className="mt-4 text-sm leading-relaxed text-zinc-400">
                  Cada conta paga e ativa ocupa um degrau da sua carteira. O
                  percentual daquele degrau é aplicado sobre a mensalidade
                  correspondente:
                </p>
                <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
                  {[
                    ["1ª à 5ª conta", "20%"],
                    ["6ª à 10ª conta", "30%"],
                    ["Da 11ª em diante", "40%"],
                  ].map(([faixa, percentual]) => (
                    <li
                      key={faixa}
                      className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-background px-3 py-3"
                    >
                      <span className="text-zinc-400">{faixa}</span>
                      <strong className="font-bold text-zinc-900 dark:text-zinc-100">
                        {percentual}
                      </strong>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 rounded-xl border border-violet-200 bg-violet-50 p-4 text-violet-950 dark:border-violet-400/25 dark:bg-violet-950/50 dark:text-violet-50">
                  <p className="text-xs font-bold uppercase tracking-wide text-violet-800 dark:text-violet-200">
                    Exemplo prático · 12 contas de R$ 100/mês
                  </p>
                  <p className="mt-2 text-sm leading-relaxed">
                    5 × R$ 100 × 20% = R$ 100 + 5 × R$ 100 × 30% = R$ 150 +
                    2 × R$ 100 × 40% = R$ 80
                  </p>
                  <p className="mt-2 text-lg font-extrabold">
                    Total: R$ 330 de comissão no mês
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-violet-800 dark:text-violet-200">
                    Exemplo hipotético: todas as contas estão pagas e ativas e
                    têm a mesma mensalidade. As faixas podem ter condições
                    personalizadas quando autorizadas pela BCTech.
                  </p>
                </div>
              </article>

              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  {
                    icon: CalendarDays,
                    title: "12 meses por cliente",
                    description:
                      "Cada indicação gera comissão por 12 meses a partir do cadastro no sistema (data de ativação registrada). Depois desse prazo, o vínculo com a carteira é encerrado.",
                  },
                  {
                    icon: Cookie,
                    title: "Rastreamento de 30 dias",
                    description:
                      "Seu link mantém o cookie por 30 dias. Se um código for informado manualmente no cadastro, ele tem precedência sobre o link.",
                  },
                  {
                    icon: Building2,
                    title: "Conta principal vs. adicionais",
                    description:
                      "A comissão incide apenas sobre a conta ou sede principal contratada. No AtosOffice, congregações incluídas no pacote não geram novas comissões.",
                  },
                  {
                    icon: Wallet,
                    title: "Fechamento e pagamento",
                    description:
                      "O ciclo é apurado do dia 25 ao dia 24, considerando clientes dentro dos 12 meses, ativos e em dia. O repasse via Pix acontece no dia 10.",
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <article
                      key={item.title}
                      className="rounded-2xl border border-zinc-800 bg-surface p-5"
                    >
                      <span className="grid size-9 place-items-center rounded-xl bg-brand/10 text-brand">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <h3 className="mt-3 text-sm font-semibold text-zinc-50">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                        {item.description}
                      </p>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section
          id="regras"
          className="scroll-mt-20 border-b border-zinc-800/70 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
                Regras claras
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl">
                Do clique ao Pix, sem letras miúdas escondidas
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
                Transparência sobre comissão, apuração, pagamento e o que conta
                como indicação válida em cada sistema.
              </p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {regras.map((regra) => {
                const Icon = regra.icon;

                return (
                  <article
                    key={regra.title}
                    className="rounded-2xl border border-zinc-800 bg-surface p-5"
                  >
                    <span className="grid size-10 place-items-center rounded-xl bg-brand/10 text-brand">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-zinc-50">
                      {regra.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                      {regra.description}
                    </p>
                  </article>
                );
              })}
            </div>

            <div className="mt-6 rounded-2xl border border-brand/25 bg-brand/5 p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                  <QrCode className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-zinc-50">
                    Carteirinha digital com QR Code no portal do parceiro
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-400">
                    Parceiros aprovados têm acesso a uma carteirinha digital
                    com o código de indicação e QR Code do link exclusivo. É um
                    recurso visual e promocional de identificação do parceiro
                    autônomo — não é crachá funcional, carteirinha de membro,
                    mandato ou procuração, não autoriza receber pagamentos de
                    clientes e perde validade se a parceria for suspensa ou
                    bloqueada.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="faq"
          className="scroll-mt-20 border-b border-zinc-800/70 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
                Perguntas Frequentes
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl">
                Tudo o que você precisa saber antes de indicar
              </h2>
            </div>

            <div className="mt-8 space-y-3">
              {faq.map((item) => (
                <details
                  key={item.question}
                  name="faq-parceiros"
                  className="group rounded-2xl border border-zinc-800 bg-surface px-5 py-4 open:border-brand/30"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-sm font-semibold text-zinc-100 [&::-webkit-details-marker]:hidden">
                    <span>{item.question}</span>
                    <ChevronDown
                      className="size-4 shrink-0 text-zinc-400 transition-transform group-open:rotate-180 group-open:text-brand"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="mt-3 border-t border-zinc-800 pt-3 text-sm leading-relaxed text-zinc-400">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="cadastro" className="scroll-mt-20 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
                Cadastro de parceiro
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl">
                Pronto para começar a indicar?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
                Preencha seus dados, escolha seu código de indicação e os
                sistemas que deseja divulgar. O cadastro é gratuito e passa por
                aprovação da equipe BCTech antes da liberação do portal.
              </p>
            </div>

            <ParceiroForm produtos={produtos} codigoInicial={codigoInicial} />

            <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-500">
              <Link
                href="/parceiros/contrato"
                className="font-medium text-zinc-300 underline decoration-zinc-600 underline-offset-2 transition-colors hover:text-brand"
              >
                Ler o Contrato de Parceria completo
              </Link>
              <span aria-hidden="true" className="hidden sm:inline">
                •
              </span>
              <Link
                href="/politica-de-privacidade"
                className="transition-colors hover:text-brand"
              >
                Política de Privacidade
              </Link>
              <Link href="/lgpd" className="transition-colors hover:text-brand">
                Portal LGPD
              </Link>
              <span aria-hidden="true" className="hidden sm:inline">
                •
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5" aria-hidden="true" />
                Análise cadastral pela equipe BCTech
              </span>
            </p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

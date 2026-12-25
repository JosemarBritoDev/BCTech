import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText, ShieldCheck } from "lucide-react";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  PARCEIRO_CONTRATO_CLAUSULAS,
  PARCEIRO_CONTRATO_DATA_VIGENCIA,
  PARCEIRO_CONTRATO_TITULO,
  PARCEIRO_CONTRATO_VERSAO,
} from "@/lib/parceiros/contrato";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Contrato de Parceria BCTech",
  description:
    "Contrato vigente do Programa de Parceiros da BritosCode.Tech: comissão escalonada multi-sistema, apuração 25–24, repasses Pix no dia 10, revisão excepcional de 7 dias, LGPD e regras de conduta.",
  path: "/parceiros/contrato",
  keywords: [
    "contrato programa de parceiros",
    "afiliados BCTech",
    "BritosCode.Tech",
    "comissão escalonada",
  ],
});

export default function ContratoParceiroPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />

      <main id="conteudo" className="flex-1">
        <section className="border-b border-zinc-800/70 bg-surface/40">
          <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <Link
              href="/parceiros"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition-colors hover:text-brand"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Voltar para o Programa de Parceiros
            </Link>

            <span className="mt-6 inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3.5 py-1.5 text-xs font-medium text-brand">
              <FileText className="size-3.5" aria-hidden="true" />
              Contrato vigente · versão {PARCEIRO_CONTRATO_VERSAO}
            </span>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-zinc-50 sm:text-4xl">
              {PARCEIRO_CONTRATO_TITULO}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              Vigência desta versão: {PARCEIRO_CONTRATO_DATA_VIGENCIA}. O
              aceite no formulário de cadastro é registrado com a versão do
              contrato, data/hora e endereço IP do parceiro.
            </p>
          </div>
        </section>

        <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="space-y-6">
            {PARCEIRO_CONTRATO_CLAUSULAS.map((clausula) => (
              <section
                key={clausula.titulo}
                className="rounded-2xl border border-zinc-800 bg-surface p-5 sm:p-6"
              >
                <h2 className="text-base font-semibold text-zinc-50">
                  {clausula.titulo}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  {clausula.texto}
                </p>
              </section>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-brand/25 bg-brand/5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                <ShieldCheck className="size-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-zinc-50">
                  Concorda com as condições?
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Volte ao formulário para escolher seus sistemas, definir seu
                  código de indicação e aceitar esta versão do contrato.
                </p>
              </div>
            </div>
            <Link
              href="/parceiros#cadastro-parceiro"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-500"
            >
              Quero ser parceiro
            </Link>
          </div>

          <p className="mt-6 text-xs leading-relaxed text-zinc-500">
            Este documento é público e pode ser consultado antes do cadastro.
            Para dúvidas sobre dados pessoais, consulte a Política de
            Privacidade e o Portal LGPD da BritosCode.Tech.
          </p>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Trash2 } from "lucide-react";

import { AdminFlash } from "@/components/admin/admin-flash";
import { PageHeader } from "@/components/admin/page-header";
import { readStringParam } from "@/lib/admin/helpers";
import { requireAdmin } from "@/lib/auth/session";
import { buscarProdutoAfiliavelPorId } from "@/lib/parceiros/catalogo";
import { requirePrismaClient } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import {
  atualizarProdutoAfiliavelAction,
  excluirProdutoAfiliavelAction,
} from "../actions";
import { ProdutoAfiliavelForm } from "../sistema-form";

export const dynamic = "force-dynamic";

type EditarSistemaPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: Pick<EditarSistemaPageProps, "params">): Promise<Metadata> {
  const { id } = await params;
  const produto = await buscarProdutoAfiliavelPorId(id).catch(() => null);

  return {
    title: produto
      ? `Editar sistema · ${produto.nome}`
      : "Sistema afiliável não encontrado",
    robots: { index: false, follow: false },
  };
}

export default async function EditarSistemaAfiliavelPage({
  params,
  searchParams,
}: EditarSistemaPageProps) {
  await requireAdmin();

  const { id } = await params;
  const query = await searchParams;
  const produto = await buscarProdutoAfiliavelPorId(id);

  if (!produto) {
    notFound();
  }

  const ok = readStringParam(query.ok);
  const erro = readStringParam(query.erro);
  const prisma = requirePrismaClient();
  const uso = await prisma.produtoAfiliavel.findUnique({
    where: { id: produto.id },
    select: {
      _count: {
        select: { parceiros: true, indicacoes: true, repasses: true },
      },
    },
  });
  const emUso = Boolean(
    uso &&
      (uso._count.parceiros > 0 ||
        uso._count.indicacoes > 0 ||
        uso._count.repasses > 0),
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Programa de parceiros · Sistemas"
        title={produto.nome}
        description={`Slug ${produto.slug} · atualizado em ${formatDate(produto.updatedAt, {
          dateStyle: "short",
          timeStyle: "short",
        })}`}
        actions={
          <>
            <Link
              href="/bc-core/parceiros/sistemas"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Voltar
            </Link>
            {produto.ativo ? (
              <a
                href="/parceiros#faixas"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-accent/30 bg-accent/10 px-3 py-2 text-sm font-medium text-accent transition-colors hover:border-accent/50"
              >
                <ExternalLink className="size-4" aria-hidden="true" />
                Ver na página pública
              </a>
            ) : null}
          </>
        }
      />

      <AdminFlash ok={ok} erro={erro} />

      <div className="rounded-2xl border border-zinc-800 bg-surface p-5 sm:p-6">
        <ProdutoAfiliavelForm
          action={atualizarProdutoAfiliavelAction}
          produto={produto}
          submitLabel="Salvar alterações"
        />
      </div>

      <details className="rounded-2xl border border-red-500/25 bg-red-500/5">
        <summary className="cursor-pointer px-5 py-4 text-xs font-semibold text-red-700 dark:text-red-300">
          Excluir sistema afiliável
        </summary>
        <div className="space-y-3 border-t border-red-500/20 p-5">
          {emUso ? (
            <p className="text-xs leading-relaxed text-zinc-400">
              Este sistema já possui parceiros vinculados, indicações ou
              repasses e não pode ser excluído para preservar o histórico.
              Desmarque &quot;Sistema ativo no programa de parceiros&quot; acima
              para ocultá-lo da página pública e do simulador.
            </p>
          ) : (
            <>
              <p className="text-xs leading-relaxed text-zinc-400">
                A exclusão é definitiva e remove os vínculos de parceiros com
                este sistema. Só é permitida porque ainda não há parceiros,
                indicações ou repasses registrados.
              </p>
              <form action={excluirProdutoAfiliavelAction}>
                <input type="hidden" name="id" value={produto.id} />
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-500/20 dark:border-red-400/30 dark:text-red-300"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  Excluir sistema definitivamente
                </button>
              </form>
            </>
          )}
        </div>
      </details>
    </div>
  );
}

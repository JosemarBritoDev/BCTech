"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Link2,
  Pencil,
  Plus,
  Radar,
} from "lucide-react";

import { EmptyState } from "@/components/admin/empty-state";
import {
  AdminField,
  AdminFormError,
  AdminSubmitButton,
  adminFieldClass,
} from "@/components/admin/form";
import { StatusBadge } from "@/components/status-badge";
import type { ProspeccaoLeadStatus } from "@/generated/prisma/enums";
import { NOVO_PRODUTO_VALUE } from "@/lib/admin/prospeccao-schemas";
import { buildProspeccaoHref } from "@/lib/admin/prospeccao-ui";
import { slugNoEscopoProspeccao } from "@/lib/prospeccao/escopo";
import { cn } from "@/lib/utils";
import {
  atualizarSistemaAction,
  criarSistemaAction,
  type ProspeccaoSistemaActionState,
} from "./actions";
import { Modal } from "./modal";

export type SistemaPainel = {
  id: string;
  nome: string;
  slug: string;
  ativo: boolean;
  urlSistema: string;
  publicoAlvo: string;
  doresResolvidas: string;
  instrucoesSdr: string;
  produtoId: string | null;
  produto: { id: string; name: string; slug: string } | null;
  campanhasCount: number;
};

export type ProdutoOpcao = {
  id: string;
  name: string;
  slug: string;
};

type SystemsBarProps = {
  sistemas: SistemaPainel[];
  produtos: ProdutoOpcao[];
  sistemaAtualId: string | null;
  campanhaAtualId: string | null;
  statusAtual: ProspeccaoLeadStatus | null;
};

const buttonPrimaryClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-60";

const buttonSecondaryClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-brand/40 hover:text-brand disabled:cursor-not-allowed disabled:opacity-60";

const emptyState: ProspeccaoSistemaActionState = { error: null };

export function SystemsBar({
  sistemas,
  produtos,
  sistemaAtualId,
  campanhaAtualId,
  statusAtual,
}: SystemsBarProps) {
  const router = useRouter();
  const [modalAberto, setModalAberto] = useState(false);
  const [editando, setEditando] = useState<SistemaPainel | null>(null);

  const abrirNovo = useCallback(() => {
    setEditando(null);
    setModalAberto(true);
  }, []);

  const abrirEdicao = useCallback((sistema: SistemaPainel) => {
    setEditando(sistema);
    setModalAberto(true);
  }, []);

  const fechar = useCallback(() => {
    setModalAberto(false);
  }, []);

  const aoSalvar = useCallback(() => {
    setModalAberto(false);
    router.refresh();
  }, [router]);

  return (
    <section aria-labelledby="prospeccao-sistemas-titulo" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
            <Link2 className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="prospeccao-sistemas-titulo"
              className="text-balance text-base font-semibold text-zinc-100"
            >
              Sistemas linkados
            </h2>
            <p className="mt-0.5 text-pretty text-xs text-zinc-400">
              Catálogo dinâmico usado pelo SDR. Cada sistema tem oferta, dores e
              instruções próprias.
            </p>
          </div>
        </div>

        <button type="button" onClick={abrirNovo} className={buttonPrimaryClass}>
          <Plus className="size-4" aria-hidden="true" />
          Adicionar / Linkar Sistema
        </button>
      </div>

      {sistemas.length === 0 ? (
        <EmptyState
          icon={Radar}
          title="Nenhum sistema de prospecção cadastrado"
          description="Cadastre o primeiro sistema com público-alvo, dores resolvidas e instruções do agente. O Atos Office só aparece aqui se existir no banco."
          action={
            <button type="button" onClick={abrirNovo} className={buttonPrimaryClass}>
              <Plus className="size-4" aria-hidden="true" />
              Cadastrar sistema
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          <p className="text-[11px] text-zinc-500">
            {sistemas.length} sistema{sistemas.length === 1 ? "" : "s"} no
            catálogo. Use o filtro na área de leads para focar em um sistema.
          </p>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {sistemas.map((sistema) => {
              const selecionado = sistema.id === sistemaAtualId;
              const href = `${buildProspeccaoHref({
                sistema: sistema.id,
                campanha:
                  sistema.id === sistemaAtualId ? campanhaAtualId : null,
                status: statusAtual,
              })}#leads`;

              return (
                <article
                  key={sistema.id}
                  className={cn(
                    "flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-colors",
                    sistema.ativo
                      ? "border-brand/40 bg-brand/[0.04] shadow-lg shadow-brand/10"
                      : "border-zinc-800 bg-background/40",
                    selecionado && "ring-1 ring-brand/40",
                  )}
                >
                  <Link
                    href={href}
                    aria-current={selecionado ? "page" : undefined}
                    className="min-w-0 rounded-xl outline-offset-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-zinc-100">
                          {sistema.nome}
                        </h3>
                        <p className="mt-0.5 truncate text-xs text-zinc-500">
                          {sistema.produto
                            ? `Produto: ${sistema.produto.name}`
                            : "Sem produto vinculado"}
                        </p>
                      </div>
                      <StatusBadge
                        label={sistema.ativo ? "Ativo" : "Inativo"}
                        tone={sistema.ativo ? "accent" : "zinc"}
                      />
                    </div>

                    <p className="mt-3 text-[11px] text-zinc-500">
                      {sistema.campanhasCount} campanha
                      {sistema.campanhasCount === 1 ? "" : "s"} · slug{" "}
                      <span className="font-mono text-zinc-400">
                        {sistema.slug}
                      </span>
                    </p>

                    {selecionado ? (
                      <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-2 py-1 text-[11px] font-medium text-brand">
                        <CheckCircle2 className="size-3" aria-hidden="true" />
                        Filtro ativo no funil
                      </p>
                    ) : null}
                  </Link>

                  <div className="flex items-center justify-between gap-2 border-t border-zinc-800/70 pt-3">
                    <button
                      type="button"
                      onClick={() => abrirEdicao(sistema)}
                      aria-label={`Editar sistema ${sistema.nome}`}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs text-zinc-400 transition-colors hover:bg-surface-elevated hover:text-brand"
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                      Editar
                    </button>
                    <Link
                      href={href}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs text-zinc-400 transition-colors hover:bg-surface-elevated hover:text-zinc-100"
                    >
                      Ver leads
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      <Modal
        open={modalAberto}
        onClose={fechar}
        title={editando ? "Editar sistema" : "Adicionar / linkar sistema"}
        description={
          editando
            ? "O slug do sistema é preservado. Alterações valem para as próximas mensagens do SDR."
            : "O slug é gerado a partir do nome e usado como identificador interno."
        }
        size="xl"
      >
        <SistemaForm
          key={editando?.id ?? "novo"}
          sistema={editando}
          produtos={produtos}
          onSaved={aoSalvar}
          onCancel={fechar}
        />
      </Modal>
    </section>
  );
}

type SistemaFormProps = {
  sistema: SistemaPainel | null;
  produtos: ProdutoOpcao[];
  onSaved: () => void;
  onCancel: () => void;
};

function SistemaForm({
  sistema,
  produtos,
  onSaved,
  onCancel,
}: SistemaFormProps) {
  const action = sistema ? atualizarSistemaAction : criarSistemaAction;
  const [state, formAction, pending] = useActionState<
    ProspeccaoSistemaActionState,
    FormData
  >(action, emptyState);
  const [produtoSelecionado, setProdutoSelecionado] = useState(
    sistema?.produtoId ?? "",
  );

  useEffect(() => {
    if (state.ok) {
      onSaved();
    }
  }, [state.ok, onSaved]);

  const criandoProduto = produtoSelecionado === NOVO_PRODUTO_VALUE;
  // Trava visual: apenas o Atos Office pode permanecer ativo para prospecção.
  // A Server Action repete a validação, então o bloqueio não depende da UI.
  const podeFicarAtivo = Boolean(
    sistema && slugNoEscopoProspeccao(sistema.slug),
  );
  const hintSituacao = sistema
    ? podeFicarAtivo
      ? "Sistemas inativos não recebem novas campanhas."
      : "A prospecção está limitada ao Atos Office. Este sistema permanece inativo."
    : "Novos sistemas entram inativos; apenas o Atos Office pode prospectar.";

  return (
    <form action={formAction} aria-busy={pending} className="space-y-4">
      {sistema ? <input type="hidden" name="id" value={sistema.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label="Nome do sistema" htmlFor="prospeccao-sistema-nome" required>
          <input
            id="prospeccao-sistema-nome"
            name="nome"
            type="text"
            required
            minLength={2}
            maxLength={120}
            defaultValue={sistema?.nome ?? ""}
            disabled={pending}
            placeholder="Ex.: Atos Office"
            className={adminFieldClass}
          />
        </AdminField>

        <AdminField
          label="Slug"
          htmlFor="prospeccao-sistema-slug"
          hint={
            sistema
              ? "Preservado para manter referências existentes."
              : "Gerado automaticamente a partir do nome."
          }
        >
          <input
            id="prospeccao-sistema-slug"
            type="text"
            value={sistema?.slug ?? "gerado-automaticamente"}
            readOnly
            className={`${adminFieldClass} cursor-not-allowed font-mono text-zinc-400`}
          />
        </AdminField>
      </div>

      <AdminField
        label="URL do sistema"
        htmlFor="prospeccao-sistema-url"
        required
        hint="Endereço público usado como referência na abordagem e no produto rascunho."
      >
        <input
          id="prospeccao-sistema-url"
          name="urlSistema"
          type="url"
          required
          minLength={10}
          maxLength={500}
          defaultValue={sistema?.urlSistema ?? ""}
          disabled={pending}
          placeholder="https://..."
          className={adminFieldClass}
        />
      </AdminField>

      <AdminField label="Público-alvo" htmlFor="prospeccao-sistema-publico" required>
        <textarea
          id="prospeccao-sistema-publico"
          name="publicoAlvo"
          rows={3}
          required
          minLength={10}
          maxLength={2000}
          defaultValue={sistema?.publicoAlvo ?? ""}
          disabled={pending}
          placeholder="Quem é o comprador ideal, porte e contexto."
          className={`${adminFieldClass} resize-y`}
        />
      </AdminField>

      <AdminField
        label="Dores resolvidas"
        htmlFor="prospeccao-sistema-dores"
        required
        hint="Problemas reais do dia a dia que o sistema resolve."
      >
        <textarea
          id="prospeccao-sistema-dores"
          name="doresResolvidas"
          rows={4}
          required
          minLength={10}
          maxLength={4000}
          defaultValue={sistema?.doresResolvidas ?? ""}
          disabled={pending}
          className={`${adminFieldClass} resize-y`}
        />
      </AdminField>

      <AdminField
        label="Instruções para o agente SDR"
        htmlFor="prospeccao-sistema-instrucoes"
        required
        hint="Regras de condução, o que nunca prometer e quando transferir para humano."
      >
        <textarea
          id="prospeccao-sistema-instrucoes"
          name="instrucoesSdr"
          rows={6}
          required
          minLength={10}
          maxLength={8000}
          defaultValue={sistema?.instrucoesSdr ?? ""}
          disabled={pending}
          className={`${adminFieldClass} resize-y`}
        />
      </AdminField>

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField
          label="Produto vinculado"
          htmlFor="prospeccao-sistema-produto"
          hint="O vínculo liga o sistema de prospecção ao catálogo público."
        >
          <select
            id="prospeccao-sistema-produto"
            name="produtoId"
            value={produtoSelecionado}
            onChange={(event) => setProdutoSelecionado(event.target.value)}
            disabled={pending}
            className={adminFieldClass}
          >
            <option value="">Sem vínculo</option>
            {produtos.map((produto) => (
              <option key={produto.id} value={produto.id}>
                {produto.name} ({produto.slug})
              </option>
            ))}
            <option value={NOVO_PRODUTO_VALUE}>
              Criar novo produto (rascunho)
            </option>
          </select>
        </AdminField>

        <AdminField
          label="Situação"
          htmlFor="prospeccao-sistema-ativo"
          hint={hintSituacao}
        >
          <label
            htmlFor="prospeccao-sistema-ativo"
            className="flex min-h-10 items-center gap-2.5 rounded-xl border border-zinc-800 bg-background px-3 py-2.5 text-sm text-zinc-300"
          >
            <input
              id="prospeccao-sistema-ativo"
              name="ativo"
              type="checkbox"
              defaultChecked={podeFicarAtivo && (sistema?.ativo ?? false)}
              disabled={pending || !podeFicarAtivo}
              className="size-4 accent-[var(--brand)]"
            />
            {podeFicarAtivo
              ? "Ativo para prospecção"
              : "Fora do escopo comercial"}
          </label>
        </AdminField>
      </div>

      {criandoProduto ? (
        <fieldset className="space-y-4 rounded-xl border border-brand/30 bg-brand/5 p-4">
          <legend className="px-1 text-xs font-semibold text-brand">
            Novo produto em rascunho
          </legend>
          <p className="text-pretty text-xs text-zinc-400">
            O produto será criado publicado apenas no backoffice
            (<span className="font-medium text-zinc-300">published: false</span>)
            e vinculado ao sistema na mesma transação.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField
              label="Nome do produto"
              htmlFor="prospeccao-produto-nome"
              required
            >
              <input
                id="prospeccao-produto-nome"
                name="produtoNome"
                type="text"
                required={criandoProduto}
                minLength={2}
                maxLength={120}
                defaultValue={sistema?.nome ?? ""}
                disabled={pending}
                className={adminFieldClass}
              />
            </AdminField>

            <AdminField
              label="Slug do produto"
              htmlFor="prospeccao-produto-slug"
              required
              hint="Letras minúsculas, números e hífens."
            >
              <input
                id="prospeccao-produto-slug"
                name="produtoSlug"
                type="text"
                required={criandoProduto}
                minLength={3}
                maxLength={80}
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                disabled={pending}
                placeholder="meu-sistema"
                className={adminFieldClass}
              />
            </AdminField>
          </div>

          <AdminField
            label="Descrição pública"
            htmlFor="prospeccao-produto-descricao"
            required
            hint="Aparece na vitrine quando o produto for publicado."
          >
            <textarea
              id="prospeccao-produto-descricao"
              name="produtoDescricao"
              rows={3}
              required={criandoProduto}
              minLength={10}
              maxLength={2000}
              disabled={pending}
              className={`${adminFieldClass} resize-y`}
            />
          </AdminField>
        </fieldset>
      ) : null}

      <AdminFormError message={state.error} />

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-zinc-800 pt-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className={buttonSecondaryClass}
        >
          Cancelar
        </button>
        <AdminSubmitButton
          pending={pending}
          label={sistema ? "Salvar sistema" : "Criar sistema"}
          pendingLabel="Salvando..."
        />
      </div>
    </form>
  );
}

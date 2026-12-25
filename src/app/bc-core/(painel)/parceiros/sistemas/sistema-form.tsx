"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";

import {
  AdminField,
  AdminFormError,
  AdminSubmitButton,
  adminFieldClass,
} from "@/components/admin/form";
import { DEGRAUS_PADRAO } from "@/lib/parceiros/calc";
import type { ProdutoAfiliavelDetalhe } from "@/lib/parceiros/catalogo";
import type { ProdutoAfiliavelActionState } from "./actions";

const initialState: ProdutoAfiliavelActionState = { error: null };

type ProdutoAfiliavelFormProps = {
  action: (
    state: ProdutoAfiliavelActionState,
    formData: FormData,
  ) => Promise<ProdutoAfiliavelActionState>;
  produto?: ProdutoAfiliavelDetalhe;
  submitLabel: string;
};

export function ProdutoAfiliavelForm({
  action,
  produto,
  submitLabel,
}: ProdutoAfiliavelFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  const degrausIniciais = produto
    ? JSON.stringify(produto.degraus, null, 2)
    : JSON.stringify(DEGRAUS_PADRAO, null, 2);

  return (
    <form action={formAction} className="space-y-5">
      {produto ? <input type="hidden" name="id" value={produto.id} /> : null}

      <AdminFormError message={state.error} />

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label="Nome do sistema" htmlFor="afiliavel-nome" required>
          <input
            id="afiliavel-nome"
            name="nome"
            type="text"
            required
            minLength={2}
            maxLength={120}
            defaultValue={produto?.nome ?? ""}
            disabled={isPending}
            placeholder="Ex.: Atos Office"
            className={adminFieldClass}
          />
        </AdminField>

        <AdminField
          label="Slug"
          htmlFor="afiliavel-slug"
          required
          hint="Identificador único em letras minúsculas, números e hífens."
        >
          <input
            id="afiliavel-slug"
            name="slug"
            type="text"
            required
            minLength={3}
            maxLength={60}
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            defaultValue={produto?.slug ?? ""}
            disabled={isPending}
            placeholder="atosoffice"
            className={adminFieldClass}
          />
        </AdminField>

        <AdminField label="Segmento" htmlFor="afiliavel-segmento" required>
          <input
            id="afiliavel-segmento"
            name="segmento"
            type="text"
            required
            minLength={2}
            maxLength={80}
            defaultValue={produto?.segmento ?? ""}
            disabled={isPending}
            placeholder="Ex.: Igrejas e ministérios"
            className={adminFieldClass}
          />
        </AdminField>

        <AdminField
          label="URL de destino"
          htmlFor="afiliavel-url"
          required
          hint="Onde o link ?ref=CODIGO aponta. Use http:// ou https://."
        >
          <input
            id="afiliavel-url"
            name="urlDestino"
            type="url"
            required
            minLength={10}
            maxLength={500}
            defaultValue={produto?.urlDestino ?? ""}
            disabled={isPending}
            placeholder="https://atosoffice.com"
            className={adminFieldClass}
          />
        </AdminField>

        <AdminField
          label="Ticket base mensal (R$)"
          htmlFor="afiliavel-ticket"
          required
          hint="Valor de referência usado no simulador público e no cálculo de exemplo."
        >
          <input
            id="afiliavel-ticket"
            name="ticketBaseDecimal"
            type="text"
            inputMode="decimal"
            required
            defaultValue={
              produto
                ? produto.ticketBase.toLocaleString("pt-BR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })
                : "97,00"
            }
            disabled={isPending}
            placeholder="97,00"
            className={adminFieldClass}
          />
        </AdminField>

        <AdminField
          label="Regra de unidade"
          htmlFor="afiliavel-regra"
          required
          hint="O que conta como um único cadastro para fins de degrau."
        >
          <input
            id="afiliavel-regra"
            name="regraUnidade"
            type="text"
            required
            minLength={3}
            maxLength={240}
            defaultValue={produto?.regraUnidade ?? ""}
            disabled={isPending}
            placeholder="1 sede + congregações = 1 cadastro"
            className={adminFieldClass}
          />
        </AdminField>

        <AdminField
          label="Vigência da comissão (meses)"
          htmlFor="afiliavel-meses"
          required
          hint="Prazo de recorrência por cliente ativado."
        >
          <input
            id="afiliavel-meses"
            name="mesesVigencia"
            type="number"
            inputMode="numeric"
            required
            min={1}
            max={60}
            step={1}
            defaultValue={produto?.mesesVigencia ?? 12}
            disabled={isPending}
            className={adminFieldClass}
          />
        </AdminField>

        <AdminField
          label="Cookie de rastreamento (dias)"
          htmlFor="afiliavel-cookie"
          required
          hint="Prazo em dias para o cookie do link de indicação."
        >
          <input
            id="afiliavel-cookie"
            name="diasCookie"
            type="number"
            inputMode="numeric"
            required
            min={1}
            max={365}
            step={1}
            defaultValue={produto?.diasCookie ?? 30}
            disabled={isPending}
            className={adminFieldClass}
          />
        </AdminField>
      </div>

      <AdminField
        label="Faixas de comissão (JSON)"
        htmlFor="afiliavel-degraus"
        required
        hint='Lista contínua começando em 1, com o último degrau sem limite (max: null). Ex.: [{"min":1,"max":5,"percentual":20},{"min":6,"max":10,"percentual":30},{"min":11,"max":null,"percentual":40}]'
      >
        <textarea
          id="afiliavel-degraus"
          name="degrausJson"
          rows={9}
          required
          defaultValue={degrausIniciais}
          disabled={isPending}
          spellCheck={false}
          className={`${adminFieldClass} font-mono text-xs`}
        />
      </AdminField>

      <AdminField
        label="Disponibilidade pública"
        htmlFor="afiliavel-ativo"
        hint="Desmarque para ocultar o sistema da página /parceiros e do simulador."
      >
        <label
          htmlFor="afiliavel-ativo"
          className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-background px-3 py-2.5 text-sm text-zinc-300"
        >
          <input
            id="afiliavel-ativo"
            name="ativo"
            type="checkbox"
            defaultChecked={produto?.ativo ?? true}
            disabled={isPending}
            className="size-4 accent-[var(--brand)]"
          />
          Sistema ativo no programa de parceiros
        </label>
      </AdminField>

      <div className="flex justify-end border-t border-zinc-800 pt-4">
        <AdminSubmitButton
          pending={isPending}
          label={submitLabel}
          pendingLabel="Salvando sistema..."
          icon={Save}
        />
      </div>
    </form>
  );
}

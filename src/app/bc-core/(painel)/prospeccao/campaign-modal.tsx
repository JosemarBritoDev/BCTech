"use client";

import {
  useActionState,
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Plus, Search, TriangleAlert } from "lucide-react";

import {
  AdminField,
  AdminFormError,
  AdminSubmitButton,
  adminFieldClass,
} from "@/components/admin/form";
import {
  garimpoRespostaSchema,
  type GarimpoResposta,
} from "@/lib/admin/prospeccao-schemas";
import { buildProspeccaoHref } from "@/lib/admin/prospeccao-ui";
import {
  criarCampanhaAction,
  type ProspeccaoCampanhaActionState,
} from "./actions";
import { Modal } from "./modal";

type SistemaAtivo = {
  id: string;
  nome: string;
};

type CampaignModalProps = {
  sistemas: SistemaAtivo[];
  sistemaPadraoId: string | null;
};

type FonteBusca = "GOOGLE_MAPS" | "RECEITA_FEDERAL";

type GarimpoPayloadBase = {
  fonte: FonteBusca;
  uf?: string;
  cnae?: string;
  cnpjs?: string[];
};

type BuscaState =
  | { fase: "ociosa" }
  | { fase: "executando" }
  | { fase: "sucesso"; resumo: GarimpoResposta }
  | { fase: "erro"; mensagem: string }
  | { fase: "nao-executada" };

const initialState: ProspeccaoCampanhaActionState = { error: null };

const buttonPrimaryClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-zinc-800 px-3 py-2 text-sm font-medium text-zinc-300 transition-colors hover:border-brand/40 hover:text-brand disabled:cursor-not-allowed disabled:opacity-60";

function parseCnpjs(raw: string): string[] {
  return raw
    .split(/[\s,;]+/)
    .map((value) => value.replace(/\D/g, ""))
    .filter(Boolean);
}

function mensagemSegura(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const error = (payload as Record<string, unknown>).error;

  if (typeof error !== "string") {
    return null;
  }

  const trimmed = error.trim();

  if (!trimmed || trimmed.length > 300 || /[<>{}\r\n]/.test(trimmed)) {
    return null;
  }

  return trimmed;
}

function mensagemHttp(status: number, payload: unknown): string {
  if (status === 401) {
    return "Sessão de API expirada. Saia e entre novamente no painel.";
  }

  if (status === 409) {
    return "A campanha não está ativa. Reative a campanha antes de executar a busca.";
  }

  const segura = mensagemSegura(payload);

  if (status === 400) {
    return (
      segura ??
      "A busca foi recusada: revise os campos avançados e tente novamente."
    );
  }

  if (status === 422 || status === 429 || status === 502 || status === 503) {
    return (
      segura ??
      "A busca inicial não pôde ser executada agora. Tente novamente em instantes."
    );
  }

  return "Não foi possível executar a busca inicial. Tente novamente em instantes.";
}

export function CampaignModal({
  sistemas,
  sistemaPadraoId,
}: CampaignModalProps) {
  const [aberto, setAberto] = useState(false);
  const sistemaPadrao =
    sistemas.find((sistema) => sistema.id === sistemaPadraoId)?.id ??
    sistemas[0]?.id ??
    "";

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        className={buttonPrimaryClass}
      >
        <Plus className="size-4" aria-hidden="true" />
        Nova campanha
      </button>

      <Modal
        open={aberto}
        onClose={() => setAberto(false)}
        title="Nova campanha & garimpo"
        description="Crie a campanha e, se quiser, dispare a busca inicial de empresas agora."
        size="lg"
      >
        <CampanhaForm
          sistemas={sistemas}
          sistemaPadrao={sistemaPadrao}
          onClose={() => setAberto(false)}
        />
      </Modal>
    </>
  );
}

type CampanhaFormProps = {
  sistemas: SistemaAtivo[];
  sistemaPadrao: string;
  onClose: () => void;
};

function CampanhaForm({
  sistemas,
  sistemaPadrao,
  onClose,
}: CampanhaFormProps) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<
    ProspeccaoCampanhaActionState,
    FormData
  >(criarCampanhaAction, initialState);
  const [fonte, setFonte] = useState<FonteBusca>("GOOGLE_MAPS");
  const [buscaMarcada, setBuscaMarcada] = useState(true);
  const [busca, setBusca] = useState<BuscaState>({ fase: "ociosa" });
  const [erroLocal, setErroLocal] = useState<string | null>(null);
  const buscaMarcadaRef = useRef(true);
  const payloadRef = useRef<GarimpoPayloadBase>({ fonte: "GOOGLE_MAPS" });
  const ultimaCampanhaRef = useRef<string | null>(null);

  const executarBusca = useCallback(
    async (campanhaId: string) => {
      const payloadBase = payloadRef.current;
      const cnpjs = payloadBase.cnpjs ?? [];

      if (payloadBase.fonte === "RECEITA_FEDERAL") {
        if (payloadBase.uf && !/^[A-Z]{2}$/.test(payloadBase.uf)) {
          setBusca({ fase: "erro", mensagem: "UF deve ter 2 letras." });
          return;
        }

        if (payloadBase.cnae && !/^\d{7}$/.test(payloadBase.cnae)) {
          setBusca({
            fase: "erro",
            mensagem: "CNAE deve ter exatamente 7 dígitos.",
          });
          return;
        }

        if (cnpjs.length > 50) {
          setBusca({
            fase: "erro",
            mensagem: "Informe no máximo 50 CNPJs por busca.",
          });
          return;
        }

        if (cnpjs.some((cnpj) => !/^\d{14}$/.test(cnpj))) {
          setBusca({
            fase: "erro",
            mensagem: "Cada CNPJ deve ter 14 dígitos.",
          });
          return;
        }
      }

      setBusca({ fase: "executando" });

      try {
        const response = await fetch(
          "/api/bc-core/prospeccao/garimpar",
          {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ campanhaId, ...payloadBase }),
          },
        );

        const payload: unknown = await response
          .json()
          .catch(() => null);

        if (!response.ok) {
          setBusca({
            fase: "erro",
            mensagem: mensagemHttp(response.status, payload),
          });
          return;
        }

        const parsed = garimpoRespostaSchema.safeParse(payload);

        if (!parsed.success) {
          setBusca({
            fase: "erro",
            mensagem:
              "O servidor respondeu em um formato inesperado. Atualize a página e tente novamente.",
          });
          return;
        }

        setBusca({ fase: "sucesso", resumo: parsed.data });
        router.refresh();
      } catch {
        setBusca({
          fase: "erro",
          mensagem:
            "Não foi possível falar com o servidor para executar a busca. Verifique a conexão e tente novamente.",
        });
      }
    },
    [router],
  );

  useEffect(() => {
    if (!state.campanhaId || ultimaCampanhaRef.current === state.campanhaId) {
      return;
    }

    ultimaCampanhaRef.current = state.campanhaId;
    router.refresh();

    if (!buscaMarcadaRef.current) {
      setBusca({ fase: "nao-executada" });
      return;
    }

    void executarBusca(state.campanhaId);
  }, [state.campanhaId, router, executarBusca]);

  function capturarPayload(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const fonteValue: FonteBusca =
      formData.get("fonte") === "RECEITA_FEDERAL"
        ? "RECEITA_FEDERAL"
        : "GOOGLE_MAPS";
    const uf = String(formData.get("uf") ?? "")
      .trim()
      .toUpperCase();
    const cnae = String(formData.get("cnae") ?? "").replace(/\D/g, "");
    const cnpjs = parseCnpjs(String(formData.get("cnpjs") ?? ""));

    buscaMarcadaRef.current = formData.get("executarBusca") === "on";
    payloadRef.current = {
      fonte: fonteValue,
      ...(uf ? { uf } : {}),
      ...(cnae ? { cnae } : {}),
      ...(cnpjs.length > 0 ? { cnpjs } : {}),
    };
    setErroLocal(null);
    setBusca({ fase: "ociosa" });
  }

  const campanhaCriada = Boolean(state.campanhaId);
  const sistemaId = state.sistemaId;

  if (sistemas.length === 0) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
          <p className="text-sm font-medium text-amber-700 dark:text-amber-300">
            Nenhum sistema ativo para prospecção.
          </p>
          <p className="mt-1 text-pretty text-xs text-zinc-400">
            Cadastre ou reative um sistema na barra de sistemas antes de criar
            uma campanha.
          </p>
        </div>
        <div className="flex justify-end">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>
            Fechar
          </button>
        </div>
      </div>
    );
  }

  if (campanhaCriada) {
    return (
      <div className="space-y-4" aria-live="polite">
        <div className="flex items-start gap-3 rounded-xl border border-accent/30 bg-accent/5 p-4">
          <CheckCircle2
            className="mt-0.5 size-5 shrink-0 text-accent"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-medium text-accent">
              Campanha criada
            </p>
            <p className="mt-0.5 text-pretty text-xs text-zinc-400">
              {state.campanhaNome ?? "Nova campanha"} · status ativo.
            </p>
          </div>
        </div>

        {busca.fase === "executando" ? (
          <div className="rounded-xl border border-zinc-800 bg-surface-elevated/40 p-4">
            <p className="flex items-center gap-2 text-sm text-zinc-200">
              <Search className="size-4 text-brand" aria-hidden="true" />
              Executando a busca inicial...
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Isso pode levar alguns segundos. Não feche o painel.
            </p>
          </div>
        ) : null}

        {busca.fase === "nao-executada" ? (
          <p className="rounded-xl border border-zinc-800 bg-background/40 p-4 text-pretty text-xs text-zinc-400">
            A busca inicial não foi executada porque a opção foi desmarcada. A
            campanha já está criada e pode receber leads em uma próxima busca.
          </p>
        ) : null}

        {busca.fase === "erro" ? (
          <div className="space-y-3 rounded-xl border border-red-500/30 bg-red-500/5 p-4">
            <p
              role="alert"
              className="text-pretty text-xs leading-relaxed text-red-700 dark:text-red-300"
            >
              {busca.mensagem}
            </p>
            <button
              type="button"
              onClick={() => {
                if (state.campanhaId) {
                  void executarBusca(state.campanhaId);
                }
              }}
              className={secondaryButtonClass}
            >
              <Search className="size-4" aria-hidden="true" />
              Tentar busca novamente
            </button>
            <p className="text-[11px] text-zinc-500">
              A campanha não será recriada. A nova tentativa usa os mesmos dados
              desta busca.
            </p>
          </div>
        ) : null}

        {busca.fase === "sucesso" ? (
          <div className="space-y-3 rounded-xl border border-zinc-800 bg-background/40 p-4">
            <p className="text-sm font-medium text-zinc-100">
              Resumo da busca
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
              <ResumoItem label="Encontrados" valor={busca.resumo.encontrados} />
              <ResumoItem label="Páginas" valor={busca.resumo.paginasConsultadas ?? 0} />
              <ResumoItem label="Salvos" valor={busca.resumo.salvos} />
              <ResumoItem
                label="Ignorados"
                valor={Object.values(busca.resumo.ignorados).reduce(
                  (total, item) => total + item,
                  0,
                )}
              />
            </div>

            <DetalhesIgnorados resumo={busca.resumo} />

            <p className="text-pretty text-[11px] leading-relaxed text-zinc-500">
              {busca.resumo.gatewayValidado
                ? "Números validados no WhatsApp antes de salvar."
                : "Validação no WhatsApp não executada nesta busca (gateway não configurado ou sem números para validar)."}
            </p>

            {busca.resumo.motivo ? (
              <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-pretty text-xs text-amber-700 dark:text-amber-300">
                {busca.resumo.motivo}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-zinc-800 pt-4">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>
            Fechar
          </button>
          <Link
            href={buildProspeccaoHref({ sistema: sistemaId })}
            onClick={onClose}
            className={buttonPrimaryClass}
          >
            Ver leads
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      onSubmit={capturarPayload}
      aria-busy={pending}
      className="space-y-4"
    >
      <AdminField label="Sistema vinculado" htmlFor="campanha-sistema" required>
        <select
          id="campanha-sistema"
          name="sistemaId"
          required
          defaultValue={sistemaPadrao}
          disabled={pending}
          className={adminFieldClass}
        >
          <option value="" disabled>
            Selecione um sistema ativo
          </option>
          {sistemas.map((sistema) => (
            <option key={sistema.id} value={sistema.id}>
              {sistema.nome}
            </option>
          ))}
        </select>
      </AdminField>

      <AdminField
        label="Nome da campanha"
        htmlFor="campanha-nome"
        required
        hint="Identifique o público e o recorte geográfico."
      >
        <input
          id="campanha-nome"
          name="nome"
          type="text"
          required
          minLength={2}
          maxLength={120}
          disabled={pending}
          placeholder="Ex.: Igrejas de Itaquaquecetuba"
          className={adminFieldClass}
        />
      </AdminField>

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label="Nicho de busca" htmlFor="campanha-nicho" required>
          <input
            id="campanha-nicho"
            name="nichoBusca"
            type="text"
            required
            minLength={2}
            maxLength={200}
            disabled={pending}
            placeholder="Igrejas em Itaquaquecetuba"
            className={adminFieldClass}
          />
        </AdminField>

        <AdminField label="Cidade" htmlFor="campanha-cidade" required>
          <input
            id="campanha-cidade"
            name="cidade"
            type="text"
            required
            minLength={2}
            maxLength={120}
            disabled={pending}
            placeholder="Itaquaquecetuba"
            className={adminFieldClass}
          />
        </AdminField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField
          label="Limite diário"
          htmlFor="campanha-limite"
          required
          hint="Entre 1 e 200 envios automáticos por dia para esta campanha."
        >
          <input
            id="campanha-limite"
            name="limiteDiario"
            type="number"
            required
            min={1}
            max={200}
            step={1}
            defaultValue={25}
            disabled={pending}
            className={adminFieldClass}
          />
        </AdminField>

        <AdminField
          label="Fonte da busca"
          htmlFor="campanha-fonte"
          hint="A fonte é usada apenas na busca inicial."
        >
          <select
            id="campanha-fonte"
            name="fonte"
            value={fonte}
            onChange={(event) =>
              setFonte(
                event.target.value === "RECEITA_FEDERAL"
                  ? "RECEITA_FEDERAL"
                  : "GOOGLE_MAPS",
              )
            }
            disabled={pending}
            className={adminFieldClass}
          >
            <option value="GOOGLE_MAPS">Google Maps (Serper.dev)</option>
            <option value="RECEITA_FEDERAL">
              Receita Federal (CNPJ.ws / BrasilAPI)
            </option>
          </select>
        </AdminField>
      </div>

      {fonte === "RECEITA_FEDERAL" ? (
        <fieldset className="space-y-4 rounded-xl border border-brand/30 bg-brand/5 p-4">
          <legend className="px-1 text-xs font-semibold text-brand">
            Avançado — Receita Federal
          </legend>
          <p className="text-pretty text-xs text-zinc-400">
            UF e CNAE são opcionais, mas ajudam a filtrar a busca. Sem o token do
            CNPJ.ws, informe uma lista explícita de CNPJs.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField
              label="UF"
              htmlFor="campanha-uf"
              hint="Duas letras, ex.: SP."
            >
              <input
                id="campanha-uf"
                name="uf"
                type="text"
                minLength={2}
                maxLength={2}
                pattern="[A-Za-z]{2}"
                disabled={pending}
                placeholder="SP"
                className={adminFieldClass}
              />
            </AdminField>

            <AdminField
              label="CNAE"
              htmlFor="campanha-cnae"
              hint="Sete dígitos, ex.: 9491000."
            >
              <input
                id="campanha-cnae"
                name="cnae"
                type="text"
                inputMode="numeric"
                minLength={7}
                maxLength={7}
                pattern="[0-9]{7}"
                disabled={pending}
                placeholder="9491000"
                className={adminFieldClass}
              />
            </AdminField>
          </div>

          <AdminField
            label="CNPJs"
            htmlFor="campanha-cnpjs"
            hint="Opcional. Separe por vírgula ou quebra de linha. Máximo de 50."
          >
            <textarea
              id="campanha-cnpjs"
              name="cnpjs"
              rows={3}
              disabled={pending}
              placeholder="00.000.000/0000-00"
              className={`${adminFieldClass} resize-y`}
            />
          </AdminField>
        </fieldset>
      ) : null}

      <label
        htmlFor="campanha-executar-busca"
        className="flex items-start gap-2.5 rounded-xl border border-zinc-800 bg-background px-3 py-3 text-sm text-zinc-300"
      >
        <input
          id="campanha-executar-busca"
          name="executarBusca"
          type="checkbox"
          checked={buscaMarcada}
          onChange={(event) => setBuscaMarcada(event.target.checked)}
          disabled={pending}
          className="mt-0.5 size-4 accent-[var(--brand)]"
        />
        <span>
          Executar busca inicial agora
          <span className="mt-0.5 block text-[11px] text-zinc-500">
            A busca adiciona empresas ao funil com status “Na fila”. Não dispara
            mensagens.
          </span>
        </span>
      </label>

      {busca.fase === "erro" ? <AdminFormError message={busca.mensagem} /> : null}
      <AdminFormError message={erroLocal} />
      <AdminFormError message={state.error} />

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-zinc-800 pt-4">
        <button type="button" onClick={onClose} className={secondaryButtonClass}>
          Cancelar
        </button>
        <AdminSubmitButton
          pending={pending}
          label="Criar campanha"
          pendingLabel="Criando campanha..."
        />
      </div>
    </form>
  );
}

function ResumoItem({ label, valor }: { label: string; valor: number }) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-surface px-3 py-2">
      <p className="text-[10px] uppercase tracking-wide text-zinc-500">
        {label}
      </p>
      <p className="mt-0.5 text-lg font-semibold text-zinc-100">{valor}</p>
    </div>
  );
}

function DetalhesIgnorados({ resumo }: { resumo: GarimpoResposta }) {
  const detalhes = [
    { label: "Sem telefone", valor: resumo.ignorados.semTelefone },
    { label: "Telefone inválido", valor: resumo.ignorados.telefoneInvalido },
    { label: "Duplicados", valor: resumo.ignorados.duplicados },
    { label: "Blacklist", valor: resumo.ignorados.blacklist },
    { label: "Sem WhatsApp", valor: resumo.ignorados.gateway },
    { label: "Falha técnica no gateway", valor: resumo.ignorados.gatewayFalhaTecnica },
    { label: "Limite diário", valor: resumo.ignorados.limiteDiario },
    { label: "Enriquecimento", valor: resumo.ignorados.enriquecimento },
  ].filter((item) => item.valor > 0);

  if (detalhes.length === 0) {
    return null;
  }

  return (
    <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
      <p className="flex items-center gap-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
        <TriangleAlert className="size-3.5" aria-hidden="true" />
        Detalhamento dos ignorados
      </p>
      <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-zinc-400">
        {detalhes.map((item) => (
          <li key={item.label} className="flex items-center justify-between gap-2">
            <span>{item.label}</span>
            <span className="font-medium text-zinc-200">{item.valor}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

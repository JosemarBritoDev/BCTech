"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  LockKeyhole,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { cadastrarParceiroAction, type ParceiroFormState } from "./actions";
import {
  PARCEIRO_CONTRATO_ACEITE_LABEL,
  PARCEIRO_CONTRATO_CLAUSULAS,
  PARCEIRO_CONTRATO_DATA_VIGENCIA,
  PARCEIRO_CONTRATO_TITULO,
  PARCEIRO_CONTRATO_VERSAO,
} from "@/lib/parceiros/contrato";
import type { ProdutoAfiliavelPublico } from "@/lib/parceiros/catalogo";
import {
  formatarDocumento,
  normalizarCodigoRef,
  sanitizarCodigoRefInput,
} from "@/lib/parceiros/format";
import { cn } from "@/lib/utils";

const initialState: ParceiroFormState = { status: "idle", message: null };

const fieldClass =
  "w-full rounded-xl border border-zinc-800 bg-background px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 transition-colors focus:border-brand/60 focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60";

const labelClass = "text-xs font-medium text-zinc-300";

function formatarWhatsapp(value: string): string {
  const digitos = value.replace(/\D/g, "").slice(0, 11);

  if (digitos.length <= 2) {
    return digitos;
  }

  if (digitos.length <= 6) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  }

  if (digitos.length <= 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  }

  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

function montarLinkPrevia(urlDestino: string, codigo: string): string {
  const separador = urlDestino.includes("?") ? "&" : "?";
  const codigoFinal = normalizarCodigoRef(codigo) || "CODIGO";

  return `${urlDestino}${separador}ref=${codigoFinal}`;
}

type ParceiroFormProps = {
  produtos: readonly ProdutoAfiliavelPublico[];
  codigoInicial?: string;
};

export function ParceiroForm({
  produtos,
  codigoInicial = "",
}: ParceiroFormProps) {
  const [state, formAction, isPending] = useActionState(
    cadastrarParceiroAction,
    initialState,
  );
  const [nome, setNome] = useState("");
  const [codigo, setCodigo] = useState(codigoInicial);
  const [codigoEditado, setCodigoEditado] = useState(Boolean(codigoInicial));
  const [documento, setDocumento] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [selecionados, setSelecionados] = useState<string[]>(() =>
    produtos[0] ? [produtos[0].id] : [],
  );
  const [copiado, setCopiado] = useState(false);

  const produtoPrevia = useMemo(
    () =>
      produtos.find((produto) => selecionados.includes(produto.id)) ??
      produtos[0],
    [produtos, selecionados],
  );

  const previewLink = produtoPrevia
    ? montarLinkPrevia(produtoPrevia.urlDestino, codigo)
    : `?ref=${normalizarCodigoRef(codigo) || "CODIGO"}`;
  const codigoPreview = normalizarCodigoRef(codigo) || "CODIGO";

  function handleNomeChange(value: string) {
    setNome(value);

    if (!codigoEditado) {
      setCodigo(sanitizarCodigoRefInput(value));
    }
  }

  function toggleProduto(produtoId: string) {
    setSelecionados((atuais) =>
      atuais.includes(produtoId)
        ? atuais.filter((id) => id !== produtoId)
        : [...atuais, produtoId],
    );
  }

  async function copiarLink() {
    try {
      await navigator.clipboard.writeText(previewLink);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  }

  if (state.status === "success") {
    return (
      <div
        id="cadastro-parceiro"
        className="scroll-mt-24 rounded-3xl border border-accent/30 bg-accent/5 p-6 sm:p-8"
      >
        <div role="status" className="flex flex-col items-start gap-4">
          <span className="grid size-12 place-items-center rounded-full bg-accent/10 text-accent">
            <CheckCircle2 className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-xl font-semibold text-zinc-50">
              Cadastro de parceiro recebido
            </h3>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-300">
              {state.message}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/parceiros?modo=login"
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-500"
            >
              Acessar o portal do parceiro
            </Link>
            <Link
              href="/parceiros"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-300 transition-colors hover:border-brand/40 hover:text-zinc-50"
            >
              Voltar ao início do programa
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      id="cadastro-parceiro"
      className="scroll-mt-24 overflow-hidden rounded-3xl border border-zinc-800 bg-surface"
    >
      <div className="grid lg:grid-cols-[0.82fr_1.18fr]">
        <aside className="border-b border-zinc-800 bg-surface p-6 text-zinc-50 sm:p-8 lg:border-b-0 lg:border-r dark:border-zinc-800 dark:bg-gradient-to-br dark:from-[#140a28] dark:via-[#0e0919] dark:to-[#0a0712] dark:text-white">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-[11px] font-medium text-brand dark:border-violet-400/30 dark:bg-violet-500/15 dark:text-violet-200">
            <Sparkles className="size-3.5" aria-hidden="true" />
            Cadastro gratuito de parceiro
          </span>
          <h3 className="mt-5 text-2xl font-bold tracking-tight text-zinc-50 dark:text-white sm:text-3xl">
            Comece a indicar em poucos minutos
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-zinc-300 dark:text-zinc-400">
            Preencha seus dados, escolha os sistemas que deseja divulgar e
            aceite o contrato vigente. A equipe BCTech analisa o cadastro antes
            de liberar o portal do parceiro.
          </p>

          <ul className="mt-6 space-y-3 text-sm text-zinc-300">
            {[
              "Comissão recorrente por até 12 meses por cliente ativo",
              "Fechamento mensal do dia 25 ao dia 24, com Pix no dia 10",
              "Um único cadastro para indicar vários sistemas",
              "Link exclusivo com código e carteirinha digital com QR Code",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand/10 text-brand dark:bg-violet-500/20 dark:text-violet-200">
                  <Check className="size-3" aria-hidden="true" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-7 rounded-2xl border border-zinc-800 bg-background/60 p-4 dark:border-white/10 dark:bg-white/5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-brand dark:text-violet-200">
              Prévia do seu link de indicação
            </p>
            <p className="mt-2 break-all font-mono text-xs leading-relaxed text-zinc-300">
              {previewLink}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-lg border border-brand/30 bg-brand/10 px-2.5 py-1 font-mono text-xs text-brand dark:border-violet-400/30 dark:bg-violet-500/10 dark:text-violet-200">
                ?ref={codigoPreview}
              </span>
              <button
                type="button"
                onClick={copiarLink}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-surface px-2.5 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-brand/50 hover:text-brand dark:border-white/15 dark:bg-transparent dark:text-zinc-200 dark:hover:border-violet-400/50 dark:hover:text-white"
              >
                {copiado ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="size-3.5" aria-hidden="true" />
                )}
                {copiado ? "Link copiado" : "Copiar prévia"}
              </button>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-zinc-400">
              O código exibido no link é o mesmo que você definir no formulário.
              Alterações no código atualizam a prévia.
            </p>
          </div>
        </aside>

        <div className="p-6 sm:p-8">
          {produtos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 bg-background p-5 text-sm text-zinc-400">
              Nenhum sistema afiliável está ativo para novos cadastros neste
              momento. Fale com a equipe BCTech para saber quando as inscrições
              serão reabertas.
            </div>
          ) : (
            <form action={formAction} className="space-y-5" noValidate>
              {state.status === "error" && state.message ? (
                <p
                  role="alert"
                  className="rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3 text-xs font-medium leading-relaxed text-red-700 dark:border-red-400/30 dark:bg-red-400/5 dark:text-red-300"
                >
                  {state.message}
                </p>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="parceiro-nome" className={labelClass}>
                    Nome completo <span className="text-brand">*</span>
                  </label>
                  <input
                    id="parceiro-nome"
                    name="nome"
                    type="text"
                    required
                    minLength={3}
                    maxLength={120}
                    autoComplete="name"
                    placeholder="Seu nome completo"
                    value={nome}
                    onChange={(event) => handleNomeChange(event.target.value)}
                    disabled={isPending}
                    className={fieldClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="parceiro-email" className={labelClass}>
                    E-mail <span className="text-brand">*</span>
                  </label>
                  <input
                    id="parceiro-email"
                    name="email"
                    type="email"
                    required
                    maxLength={254}
                    autoComplete="email"
                    placeholder="voce@exemplo.com"
                    disabled={isPending}
                    className={fieldClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="parceiro-documento" className={labelClass}>
                    CPF ou CNPJ <span className="text-brand">*</span>
                  </label>
                  <input
                    id="parceiro-documento"
                    name="cpfCnpj"
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={18}
                    placeholder="000.000.000-00 ou 00.000.000/0000-00"
                    value={documento}
                    onChange={(event) =>
                      setDocumento(formatarDocumento(event.target.value))
                    }
                    disabled={isPending}
                    className={fieldClass}
                  />
                  <p className="text-[11px] text-zinc-500">
                    A chave Pix deve pertencer ao mesmo titular do documento.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="parceiro-whatsapp" className={labelClass}>
                    WhatsApp <span className="text-brand">*</span>
                  </label>
                  <input
                    id="parceiro-whatsapp"
                    name="whatsapp"
                    type="tel"
                    inputMode="numeric"
                    required
                    maxLength={15}
                    autoComplete="tel"
                    placeholder="(11) 99999-9999"
                    value={whatsapp}
                    onChange={(event) =>
                      setWhatsapp(formatarWhatsapp(event.target.value))
                    }
                    disabled={isPending}
                    className={fieldClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="parceiro-pix" className={labelClass}>
                    Chave Pix <span className="text-brand">*</span>
                  </label>
                  <input
                    id="parceiro-pix"
                    name="chavePix"
                    type="text"
                    required
                    minLength={3}
                    maxLength={200}
                    placeholder="CPF/CNPJ, e-mail, telefone ou chave aleatória"
                    disabled={isPending}
                    className={fieldClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="parceiro-codigo" className={labelClass}>
                    Código de indicação desejado{" "}
                    <span className="text-brand">*</span>
                  </label>
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-mono text-xs text-zinc-500"
                    >
                      ?ref=
                    </span>
                    <input
                      id="parceiro-codigo"
                      name="codigoRef"
                      type="text"
                      required
                      minLength={3}
                      maxLength={24}
                      pattern="[A-Za-z0-9]{3,24}"
                      placeholder="SEUCODIGO"
                      value={codigo}
                      onChange={(event) => {
                        setCodigoEditado(true);
                        setCodigo(
                          sanitizarCodigoRefInput(event.target.value),
                        );
                        setCopiado(false);
                      }}
                      disabled={isPending}
                      className={cn(fieldClass, "pl-[52px] font-mono uppercase")}
                    />
                  </div>
                  <p className="text-[11px] text-zinc-500">
                    De 3 a 24 letras ou números, sem espaços. Será usado no seu
                    link exclusivo.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="parceiro-senha" className={labelClass}>
                    Senha de acesso <span className="text-brand">*</span>
                  </label>
                  <input
                    id="parceiro-senha"
                    name="senha"
                    type="password"
                    required
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    placeholder="Mínimo de 8 caracteres"
                    disabled={isPending}
                    className={fieldClass}
                  />
                  <p className="text-[11px] text-zinc-500">
                    Use entre 8 e 72 caracteres. A senha é armazenada com hash
                    bcrypt.
                  </p>
                </div>
              </div>

              <fieldset className="space-y-2.5">
                <legend className={labelClass}>
                  Sistemas que deseja divulgar{" "}
                  <span className="text-brand">*</span>
                </legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {produtos.map((produto) => {
                    const marcado = selecionados.includes(produto.id);

                    return (
                      <label
                        key={produto.id}
                        className={cn(
                          "flex cursor-pointer items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm transition-colors",
                          marcado
                            ? "border-brand/50 bg-brand/5"
                            : "border-zinc-800 bg-background hover:border-brand/30",
                        )}
                      >
                        <input
                          type="checkbox"
                          name="produtos"
                          value={produto.id}
                          checked={marcado}
                          onChange={() => {
                            toggleProduto(produto.id);
                            setCopiado(false);
                          }}
                          disabled={isPending}
                          className="mt-0.5 size-4 accent-[var(--brand)]"
                        />
                        <span className="min-w-0">
                          <span className="block font-medium text-zinc-100">
                            {produto.nome}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-zinc-500">
                            {produto.segmento} · ticket base{" "}
                            {produto.ticketBase.toLocaleString("pt-BR", {
                              style: "currency",
                              currency: "BRL",
                            })}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                <p className="text-[11px] text-zinc-500">
                  A comissão é calculada separadamente para cada sistema que
                  você indicar.
                </p>
              </fieldset>

              <div className="rounded-2xl border border-zinc-800 bg-background p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                    <FileText className="size-4 text-brand" aria-hidden="true" />
                    Contrato de Parceria BCTech
                  </p>
                  <span className="rounded-full border border-zinc-800 px-2.5 py-0.5 text-[11px] text-zinc-400">
                    Versão {PARCEIRO_CONTRATO_VERSAO} · vigência{" "}
                    {PARCEIRO_CONTRATO_DATA_VIGENCIA}
                  </span>
                </div>
                <details className="mt-3 rounded-xl border border-zinc-800 bg-surface">
                  <summary className="cursor-pointer px-3.5 py-2.5 text-xs font-medium text-brand">
                    Ler cláusulas do contrato vigente
                  </summary>
                  <div className="max-h-72 space-y-3 overflow-y-auto border-t border-zinc-800 px-3.5 py-3">
                    <p className="text-xs font-semibold text-zinc-200">
                      {PARCEIRO_CONTRATO_TITULO}
                    </p>
                    {PARCEIRO_CONTRATO_CLAUSULAS.map((clausula) => (
                      <div key={clausula.titulo}>
                        <h4 className="text-xs font-semibold text-zinc-200">
                          {clausula.titulo}
                        </h4>
                        <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                          {clausula.texto}
                        </p>
                      </div>
                    ))}
                  </div>
                </details>
                <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">
                  O aceite fica registrado com a versão do contrato, data/hora e
                  endereço IP do cadastro. Consulte também a versão completa em{" "}
                  <Link
                    href="/parceiros/contrato"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-zinc-300 underline decoration-zinc-600 underline-offset-2 transition-colors hover:text-brand"
                  >
                    /parceiros/contrato
                  </Link>
                  .
                </p>
                <input
                  type="hidden"
                  name="contratoVersao"
                  value={PARCEIRO_CONTRATO_VERSAO}
                />
                <label
                  htmlFor="parceiro-aceite"
                  className="mt-4 flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-zinc-300"
                >
                  <input
                    id="parceiro-aceite"
                    name="aceiteContrato"
                    type="checkbox"
                    required
                    disabled={isPending}
                    className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]"
                  />
                  <span>{PARCEIRO_CONTRATO_ACEITE_LABEL}</span>
                </label>
              </div>

              <p className="flex items-start gap-2 text-[11px] leading-relaxed text-zinc-500">
                <LockKeyhole
                  className="mt-0.5 size-3.5 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <span>
                  A BritosCode.Tech trata os dados informados para analisar seu
                  cadastro, operar o programa de parceiros e realizar repasses
                  via Pix, conforme a{" "}
                  <Link
                    href="/politica-de-privacidade"
                    className="font-medium text-zinc-300 underline decoration-zinc-600 underline-offset-2 transition-colors hover:text-brand"
                  >
                    Política de Privacidade
                  </Link>{" "}
                  e o{" "}
                  <Link
                    href="/lgpd"
                    className="font-medium text-zinc-300 underline decoration-zinc-600 underline-offset-2 transition-colors hover:text-brand"
                  >
                    Portal LGPD
                  </Link>
                  . Seus dados não são vendidos nem usados para spam.
                </span>
              </p>

              <button
                type="submit"
                disabled={isPending}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition-colors hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Enviando cadastro...
                  </>
                ) : (
                  <>
                    <Send className="size-4" aria-hidden="true" />
                    Quero ser parceiro
                  </>
                )}
              </button>

              <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Após o envio, seu cadastro fica pendente até a aprovação da
                equipe BCTech.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

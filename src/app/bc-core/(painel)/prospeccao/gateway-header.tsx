"use client";

import { useCallback, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  MessageSquareText,
  Pause,
  Play,
  QrCode,
  RefreshCw,
  Wifi,
  WifiOff,
} from "lucide-react";

import { StatusBadge, type StatusTone } from "@/components/status-badge";
import { formatarHora } from "@/lib/admin/prospeccao-ui";
import { cn } from "@/lib/utils";
import {
  alternarPausaProspeccaoAction,
  consultarStatusGatewayAction,
  obterQrCodeAction,
} from "./actions";
import { Modal } from "./modal";

type GatewayEstado = "ONLINE" | "OFFLINE" | "NAO_CONFIGURADO";
type StatusExibicao = GatewayEstado | "VERIFICANDO";

type QrResultado =
  | { ok: true; imageDataUrl: string }
  | { ok: true; code: string }
  | { ok: false; error: string };

type QrState =
  | { fase: "idle" }
  | { fase: "carregando" }
  | { fase: "pronto"; resultado: QrResultado }
  | { fase: "erro"; erro: string };

type GatewayHeaderProps = {
  enviadosHoje: number;
  limiteTotal: number;
  totalCampanhas: number;
  campanhasAtivas: number;
  campanhasPausadas: number;
};

const secondaryButtonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-brand/40 hover:text-brand disabled:cursor-not-allowed disabled:opacity-60";

function metaStatus(estado: StatusExibicao): {
  label: string;
  tone: StatusTone;
} {
  switch (estado) {
    case "ONLINE":
      return { label: "Online", tone: "accent" };
    case "OFFLINE":
      return { label: "Offline", tone: "red" };
    case "NAO_CONFIGURADO":
      return { label: "Não configurado", tone: "zinc" };
    default:
      return { label: "Verificando...", tone: "amber" };
  }
}

export function GatewayHeader({
  enviadosHoje,
  limiteTotal,
  totalCampanhas,
  campanhasAtivas,
  campanhasPausadas,
}: GatewayHeaderProps) {
  const [status, setStatus] = useState<{
    estado: StatusExibicao;
    atualizadoEm: string | null;
  }>({ estado: "VERIFICANDO", atualizadoEm: null });
  const [erroStatus, setErroStatus] = useState<string | null>(null);
  const [qrAberto, setQrAberto] = useState(false);
  const [qr, setQr] = useState<QrState>({ fase: "idle" });

  const atualizarStatus = useCallback(async () => {
    setStatus({ estado: "VERIFICANDO", atualizadoEm: null });
    setErroStatus(null);

    try {
      const resultado = await consultarStatusGatewayAction();
      setStatus(resultado);
    } catch {
      setStatus({ estado: "OFFLINE", atualizadoEm: new Date().toISOString() });
      setErroStatus("Não foi possível consultar o gateway agora.");
    }
  }, []);

  useEffect(() => {
    void atualizarStatus();
  }, [atualizarStatus]);

  const carregarQr = useCallback(async () => {
    setQr({ fase: "carregando" });

    try {
      const resultado = await obterQrCodeAction();

      if (resultado.ok) {
        setQr({ fase: "pronto", resultado });
      } else {
        setQr({ fase: "erro", erro: resultado.error });
      }
    } catch {
      setQr({
        fase: "erro",
        erro: "Não foi possível obter o QR Code agora. Tente novamente.",
      });
    }
  }, []);

  function abrirQr() {
    setQrAberto(true);

    if (status.estado !== "ONLINE") {
      void carregarQr();
    }
  }

  function fecharQr() {
    setQrAberto(false);
    setQr({ fase: "idle" });
  }

  const statusInfo = metaStatus(status.estado);
  const percentual =
    limiteTotal > 0
      ? Math.min(100, Math.round((enviadosHoje / limiteTotal) * 100))
      : 0;
  const pausada = campanhasAtivas === 0 && campanhasPausadas > 0;
  const semCampanhas = totalCampanhas === 0;
  const podeAlternarPausa = campanhasAtivas > 0 || campanhasPausadas > 0;

  return (
    <section aria-label="Status operacional da prospecção" className="space-y-3">
      <div className="grid gap-3 lg:grid-cols-3">
        <article className="rounded-2xl border border-zinc-800 bg-surface p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-surface-elevated text-zinc-300">
                {status.estado === "ONLINE" ? (
                  <Wifi className="size-4" aria-hidden="true" />
                ) : (
                  <WifiOff className="size-4" aria-hidden="true" />
                )}
              </span>
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">
                  Status do WhatsApp
                </h2>
                <p className="text-[11px] text-zinc-500">
                  Consulta sob demanda, sem WebSocket.
                </p>
              </div>
            </div>
            <StatusBadge
              label={statusInfo.label}
              tone={statusInfo.tone}
              withDot={status.estado !== "VERIFICANDO"}
            />
          </div>

          <div className="mt-4 min-h-5 text-xs text-zinc-500">
            {status.atualizadoEm ? (
              <p>Última consulta às {formatarHora(status.atualizadoEm)}.</p>
            ) : status.estado === "VERIFICANDO" ? (
              <p aria-live="polite">Verificando conexão com o gateway...</p>
            ) : null}
            {erroStatus ? (
              <p role="alert" className="text-amber-700 dark:text-amber-300">
                {erroStatus}
              </p>
            ) : null}
            {status.estado === "NAO_CONFIGURADO" ? (
              <p className="text-pretty">
                Configure o gateway no servidor para habilitar validação e envio.
              </p>
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void atualizarStatus()}
              disabled={status.estado === "VERIFICANDO"}
              className={secondaryButtonClass}
            >
              <RefreshCw
                className={cn(
                  "size-3.5",
                  status.estado === "VERIFICANDO" &&
                    "animate-spin motion-reduce:animate-none",
                )}
                aria-hidden="true"
              />
              Atualizar
            </button>
            <button
              type="button"
              onClick={abrirQr}
              className={secondaryButtonClass}
            >
              <QrCode className="size-3.5" aria-hidden="true" />
              Ver QR Code
            </button>
          </div>
        </article>

        <article className="rounded-2xl border border-zinc-800 bg-surface p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-surface-elevated text-zinc-300">
                <MessageSquareText className="size-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">
                  Envios automáticos hoje
                </h2>
                <p className="text-[11px] text-zinc-500">
                  Mensagens da IA enviadas no dia (America/Sao_Paulo).
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4">
            {limiteTotal > 0 ? (
              <>
                <div className="flex items-end justify-between gap-3">
                  <p className="text-2xl font-semibold text-zinc-100">
                    {enviadosHoje}
                    <span className="text-sm font-normal text-zinc-500">
                      {" "}
                      / {limiteTotal}
                    </span>
                  </p>
                  <span className="text-xs text-zinc-500">{percentual}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Envios automáticos do dia em relação ao limite configurado"
                  aria-valuemin={0}
                  aria-valuemax={limiteTotal}
                  aria-valuenow={enviadosHoje}
                  className="mt-2 h-2 overflow-hidden rounded-full bg-surface-elevated"
                >
                  <div
                    className="h-full rounded-full bg-brand transition-[width]"
                    style={{ width: `${percentual}%` }}
                  />
                </div>
              </>
            ) : (
              <div>
                <p className="text-2xl font-semibold text-zinc-100">
                  {enviadosHoje}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Sem limite configurado nas campanhas em andamento.
                </p>
              </div>
            )}

            <p className="mt-3 text-pretty text-[11px] leading-relaxed text-zinc-500">
              O contador considera apenas envios automáticos da IA. Mensagens
              enviadas por uma pessoa não entram neste limite.
            </p>
          </div>
        </article>

        <article className="rounded-2xl border border-zinc-800 bg-surface p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-surface-elevated text-zinc-300">
                {pausada ? (
                  <Play className="size-4" aria-hidden="true" />
                ) : (
                  <Pause className="size-4" aria-hidden="true" />
                )}
              </span>
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">
                  Chave geral de pausa
                </h2>
                <p className="text-[11px] text-zinc-500">
                  {semCampanhas
                    ? "Nenhuma campanha cadastrada."
                    : `${campanhasAtivas} ativa${campanhasAtivas === 1 ? "" : "s"} · ${campanhasPausadas} pausada${campanhasPausadas === 1 ? "" : "s"}`}
                </p>
              </div>
            </div>
            <StatusBadge
              label={
                semCampanhas
                  ? "Sem campanhas"
                  : pausada
                    ? "Pausada"
                    : "Em operação"
              }
              tone={semCampanhas ? "zinc" : pausada ? "amber" : "accent"}
            />
          </div>

          <p className="mt-4 text-pretty text-xs leading-relaxed text-zinc-400">
            Pausa todas as campanhas ativas. Ao retomar, as campanhas pausadas
            voltam a ficar ativas.
          </p>

          <form action={alternarPausaProspeccaoAction} className="mt-4">
            <PauseSubmitButton
              pausar={campanhasAtivas > 0}
              disabled={!podeAlternarPausa}
            />
          </form>

          {semCampanhas ? (
            <p className="mt-2 text-[11px] text-zinc-500">
              Crie uma campanha para habilitar a chave geral.
            </p>
          ) : null}
        </article>
      </div>

      <Modal
        open={qrAberto}
        onClose={fecharQr}
        title="QR Code do WhatsApp"
        description="Leia o código no WhatsApp do aparelho que será usado pelo gateway."
      >
        <div className="space-y-4">
          {status.estado === "ONLINE" ? (
            <div className="rounded-xl border border-accent/30 bg-accent/5 p-4">
              <p className="text-sm font-medium text-accent">
                WhatsApp já conectado.
              </p>
              <p className="mt-1 text-pretty text-xs text-zinc-400">
                Não é necessário parear outro aparelho. Se a conexão cair,
                atualize o status e solicite um novo QR Code.
              </p>
              <button
                type="button"
                onClick={() => void atualizarStatus()}
                className={`${secondaryButtonClass} mt-3`}
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Atualizar status
              </button>
            </div>
          ) : qr.fase === "carregando" ? (
            <div aria-live="polite" className="space-y-3">
              <div className="mx-auto size-64 max-w-full animate-pulse rounded-xl border border-zinc-800 bg-surface-elevated motion-reduce:animate-none" />
              <p className="text-center text-xs text-zinc-500">
                Solicitando QR Code ao gateway...
              </p>
            </div>
          ) : qr.fase === "erro" ? (
            <div className="space-y-3">
              <p
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/5 px-3 py-2 text-xs text-red-700 dark:border-red-400/30 dark:bg-red-400/5 dark:text-red-300"
              >
                {qr.erro}
              </p>
              <button
                type="button"
                onClick={() => void carregarQr()}
                className={secondaryButtonClass}
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Tentar novamente
              </button>
            </div>
          ) : qr.fase === "pronto" ? (
            <div className="space-y-3">
              {qr.resultado.ok && "imageDataUrl" in qr.resultado ? (
                <div className="mx-auto w-fit rounded-2xl border border-zinc-800 bg-white p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qr.resultado.imageDataUrl}
                    alt="QR Code de pareamento do WhatsApp"
                    className="size-64 max-w-full"
                  />
                </div>
              ) : qr.resultado.ok && "code" in qr.resultado ? (
                <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-zinc-800 bg-background p-3 text-xs leading-relaxed text-zinc-300">
                  {qr.resultado.code}
                </pre>
              ) : null}

              <div className="space-y-1 text-pretty text-xs leading-relaxed text-zinc-400">
                <p>
                  Abra o WhatsApp no celular, entre em{" "}
                  <span className="text-zinc-200">
                    Dispositivos conectados
                  </span>{" "}
                  e leia o código.
                </p>
                <p>
                  Se o gateway devolver um código de pareamento, use-o na mesma
                  tela do aplicativo. O QR expira; gere outro se necessário.
                </p>
              </div>

              <button
                type="button"
                onClick={() => void carregarQr()}
                className={secondaryButtonClass}
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Gerar novo QR Code
              </button>
            </div>
          ) : (
            <p className="text-xs text-zinc-500">
              Aguarde a verificação do gateway para solicitar o QR Code.
            </p>
          )}
        </div>
      </Modal>
    </section>
  );
}

function PauseSubmitButton({
  pausar,
  disabled,
}: {
  pausar: boolean;
  disabled: boolean;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={disabled || pending}
      aria-busy={pending}
      className={cn(
        "inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        pausar
          ? "border border-amber-500/30 bg-amber-500/10 text-amber-700 hover:bg-amber-500/15 dark:text-amber-300"
          : "bg-brand text-white hover:bg-brand/90",
      )}
    >
      {pausar ? (
        <Pause className="size-4" aria-hidden="true" />
      ) : (
        <Play className="size-4" aria-hidden="true" />
      )}
      {pending
        ? "Aplicando..."
        : pausar
          ? "Pausar prospecção"
          : "Retomar prospecção"}
    </button>
  );
}

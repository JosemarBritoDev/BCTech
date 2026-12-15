import { AlertTriangle, CheckCircle2 } from "lucide-react";

const successMessages: Record<string, string> = {
  "lead-atualizado": "Lead atualizado com sucesso.",
  "lead-excluido": "Lead excluído definitivamente.",
  "leads-descartados-limpos":
    "Leads descartados removidos com sucesso. Leads em blacklist e demais etapas foram preservados.",
  "leads-descartados-vazio":
    "Nenhum lead descartado para limpar neste escopo.",
  "produto-criado": "Sistema criado com sucesso.",
  "produto-atualizado": "Sistema atualizado e vitrine revalidada.",
  "produto-publicado": "Sistema publicado na vitrine.",
  "produto-despublicado": "Sistema despublicado da vitrine.",
  "cliente-criado": "Cliente criado com sucesso.",
  "cliente-atualizado": "Cliente atualizado com sucesso.",
  "cliente-arquivado": "Cliente arquivado.",
  "cliente-restaurado": "Cliente restaurado.",
  "assinatura-criada": "Assinatura criada com sucesso.",
  "assinatura-atualizada": "Assinatura atualizada com sucesso.",
  "assinatura-status": "Status e dia de vencimento atualizados.",
  "chamado-criado": "Chamado criado com sucesso.",
  "chamado-atualizado": "Chamado atualizado com sucesso.",
  "chamado-resolvido": "Chamado marcado como resolvido.",
};

type AdminFlashProps = {
  ok?: string | null;
  erro?: string | null;
};

export function AdminFlash({ ok, erro }: AdminFlashProps) {
  const success = ok ? successMessages[ok] : null;

  if (!success && !erro) {
    return null;
  }

  if (erro) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3 text-sm text-red-700 dark:border-red-400/30 dark:bg-red-400/5 dark:text-red-300"
      >
        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>{erro}</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 text-sm text-accent"
    >
      <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{success}</span>
    </div>
  );
}

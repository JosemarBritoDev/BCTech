import type { Metadata } from "next";
import { Activity, Clock3, ExternalLink, Plus, Server } from "lucide-react";

import { PageHeader } from "@/components/admin/page-header";
import {
  HOSTING_PROVIDERS,
  OFFICE_SYSTEMS,
  hostingProviderLabels,
  officeSystemLabel,
} from "@/lib/admin/office-schemas";
import { formatDate } from "@/lib/utils";
import { requirePrismaClient } from "@/lib/prisma";
import {
  checkAllMonitoredServicesAction,
  checkMonitoredServiceAction,
  createMonitoredServiceAction,
  toggleMonitoredServiceAction,
  updateMonitoredServiceAction,
} from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Monitoramento de Sistemas",
  description: "Disponibilidade, latência e provedores do ecossistema BCTech.",
  robots: { index: false, follow: false },
};

const fieldClass =
  "w-full rounded-lg border border-zinc-800 bg-background px-3 py-2 text-sm text-zinc-100 outline-none focus:border-brand/60";
const buttonClass =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand/90";
const subtleButtonClass =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 px-3 py-2 text-xs text-zinc-300 transition-colors hover:border-brand/40 hover:text-brand";

function statusStyle(status: string) {
  switch (status) {
    case "ONLINE":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    case "DEGRADED":
      return "border-amber-500/30 bg-amber-500/10 text-amber-300";
    case "OFFLINE":
      return "border-red-500/30 bg-red-500/10 text-red-300";
    default:
      return "border-zinc-700 bg-zinc-800/60 text-zinc-400";
  }
}

function statusLabel(status: string) {
  switch (status) {
    case "ONLINE":
      return "Online";
    case "DEGRADED":
      return "Instável";
    case "OFFLINE":
      return "Offline";
    default:
      return "Não verificado";
  }
}

export default async function MonitoringPage() {
  const services = await requirePrismaClient().monitoredService.findMany({
    orderBy: [{ active: "desc" }, { name: "asc" }],
  });
  const online = services.filter((service) => service.lastStatus === "ONLINE").length;
  const unstableOrOffline = services.filter(
    (service) =>
      service.lastStatus === "DEGRADED" || service.lastStatus === "OFFLINE",
  ).length;
  const checkedLatencies = services
    .map((service) => service.lastLatencyMs)
    .filter((latency): latency is number => latency !== null);
  const averageLatency = checkedLatencies.length
    ? Math.round(
        checkedLatencies.reduce((sum, latency) => sum + latency, 0) /
          checkedLatencies.length,
      )
    : null;

  const metrics = [
    { label: "Total monitorado", value: String(services.length), icon: Server },
    { label: "Online", value: String(online), icon: Activity },
    { label: "Instáveis / Offline", value: String(unstableOrOffline), icon: Clock3 },
    { label: "Latência média", value: averageLatency === null ? "—" : `${averageLatency} ms`, icon: Clock3 },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <PageHeader
        eyebrow="Operações"
        title="Monitoramento de Sistemas"
        description="Checagens ativas com timeout de 8 segundos, latência e histórico do último teste."
        actions={
          <form action={checkAllMonitoredServicesAction}>
            <button className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand/90">
              <Activity className="size-4" />
              Verificar todos agora
            </button>
          </form>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <article key={metric.label} className="rounded-2xl border border-zinc-800 bg-surface p-4">
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs">{metric.label}</span>
                <Icon className="size-4 text-brand" />
              </div>
              <p className="mt-3 text-2xl font-semibold text-zinc-100">{metric.value}</p>
            </article>
          );
        })}
      </section>

      <section className="rounded-2xl border border-zinc-800 bg-surface p-5">
        <details>
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-brand">
            <Plus className="size-4" />
            Adicionar serviço
          </summary>
          <form action={createMonitoredServiceAction} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <input name="name" required minLength={2} placeholder="Nome do serviço" className={fieldClass} />
            <select name="systemSlug" defaultValue="bctech" className={fieldClass}>
              {OFFICE_SYSTEMS.map((system) => <option key={system.value} value={system.value}>{system.label}</option>)}
            </select>
            <input name="healthUrl" type="url" required placeholder="URL monitorada (https://...)" className={fieldClass} />
            <input name="adminUrl" type="url" placeholder="URL administrativa (opcional)" className={fieldClass} />
            <select name="hostingProvider" defaultValue="VERCEL" className={fieldClass}>
              {HOSTING_PROVIDERS.map((provider) => <option key={provider.value} value={provider.value}>{provider.label}</option>)}
            </select>
            <button className={`${buttonClass} min-h-10`}>Adicionar serviço</button>
          </form>
        </details>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        {services.length ? services.map((service) => (
          <article key={service.id} className="rounded-2xl border border-zinc-800 bg-surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className={`mt-0.5 size-3 rounded-full ${service.lastStatus === "ONLINE" ? "bg-emerald-400" : service.lastStatus === "DEGRADED" ? "bg-amber-400" : service.lastStatus === "OFFLINE" ? "bg-red-400" : "bg-zinc-500"}`} aria-hidden="true" />
                <div>
                  <h2 className="font-semibold text-zinc-100">{service.name}</h2>
                  <p className="mt-1 text-xs text-zinc-500">{officeSystemLabel(service.systemSlug)} · {hostingProviderLabels[service.hostingProvider]}</p>
                </div>
              </div>
              <span className={`rounded-full border px-2.5 py-1 text-xs ${statusStyle(service.lastStatus)}`}>
                {statusLabel(service.lastStatus)}
              </span>
            </div>
            <div className="mt-4 space-y-2 text-xs">
              <p className="text-zinc-400">URL monitorada: <span className="break-all text-zinc-300">{service.healthUrl ?? "Não configurada"}</span></p>
              <p className="text-zinc-400">Latência: <span className="text-zinc-200">{service.lastLatencyMs === null ? "—" : `${service.lastLatencyMs} ms`}</span></p>
              <p className="text-zinc-400">Última checagem: <span className="text-zinc-300">{service.lastCheckedAt ? formatDate(service.lastCheckedAt, { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "Nunca"}</span></p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <form action={checkMonitoredServiceAction}>
                <input type="hidden" name="id" value={service.id} />
                <button className={buttonClass}>Testar agora</button>
              </form>
              {service.adminUrl || service.healthUrl ? (
                <a href={service.adminUrl ?? service.healthUrl ?? "#"} target="_blank" rel="noreferrer" className={subtleButtonClass}>
                  <ExternalLink className="size-3.5" />
                  Abrir link
                </a>
              ) : null}
              <form action={toggleMonitoredServiceAction}>
                <input type="hidden" name="id" value={service.id} />
                <button className={subtleButtonClass}>{service.active ? "Desativar" : "Ativar"}</button>
              </form>
              <details className="w-full">
                <summary className="mt-1 cursor-pointer text-xs text-zinc-500 hover:text-zinc-200">Editar URL / provedor</summary>
                <form action={updateMonitoredServiceAction} className="mt-3 grid gap-2 sm:grid-cols-2">
                  <input type="hidden" name="id" value={service.id} />
                  <input type="hidden" name="active" value={String(service.active)} />
                  <input name="name" required defaultValue={service.name} className={fieldClass} />
                  <select name="systemSlug" defaultValue={service.systemSlug} className={fieldClass}>{OFFICE_SYSTEMS.map((system) => <option key={system.value} value={system.value}>{system.label}</option>)}</select>
                  <input name="healthUrl" type="url" defaultValue={service.healthUrl ?? ""} placeholder="URL monitorada" className={fieldClass} />
                  <input name="adminUrl" type="url" defaultValue={service.adminUrl ?? ""} placeholder="URL administrativa (opcional)" className={fieldClass} />
                  <select name="hostingProvider" defaultValue={service.hostingProvider} className={fieldClass}>{HOSTING_PROVIDERS.map((provider) => <option key={provider.value} value={provider.value}>{provider.label}</option>)}</select>
                  <button className={subtleButtonClass}>Salvar alterações</button>
                </form>
              </details>
            </div>
          </article>
        )) : (
          <p className="rounded-2xl border border-zinc-800 bg-surface p-6 text-sm text-zinc-500">Nenhum serviço cadastrado.</p>
        )}
      </section>
    </div>
  );
}

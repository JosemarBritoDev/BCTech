import type { Metadata } from "next";
import Link from "next/link";
import {
  Archive,
  Check,
  Circle,
  ClipboardList,
  Lightbulb,
  Pencil,
  Pin,
  Plus,
  StickyNote,
  Trash2,
} from "lucide-react";

import { ConfirmDialogButton } from "@/components/admin/confirm-dialog-button";
import { PageHeader } from "@/components/admin/page-header";
import { requirePrismaClient } from "@/lib/prisma";
import {
  MESSAGE_CHANNELS,
  MESSAGE_CHANNEL_LABELS,
  OFFICE_IMPLEMENTATION_STATUS_LABELS,
  OFFICE_SYSTEMS,
  OFFICE_TASK_CATEGORIES,
  OFFICE_TASK_PRIORITIES,
  OFFICE_TASK_PRIORITY_LABELS,
  ROADMAP_PRIORITY_LABELS,
  ROADMAP_PRIORITY_VALUES,
  ROADMAP_STATUSES,
  SHORTCUT_GROUPS,
  SHORTCUT_GROUP_LABELS,
  officeSystemLabel,
} from "@/lib/admin/office-schemas";
import { formatDate } from "@/lib/utils";
import {
  createDemoCredentialAction,
  createMessageTemplateAction,
  createOfficeImplementationAction,
  createOfficeNoteAction,
  createOfficeTaskAction,
  createQuickShortcutAction,
  createRoadmapItemAction,
  deleteDemoCredentialAction,
  deleteOfficeImplementationAction,
  deleteOfficeNoteAction,
  deleteOfficeTaskAction,
  deleteQuickShortcutAction,
  toggleOfficeNoteFieldAction,
  toggleOfficeTaskAction,
  updateDemoCredentialAction,
  updateOfficeImplementationAction,
  updateOfficeNoteAction,
  updateOfficeTaskAction,
  updateQuickShortcutAction,
  updateRoadmapStatusAction,
} from "./actions";
import { CopyButton, CredentialCard } from "./office-controls";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Meu Escritório",
  description: "Tarefas, notas, credenciais demo, mensagens, atalhos e roadmap.",
  robots: { index: false, follow: false },
};

const fieldClass =
  "w-full rounded-lg border border-zinc-800 bg-background px-3 py-2 text-sm text-zinc-100 outline-none focus:border-brand/60";
const buttonClass =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand/90";
const subtleButtonClass =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-400 transition-colors hover:border-brand/40 hover:text-zinc-100";
const cardClass = "rounded-2xl border border-zinc-800 bg-surface p-5";

type OfficePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function systemSelect(name: string, value = "bctech", optional = false) {
  return (
    <select name={name} defaultValue={value} className={fieldClass}>
      {optional ? <option value="">Sem sistema</option> : null}
      {OFFICE_SYSTEMS.map((system) => (
        <option value={system.value} key={system.value}>
          {system.label}
        </option>
      ))}
    </select>
  );
}

export default async function OfficePage({ searchParams }: OfficePageProps) {
  const params = await searchParams;
  const prisma = requirePrismaClient();
  const [
    tasks,
    notes,
    credentials,
    implementations,
    templates,
    shortcuts,
    roadmapItems,
  ] = await Promise.all([
    prisma.officeTask.findMany({ orderBy: [{ completed: "asc" }, { createdAt: "desc" }] }),
    prisma.officeNote.findMany({ orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }] }),
    prisma.demoCredential.findMany({ orderBy: [{ systemSlug: "asc" }, { label: "asc" }] }),
    prisma.officeImplementation.findMany({ orderBy: [{ status: "asc" }, { updatedAt: "desc" }] }),
    prisma.messageTemplate.findMany({ orderBy: { updatedAt: "desc" } }),
    prisma.quickShortcut.findMany({ orderBy: [{ group: "asc" }, { name: "asc" }] }),
    prisma.roadmapItem.findMany({ orderBy: [{ status: "asc" }, { updatedAt: "desc" }] }),
  ]);
  const taskFilter = param(params.tasks) || "pending";
  const noteFilter = param(params.notes) || "active";
  const roadmapStatus = param(params.status);
  const roadmapSystem = param(params.system);
  const templateSystem = param(params.templateSystem);
  const templateChannel = param(params.channel);
  const visibleTasks = tasks.filter((task) =>
    taskFilter === "all" ? true : taskFilter === "done" ? task.completed : !task.completed,
  );
  const visibleNotes = notes.filter((note) =>
    noteFilter === "all" ? true : noteFilter === "archived" ? note.archived : !note.archived,
  );
  const visibleRoadmap = roadmapItems.filter(
    (item) =>
      (!roadmapStatus || item.status === roadmapStatus) &&
      (!roadmapSystem || item.systemSlug === roadmapSystem),
  );
  const visibleTemplates = templates.filter(
    (item) =>
      (!templateSystem || item.systemSlug === templateSystem) &&
      (!templateChannel || item.channel === templateChannel),
  );

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <PageHeader
        eyebrow="Operações"
        title="Meu Escritório"
        description="Rotina interna, materiais reutilizáveis, acessos demo e evolução dos sistemas."
      />

      <section id="tarefas" className={cardClass}>
        <div className="mb-4 flex items-center gap-2">
          <ClipboardList className="size-5 text-brand" aria-hidden="true" />
          <div>
            <h2 className="font-semibold text-zinc-100">To-Do operacional multi-sistema</h2>
            <p className="text-xs text-zinc-500">Acompanhe atividades por prioridade, categoria e sistema.</p>
          </div>
        </div>
        <form action={createOfficeTaskAction} className="grid gap-2 md:grid-cols-[2fr_1fr_1fr_1fr_auto]">
          <input name="title" required minLength={2} maxLength={160} placeholder="Nova tarefa operacional" className={fieldClass} />
          <select name="priority" defaultValue="NORMAL" className={fieldClass}>
            {OFFICE_TASK_PRIORITIES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <select name="category" defaultValue="Operacional" className={fieldClass}>
            {OFFICE_TASK_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
          </select>
          {systemSelect("systemSlug")}
          <button className={buttonClass}><Plus className="size-4" />Adicionar</button>
        </form>
        <div className="my-4 flex flex-wrap gap-2">
          {[
            ["pending", "Pendentes"],
            ["done", "Finalizadas"],
            ["all", "Todas"],
          ].map(([value, label]) => (
            <Link key={value} href={`/bc-core/escritorio?tasks=${value}#tarefas`} className={taskFilter === value ? buttonClass : subtleButtonClass}>{label}</Link>
          ))}
        </div>
        <ul className="divide-y divide-zinc-800">
          {visibleTasks.length ? visibleTasks.map((task) => (
            <li key={task.id} className="flex flex-wrap items-center gap-3 py-3">
              <form action={toggleOfficeTaskAction}>
                <input type="hidden" name="id" value={task.id} />
                <button aria-label={task.completed ? "Reabrir tarefa" : "Concluir tarefa"} className={task.completed ? "text-accent" : "text-zinc-600 hover:text-brand"}>
                  {task.completed ? <Check className="size-5" /> : <Circle className="size-5" />}
                </button>
              </form>
              <div className="min-w-0 flex-1">
                <p className={task.completed ? "text-sm text-zinc-500 line-through" : "text-sm text-zinc-200"}>{task.title}</p>
                <p className="mt-1 text-xs text-zinc-500">{OFFICE_TASK_PRIORITY_LABELS[task.priority]} · {task.category} · {officeSystemLabel(task.systemSlug)}</p>
              </div>
              <details className="text-xs text-zinc-400">
                <summary className="cursor-pointer">Editar</summary>
                <form action={updateOfficeTaskAction} className="mt-2 grid min-w-56 gap-2 rounded-xl border border-zinc-800 bg-background p-3">
                  <input type="hidden" name="id" value={task.id} />
                  <input name="title" required defaultValue={task.title} className={fieldClass} />
                  <select name="priority" defaultValue={task.priority} className={fieldClass}>{OFFICE_TASK_PRIORITIES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
                  <select name="category" defaultValue={task.category} className={fieldClass}>{OFFICE_TASK_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select>
                  {systemSelect("systemSlug", task.systemSlug ?? "bctech", true)}
                  <button className={buttonClass}>Salvar tarefa</button>
                </form>
              </details>
              <form id={`delete-task-${task.id}`} action={deleteOfficeTaskAction}>
                <input type="hidden" name="id" value={task.id} />
              </form>
              <ConfirmDialogButton
                triggerLabel={<Trash2 className="size-4" aria-hidden="true" />}
                triggerClassName="text-zinc-500 hover:text-red-400"
                title="Excluir tarefa"
                message={`Tem certeza que deseja excluir a tarefa "${task.title}"? Esta ação não pode ser desfeita.`}
                formId={`delete-task-${task.id}`}
              />
            </li>
          )) : <li className="py-4 text-sm text-zinc-500">Nenhuma tarefa neste filtro.</li>}
        </ul>
      </section>

      <section id="notas" className={cardClass}>
        <div className="mb-4 flex items-center gap-2">
          <StickyNote className="size-5 text-brand" aria-hidden="true" />
          <div><h2 className="font-semibold text-zinc-100">Bloco de notas rápidas</h2><p className="text-xs text-zinc-500">Notas internas organizadas e fixadas no topo.</p></div>
        </div>
        <details className="mb-4 rounded-xl border border-zinc-800 p-3">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-brand"><Plus className="size-4" />Nova nota</summary>
          <form action={createOfficeNoteAction} className="mt-3 grid gap-2 sm:grid-cols-2">
            <input name="title" required minLength={2} maxLength={160} placeholder="Título da nota" className={fieldClass} />
            {systemSelect("systemSlug", "bctech", true)}
            <textarea name="content" required minLength={1} maxLength={10000} rows={4} placeholder="Conteúdo..." className={`${fieldClass} resize-y sm:col-span-2`} />
            <button className={`${buttonClass} sm:col-span-2 sm:justify-self-start`}>Salvar nota</button>
          </form>
        </details>
        <div className="mb-4 flex flex-wrap gap-2">
          {[
            ["active", "Ativas"],
            ["archived", "Finalizadas"],
            ["all", "Todas"],
          ].map(([value, label]) => <Link key={value} href={`/bc-core/escritorio?notes=${value}#notas`} className={noteFilter === value ? buttonClass : subtleButtonClass}>{label}</Link>)}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {visibleNotes.length ? visibleNotes.map((note) => (
            <article key={note.id} className="rounded-xl border border-zinc-800 bg-background/40 p-4">
              <div className="flex items-start justify-between gap-2">
                <div><h3 className="font-medium text-zinc-100">{note.title}</h3><p className="mt-1 text-xs text-zinc-500">{officeSystemLabel(note.systemSlug)} · {formatDate(note.updatedAt)}</p></div>
                <div className="flex gap-2">
                  <form action={toggleOfficeNoteFieldAction}><input type="hidden" name="id" value={note.id} /><input type="hidden" name="field" value="pinned" /><button aria-label={note.pinned ? "Desafixar nota" : "Fixar nota"} className={note.pinned ? "text-brand" : "text-zinc-500"}><Pin className="size-4" /></button></form>
                  <form action={toggleOfficeNoteFieldAction}><input type="hidden" name="id" value={note.id} /><input type="hidden" name="field" value="archived" /><button aria-label={note.archived ? "Reativar nota" : "Finalizar nota"} className="text-zinc-500 hover:text-accent"><Archive className="size-4" /></button></form>
                  <form id={`delete-note-${note.id}`} action={deleteOfficeNoteAction}>
                    <input type="hidden" name="id" value={note.id} />
                  </form>
                  <ConfirmDialogButton
                    triggerLabel={<Trash2 className="size-4" aria-hidden="true" />}
                    triggerClassName="text-zinc-500 hover:text-red-400"
                    title="Excluir nota"
                    message={`Tem certeza que deseja excluir a nota "${note.title}"? Esta ação não pode ser desfeita.`}
                    formId={`delete-note-${note.id}`}
                  />
                </div>
              </div>
              <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap break-words font-sans text-sm leading-6 text-zinc-300">{note.content}</pre>
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton text={note.content} label="Copiar texto" />
                <details className="text-xs">
                  <summary className={subtleButtonClass}>Editar</summary>
                  <form action={updateOfficeNoteAction} className="mt-2 grid gap-2 rounded-xl border border-zinc-800 bg-background p-3">
                    <input type="hidden" name="id" value={note.id} />
                    <input name="title" required defaultValue={note.title} className={fieldClass} />
                    {systemSelect("systemSlug", note.systemSlug ?? "bctech", true)}
                    <textarea name="content" required defaultValue={note.content} rows={5} className={fieldClass} />
                    <button className={buttonClass}>Salvar edição</button>
                  </form>
                </details>
              </div>
            </article>
          )) : <p className="text-sm text-zinc-500">Nenhuma nota neste filtro.</p>}
        </div>
      </section>

      <section id="credenciais" className={cardClass}>
        <div className="mb-4"><h2 className="font-semibold text-zinc-100">Cofre de credenciais demo</h2><p className="text-xs text-zinc-500">Acesso restrito à sessão autenticada do backoffice. Não armazene credenciais de clientes.</p></div>
        <details className="mb-4 rounded-xl border border-zinc-800 p-3">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-brand"><Plus className="size-4" />Nova credencial</summary>
          <form action={createDemoCredentialAction} className="mt-3 grid gap-2 sm:grid-cols-2">
            <input name="label" required placeholder="Rótulo" className={fieldClass} />
            {systemSelect("systemSlug")}
            <input name="roleBadge" required placeholder="Perfil (ex.: Admin demo)" className={fieldClass} />
            <input name="loginIdentifier" required placeholder="Login/CPF de demonstração" className={fieldClass} />
            <input name="secretValue" type="password" required placeholder="Senha demo" className={fieldClass} />
            <input name="loginUrl" type="url" placeholder="URL de login (opcional)" className={fieldClass} />
            <textarea name="notes" placeholder="Observações (opcional)" rows={2} className={`${fieldClass} sm:col-span-2`} />
            <button className={`${buttonClass} sm:col-span-2 sm:justify-self-start`}>Salvar credencial</button>
          </form>
        </details>
        <div className="grid gap-3 lg:grid-cols-2">
          {credentials.length ? credentials.map((credential) => (
            <CredentialCard
              key={credential.id}
              credential={credential}
              systemLabel={officeSystemLabel(credential.systemSlug)}
              actions={{
                updateAction: updateDemoCredentialAction,
                deleteAction: deleteDemoCredentialAction,
                fieldClass,
                buttonClass,
                systemOptions: OFFICE_SYSTEMS,
              }}
            />
          )) : <p className="text-sm text-zinc-500">Nenhuma credencial demo cadastrada.</p>}
        </div>
      </section>

      <section id="implementacoes" className={cardClass}>
        <div className="mb-4">
          <h2 className="font-semibold text-zinc-100">Implementações acompanhadas</h2>
          <p className="text-xs text-zinc-500">Registre o que está sendo implantado em cada sistema, com editar e excluir protegidos.</p>
        </div>
        <details className="mb-4 rounded-xl border border-zinc-800 p-3">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-brand"><Plus className="size-4" />Nova implementação</summary>
          <form action={createOfficeImplementationAction} className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <input name="title" required minLength={2} maxLength={160} placeholder="Título da implementação" className={fieldClass} />
            {systemSelect("systemSlug", "bctech", true)}
            <select name="status" defaultValue="planejada" className={fieldClass}>
              {Object.entries(OFFICE_IMPLEMENTATION_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <input name="startedAt" type="date" className={fieldClass} />
            <input name="finishedAt" type="date" className={fieldClass} />
            <textarea name="description" rows={2} placeholder="Descrição (opcional)" className={`${fieldClass} sm:col-span-2 lg:col-span-3`} />
            <button className={`${buttonClass} sm:col-span-2 lg:col-span-3`}>Salvar implementação</button>
          </form>
        </details>
        <div className="grid gap-3 lg:grid-cols-2">
          {implementations.length ? implementations.map((item) => {
            const dateValue = (value: Date | null) => value ? value.toISOString().slice(0, 10) : "";
            const status = (item.status in OFFICE_IMPLEMENTATION_STATUS_LABELS
              ? item.status
              : "planejada") as keyof typeof OFFICE_IMPLEMENTATION_STATUS_LABELS;

            return (
              <article key={item.id} className="rounded-xl border border-zinc-800 bg-background/40 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-medium text-zinc-100">{item.title}</h3>
                    <p className="mt-1 text-xs text-zinc-500">
                      {officeSystemLabel(item.systemSlug)} · {OFFICE_IMPLEMENTATION_STATUS_LABELS[status]}
                    </p>
                  </div>
                </div>
                {item.description ? <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-400">{item.description}</p> : null}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-3 text-xs">
                  <details>
                    <summary className="inline-flex cursor-pointer items-center gap-1.5 text-zinc-300 hover:text-brand"><Pencil className="size-3.5" />Editar</summary>
                    <form action={updateOfficeImplementationAction} className="mt-2 grid gap-2 rounded-xl border border-zinc-800 bg-background p-3 sm:grid-cols-2">
                      <input type="hidden" name="id" value={item.id} />
                      <input name="title" required defaultValue={item.title} className={fieldClass} />
                      {systemSelect("systemSlug", item.systemSlug ?? "bctech", true)}
                      <select name="status" defaultValue={status} className={fieldClass}>
                        {Object.entries(OFFICE_IMPLEMENTATION_STATUS_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                      <input name="startedAt" type="date" defaultValue={dateValue(item.startedAt)} className={fieldClass} />
                      <input name="finishedAt" type="date" defaultValue={dateValue(item.finishedAt)} className={fieldClass} />
                      <textarea name="description" rows={2} defaultValue={item.description ?? ""} className={`${fieldClass} sm:col-span-2`} />
                      <button className={`${buttonClass} sm:col-span-2`}>Salvar alterações</button>
                    </form>
                  </details>
                  <form id={`delete-implementation-${item.id}`} action={deleteOfficeImplementationAction}>
                    <input type="hidden" name="id" value={item.id} />
                  </form>
                  <ConfirmDialogButton
                    triggerLabel="Excluir"
                    triggerClassName="text-xs font-medium text-rose-400 hover:text-rose-300"
                    title="Excluir implementação"
                    message={`Tem certeza que deseja excluir a implementação "${item.title}"? Esta ação não pode ser desfeita.`}
                    formId={`delete-implementation-${item.id}`}
                  />
                </div>
              </article>
            );
          }) : <p className="text-sm text-zinc-500">Nenhuma implementação cadastrada.</p>}
        </div>
      </section>

      <section id="templates" className={cardClass}>
        <div className="mb-4"><h2 className="font-semibold text-zinc-100">Scripts & mensagens prontas</h2><p className="text-xs text-zinc-500">Respostas reutilizáveis para os canais de atendimento.</p></div>
        <details className="mb-4 rounded-xl border border-zinc-800 p-3">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-brand"><Plus className="size-4" />Novo template</summary>
          <form action={createMessageTemplateAction} className="mt-3 grid gap-2 sm:grid-cols-2">
            <input name="title" required placeholder="Título" className={fieldClass} />
            <select name="channel" defaultValue="WHATSAPP" className={fieldClass}>{MESSAGE_CHANNELS.map((channel) => <option key={channel.value} value={channel.value}>{channel.label}</option>)}</select>
            {systemSelect("systemSlug", "bctech", true)}
            <textarea name="body" required rows={4} placeholder="Mensagem completa..." className={`${fieldClass} sm:col-span-2`} />
            <button className={`${buttonClass} sm:col-span-2 sm:justify-self-start`}>Salvar template</button>
          </form>
        </details>
        <form method="get" className="mb-4 grid gap-2 sm:grid-cols-3">
          <select name="templateSystem" defaultValue={templateSystem} className={fieldClass}><option value="">Todos os sistemas</option>{OFFICE_SYSTEMS.map((system) => <option key={system.value} value={system.value}>{system.label}</option>)}</select>
          <select name="channel" defaultValue={templateChannel} className={fieldClass}><option value="">Todos os canais</option>{MESSAGE_CHANNELS.map((channel) => <option key={channel.value} value={channel.value}>{channel.label}</option>)}</select>
          <button className={subtleButtonClass}>Filtrar templates</button>
        </form>
        <div className="grid gap-3 md:grid-cols-2">
          {visibleTemplates.length ? visibleTemplates.map((template) => <article key={template.id} className="rounded-xl border border-zinc-800 bg-background/40 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-medium text-zinc-100">{template.title}</h3><p className="mt-1 text-xs text-zinc-500">{MESSAGE_CHANNEL_LABELS[template.channel]} · {officeSystemLabel(template.systemSlug)}</p></div><CopyButton text={template.body} label="Copiar Mensagem" className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white hover:bg-brand/90" /></div>
            <pre className="mt-3 whitespace-pre-wrap break-words font-sans text-sm leading-6 text-zinc-300">{template.body}</pre>
          </article>) : <p className="text-sm text-zinc-500">Nenhum template neste filtro.</p>}
        </div>
      </section>

      <section id="atalhos" className={cardClass}>
        <div className="mb-4"><h2 className="font-semibold text-zinc-100">Atalhos rápidos</h2><p className="text-xs text-zinc-500">Acesse ferramentas da operação sem sair do painel.</p></div>
        <form action={createQuickShortcutAction} className="mb-4 grid gap-2 sm:grid-cols-[1fr_1.5fr_1fr_auto]">
          <input name="name" required placeholder="Nome" className={fieldClass} />
          <input name="url" type="url" required placeholder="https://" className={fieldClass} />
          <select name="group" defaultValue="INFRASTRUCTURE" className={fieldClass}>{SHORTCUT_GROUPS.map((group) => <option key={group.value} value={group.value}>{group.label}</option>)}</select>
          <button className={buttonClass}><Plus className="size-4" />Adicionar</button>
        </form>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shortcuts.length ? shortcuts.map((shortcut) => <article key={shortcut.id} className="rounded-xl border border-zinc-800 bg-background/40 p-4">
            <Link href={shortcut.url} target="_blank" rel="noreferrer" className="font-medium text-zinc-100 hover:text-brand">{shortcut.name}</Link>
            <p className="mt-1 truncate text-xs text-zinc-500">{SHORTCUT_GROUP_LABELS[shortcut.group]}</p>
            <details className="mt-3">
              <summary className={subtleButtonClass}>Editar</summary>
              <form action={updateQuickShortcutAction} className="mt-2 grid gap-2">
                <input type="hidden" name="id" value={shortcut.id} />
                <input name="name" required defaultValue={shortcut.name} className={fieldClass} />
                <input name="url" type="url" required defaultValue={shortcut.url} className={fieldClass} />
                <select name="group" defaultValue={shortcut.group} className={fieldClass}>{SHORTCUT_GROUPS.map((group) => <option key={group.value} value={group.value}>{group.label}</option>)}</select>
                <button className={buttonClass}>Salvar</button>
              </form>
            </details>
            <form id={`delete-shortcut-${shortcut.id}`} action={deleteQuickShortcutAction}>
              <input type="hidden" name="id" value={shortcut.id} />
            </form>
            <ConfirmDialogButton
              triggerLabel="Excluir atalho"
              triggerClassName="mt-2 text-xs text-zinc-500 hover:text-red-400"
              title="Excluir atalho"
              message={`Tem certeza que deseja excluir o atalho "${shortcut.name}"? Esta ação não pode ser desfeita.`}
              formId={`delete-shortcut-${shortcut.id}`}
            />
          </article>) : <p className="text-sm text-zinc-500">Nenhum atalho cadastrado.</p>}
        </div>
      </section>

      <section id="roadmap" className={cardClass}>
        <div className="mb-4 flex items-center gap-2"><Lightbulb className="size-5 text-brand" /><div><h2 className="font-semibold text-zinc-100">Implantações futuras (Roadmap)</h2><p className="text-xs text-zinc-500">Planeje módulos e acompanhe sua evolução.</p></div></div>
        <details className="mb-4 rounded-xl border border-zinc-800 p-3">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-brand"><Plus className="size-4" />Nova ideia de módulo</summary>
          <form action={createRoadmapItemAction} className="mt-3 grid gap-2 sm:grid-cols-2">
            <input name="title" required placeholder="Título da ideia" className={fieldClass} />
            {systemSelect("systemSlug")}
            <input name="moduleTag" required placeholder="Módulo" className={fieldClass} />
            <select name="priority" defaultValue="NORMAL" className={fieldClass}>{ROADMAP_PRIORITY_VALUES.map((priority) => <option key={priority} value={priority}>{ROADMAP_PRIORITY_LABELS[priority]}</option>)}</select>
            <textarea name="scopeDescription" required minLength={5} rows={4} placeholder="Descrição do escopo..." className={`${fieldClass} sm:col-span-2`} />
            <input type="hidden" name="sourceTicketId" value="" />
            <button className={`${buttonClass} sm:col-span-2 sm:justify-self-start`}>Criar ideia</button>
          </form>
        </details>
        <form method="get" className="mb-4 grid gap-2 sm:grid-cols-3">
          <select name="status" defaultValue={roadmapStatus} className={fieldClass}><option value="">Todas</option>{ROADMAP_STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select>
          <select name="system" defaultValue={roadmapSystem} className={fieldClass}><option value="">Todos os sistemas</option>{OFFICE_SYSTEMS.map((system) => <option key={system.value} value={system.value}>{system.label}</option>)}</select>
          <button className={subtleButtonClass}>Filtrar roadmap</button>
        </form>
        <div className="grid gap-3 lg:grid-cols-2">
          {visibleRoadmap.length ? visibleRoadmap.map((item) => {
            const scope = `Título: ${item.title}\nSistema: ${officeSystemLabel(item.systemSlug)}\nMódulo: ${item.moduleTag}\n\nEscopo:\n${item.scopeDescription}`;
            return <article key={item.id} className="rounded-xl border border-zinc-800 bg-background/40 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-medium text-zinc-100">{item.title}</h3><p className="mt-1 text-xs text-zinc-500">{officeSystemLabel(item.systemSlug)} · {item.moduleTag} · {ROADMAP_PRIORITY_LABELS[item.priority]}</p></div>
                <form action={updateRoadmapStatusAction} className="flex items-center gap-2"><input type="hidden" name="id" value={item.id} /><select name="status" defaultValue={item.status} className={`${fieldClass} min-w-32`}>{ROADMAP_STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select><button className={subtleButtonClass}>Atualizar</button></form>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-300">{item.scopeDescription}</p>
              <div className="mt-3"><CopyButton text={scope} label="Copiar Escopo" /></div>
            </article>;
          }) : <p className="text-sm text-zinc-500">Nenhuma ideia neste filtro.</p>}
        </div>
      </section>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";

import { submitLeadAction } from "@/app/actions/lead-actions";
import { ProductIcon } from "@/components/product-icon";
import type { LeadFormState } from "@/lib/leads";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

const initialState: LeadFormState = { status: "idle", message: null };

const fieldClassName =
  "w-full rounded-xl border border-zinc-800 bg-background px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 transition-colors focus:border-brand/60 focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60";

const labelClassName = "text-xs font-medium text-zinc-400";

const privacyNoticeLinkClassName =
  "font-medium text-zinc-300 underline decoration-zinc-500 underline-offset-2 transition-colors duration-200 hover:text-brand hover:decoration-brand";

export type LeadProductOption = {
  slug: string;
  name: string;
  tagline: string;
};

type LeadFormProps = {
  defaultProductSlug?: string;
  fixedProduct?: {
    slug: string;
    name: string;
  };
  productOptions?: LeadProductOption[];
  className?: string;
};

type LeadFormValues = {
  name: string;
  email: string;
  phone: string;
  company: string;
  productSlug: string;
  message: string;
};

export function LeadForm({
  defaultProductSlug,
  fixedProduct,
  productOptions = [],
  className,
}: LeadFormProps) {
  const [state, formAction, isPending] = useActionState(
    submitLeadAction,
    initialState,
  );
  const [values, setValues] = useState<LeadFormValues>({
    name: "",
    email: "",
    phone: "",
    company: "",
    productSlug: defaultProductSlug ?? "",
    message: "",
  });

  function updateField<K extends keyof LeadFormValues>(
    field: K,
    value: LeadFormValues[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  if (state.status === "success") {
    return (
      <div
        role="status"
        className={cn(
          "flex flex-col items-start gap-4 rounded-2xl border border-accent/30 bg-accent/5 p-6",
          className,
        )}
      >
        <span className="grid size-11 place-items-center rounded-full bg-accent/10 text-accent">
          <CheckCircle2 className="size-6" aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-lg font-semibold text-zinc-100">
            Contato registrado
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-zinc-400">
            {state.message}
          </p>
        </div>
        {state.whatsappUrl ? (
          <a
            href={state.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            Continuar no WhatsApp
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <form action={formAction} className={cn("space-y-4", className)}>
      {fixedProduct ? (
        <div className="flex items-center gap-3 rounded-xl border border-brand/25 bg-brand/5 px-3 py-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-brand/30 bg-background/60 text-brand">
            <ProductIcon slug={fixedProduct.slug} className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.16em] text-zinc-500">
              Sistema de interesse
            </p>
            <p className="truncate text-sm font-medium text-zinc-100">
              {fixedProduct.name}
            </p>
          </div>
          <input
            type="hidden"
            name="productSlug"
            value={fixedProduct.slug}
          />
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="lead-name" className={labelClassName}>
            Seu nome
          </label>
          <input
            id="lead-name"
            name="name"
            type="text"
            required
            minLength={2}
            maxLength={120}
            autoComplete="name"
            placeholder="Como podemos chamar você?"
            disabled={isPending}
            value={values.name}
            onChange={(event) => updateField("name", event.target.value)}
            className={fieldClassName}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="lead-email" className={labelClassName}>
            E-mail
          </label>
          <input
            id="lead-email"
            name="email"
            type="email"
            required
            maxLength={180}
            autoComplete="email"
            placeholder="voce@empresa.com.br"
            disabled={isPending}
            value={values.email}
            onChange={(event) => updateField("email", event.target.value)}
            className={fieldClassName}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="lead-phone" className={labelClassName}>
            WhatsApp
          </label>
          <input
            id="lead-phone"
            name="phone"
            type="tel"
            required
            maxLength={30}
            inputMode="tel"
            autoComplete="tel"
            placeholder="(11) 99999-9999"
            disabled={isPending}
            value={values.phone}
            onChange={(event) => updateField("phone", event.target.value)}
            className={fieldClassName}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="lead-company" className={labelClassName}>
            Empresa ou igreja <span className="text-zinc-600">(opcional)</span>
          </label>
          <input
            id="lead-company"
            name="company"
            type="text"
            maxLength={120}
            autoComplete="organization"
            placeholder="Nome do seu negócio"
            disabled={isPending}
            value={values.company}
            onChange={(event) => updateField("company", event.target.value)}
            className={fieldClassName}
          />
        </div>
      </div>

      {!fixedProduct ? (
        <div className="space-y-1.5">
          <label htmlFor="lead-product" className={labelClassName}>
            Qual sistema você quer conhecer?
          </label>
          <select
            id="lead-product"
            name="productSlug"
            disabled={isPending}
            value={values.productSlug}
            onChange={(event) => updateField("productSlug", event.target.value)}
            className={fieldClassName}
          >
            <option value="">Ainda não sei, quero orientação</option>
            {productOptions.map((product) => (
              <option key={product.slug} value={product.slug}>
                {product.name} — {product.tagline}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label htmlFor="lead-message" className={labelClassName}>
          Conte um pouco sobre a sua necessidade{" "}
          <span className="text-zinc-600">(opcional)</span>
        </label>
        <textarea
          id="lead-message"
          name="message"
          rows={4}
          maxLength={2000}
          placeholder="Ex.: tenho uma loja e quero organizar o estoque e o caixa."
          disabled={isPending}
          value={values.message}
          onChange={(event) => updateField("message", event.target.value)}
          className={cn(fieldClassName, "resize-y")}
        />
      </div>

      <div className="hidden" aria-hidden="true">
        <label htmlFor="lead-website">Não preencha este campo</label>
        <input
          id="lead-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      {state.status === "error" && state.message ? (
        <p
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/5 px-3 py-2 text-xs font-medium leading-relaxed text-red-700 dark:border-red-400/30 dark:bg-red-400/5 dark:text-red-300"
        >
          {state.message}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-[0_0_36px_-14px_rgba(168,85,247,0.9)] transition-colors hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <MessageCircle className="size-4" aria-hidden="true" />
        )}
        {isPending ? "Enviando..." : "Enviar e falar no WhatsApp"}
      </button>

      <div className="flex items-start gap-2 rounded-xl border border-zinc-800/70 bg-surface-elevated/40 px-3 py-2.5 text-left text-xs leading-relaxed text-zinc-400">
        <ShieldCheck
          className="mt-0.5 size-3.5 shrink-0 text-brand"
          aria-hidden="true"
        />
        <p className="text-pretty">
          A BritosCode.Tech trata os dados informados para responder a este
          contato e elaborar uma proposta, conforme a{" "}
          <Link
            href="/politica-de-privacidade"
            className={privacyNoticeLinkClassName}
          >
            Política de Privacidade
          </Link>{" "}
          e o{" "}
          <Link href="/lgpd" className={privacyNoticeLinkClassName}>
            Portal LGPD
          </Link>
          . Ao enviar, você declara que leu este aviso e concorda com esse
          tratamento, e será direcionado ao WhatsApp da equipe BCTech com os
          dados deste formulário na mensagem. Para acessar, corrigir ou excluir
          seus dados, fale com{" "}
          <a
            href={`mailto:${SITE.privacyEmail}`}
            className={privacyNoticeLinkClassName}
          >
            {SITE.privacyEmail}
          </a>
          . Não envie dados sensíveis, como informações de saúde, religião ou
          biometria.
        </p>
      </div>
    </form>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import { Brand } from "@/components/brand";
import {
  getAdminSession,
  isAuthConfigured,
} from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/prisma";
import { SITE } from "@/lib/site";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Acesso administrativo",
  description: "Acesso restrito ao painel administrativo da BCTech.",
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  const session = await getAdminSession();

  if (session?.role === "ADMIN") {
    redirect("/admin");
  }

  let configError: string | null = null;

  if (!isAuthConfigured()) {
    configError =
      "AUTH_SECRET não configurado. Gere uma chave com pelo menos 32 caracteres e reinicie a aplicação.";
  } else if (!isDatabaseConfigured) {
    configError =
      "DATABASE_URL não configurada. O login precisa do banco de dados para validar as credenciais.";
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_50%_at_50%_0%,rgba(168,85,247,0.2),transparent)]"
      />

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Brand />
        </div>

        <section className="rounded-3xl border border-zinc-800 bg-surface p-6 shadow-[0_30px_90px_-40px_rgba(168,85,247,0.7)] sm:p-8">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-brand/30 bg-brand/10 text-brand">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-zinc-50">
                Painel administrativo
              </h1>
              <p className="mt-1 text-sm text-zinc-400">
                Acesso restrito à equipe {SITE.company}.
              </p>
            </div>
          </div>

          <div className="mt-6">
            <LoginForm
              disabled={Boolean(configError)}
              configError={configError}
            />
          </div>

          <p className="mt-5 text-center text-[11px] leading-relaxed text-zinc-600">
            Sessão protegida por cookie HttpOnly assinado com HMAC-SHA256 e
            senha verificada com scrypt. Não compartilhe suas credenciais.
          </p>
        </section>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-500 transition-colors hover:text-zinc-300"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Voltar para o site
          </Link>
        </div>
      </div>
    </main>
  );
}

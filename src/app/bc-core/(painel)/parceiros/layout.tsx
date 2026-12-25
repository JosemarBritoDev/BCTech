import type { Metadata } from "next";

import { requireAdmin } from "@/lib/auth/session";
import { ParceirosTabs } from "./parceiros-tabs";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Parceiros",
  description:
    "Gestão do Programa de Parceiros BCTech: sistemas afiliáveis, parceiros, indicações, fechamento 25–24 e repasses Pix.",
  robots: { index: false, follow: false },
};

export default async function ParceirosAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireAdmin();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <ParceirosTabs />
      {children}
    </div>
  );
}

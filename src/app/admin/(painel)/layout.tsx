import type { Metadata } from "next";
import { Building2, LayoutDashboard, LifeBuoy } from "lucide-react";

import { DashboardShell, type DashboardNavItem } from "@/components/dashboard-shell";
import { requireAdminSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Painel administrativo",
  description: "Painel administrativo da BCTech.",
  robots: { index: false, follow: false },
};

const nav: DashboardNavItem[] = [
  { label: "Visão geral", href: "#visao", icon: LayoutDashboard, active: true },
  { label: "Clientes", href: "#clientes", icon: Building2 },
  { label: "Chamados", href: "#chamados", icon: LifeBuoy },
];

function getInitials(name: string) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");

  return initials || "BC";
}

export default async function AdminPanelLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await requireAdminSession();

  return (
    <DashboardShell
      user={{
        name: session.name,
        role: "Administrador",
        initials: getInitials(session.name),
      }}
      nav={nav}
      title="Painel Admin BCTech"
      subtitle={session.email}
      badge="Admin"
    >
      {children}
    </DashboardShell>
  );
}

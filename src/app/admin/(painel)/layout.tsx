import type { Metadata } from "next";

import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Painel administrativo",
  description: "Backoffice operacional da BCTech.",
  robots: { index: false, follow: false },
};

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
  const session = await requireAdmin();

  return (
    <AdminShell
      user={{
        name: session.name,
        email: session.email,
        initials: getInitials(session.name),
      }}
    >
      {children}
    </AdminShell>
  );
}

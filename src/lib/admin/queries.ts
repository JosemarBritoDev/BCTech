import { requirePrismaClient } from "@/lib/prisma";

export type AdminBillingStatus =
  | "ACTIVE"
  | "OVERDUE"
  | "INACTIVE"
  | "CANCELLED"
  | "NONE";

export type AdminTicketStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED";
export type AdminTicketPriority = "LOW" | "MEDIUM" | "HIGH";

export type AdminClientRow = {
  id: string;
  name: string;
  document: string;
  products: string[];
  plan: string;
  mrr: number;
  status: AdminBillingStatus;
};

export type AdminTicketRow = {
  id: string;
  protocol: string;
  title: string;
  status: AdminTicketStatus;
  priority: AdminTicketPriority;
  clientName: string;
  productName: string;
  createdAt: Date;
};

export type AdminMetrics = {
  mrrTotal: number;
  activeSubscriptions: number;
  totalClients: number;
  activeClients: number;
  overdueClients: number;
  openTickets: number;
  highPriorityTickets: number;
};

export type AdminSnapshot = {
  metrics: AdminMetrics;
  clients: AdminClientRow[];
  tickets: AdminTicketRow[];
};

function toProtocol(id: string) {
  const normalized = id.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();

  return `SUP-${normalized.slice(-6)}`;
}

/**
 * Consulta os dados reais do painel. Qualquer falha de banco é propagada para
 * a página exibir um erro explícito — nunca há fallback silencioso.
 */
export async function getAdminSnapshot(): Promise<AdminSnapshot> {
  const prisma = requirePrismaClient();

  const [
    mrrAggregate,
    activeSubscriptions,
    totalClients,
    activeClients,
    overdueClients,
    openTickets,
    highPriorityTickets,
    clientRecords,
    ticketRecords,
  ] = await Promise.all([
    prisma.subscription.aggregate({
      where: { status: "ACTIVE" },
      _sum: { amount: true },
    }),
    prisma.subscription.count({ where: { status: "ACTIVE" } }),
    prisma.client.count(),
    prisma.client.count({
      where: { subscriptions: { some: { status: "ACTIVE" } } },
    }),
    prisma.client.count({
      where: { subscriptions: { some: { status: "OVERDUE" } } },
    }),
    prisma.ticket.count({
      where: { status: { in: ["OPEN", "IN_PROGRESS"] } },
    }),
    prisma.ticket.count({
      where: {
        status: { in: ["OPEN", "IN_PROGRESS"] },
        priority: "HIGH",
      },
    }),
    prisma.client.findMany({
      take: 10,
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        document: true,
        subscriptions: {
          select: {
            status: true,
            planName: true,
            amount: true,
            product: { select: { name: true } },
          },
        },
      },
    }),
    prisma.ticket.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        createdAt: true,
        client: { select: { name: true } },
        product: { select: { name: true } },
      },
    }),
  ]);

  const clients: AdminClientRow[] = clientRecords.map((client) => {
    const activeSubscriptionsByClient = client.subscriptions.filter(
      (subscription) => subscription.status === "ACTIVE",
    );

    let status: AdminBillingStatus = "NONE";

    if (
      client.subscriptions.some(
        (subscription) => subscription.status === "OVERDUE",
      )
    ) {
      status = "OVERDUE";
    } else if (activeSubscriptionsByClient.length > 0) {
      status = "ACTIVE";
    } else if (
      client.subscriptions.some(
        (subscription) => subscription.status === "CANCELLED",
      )
    ) {
      status = "CANCELLED";
    } else if (client.subscriptions.length > 0) {
      status = "INACTIVE";
    }

    const primarySubscription =
      activeSubscriptionsByClient[0] ??
      client.subscriptions.find(
        (subscription) => subscription.status === "OVERDUE",
      ) ??
      client.subscriptions[0];

    return {
      id: client.id,
      name: client.name,
      document: client.document,
      products: [
        ...new Set(
          client.subscriptions.map(
            (subscription) => subscription.product.name,
          ),
        ),
      ],
      plan: primarySubscription?.planName ?? "Sem plano",
      mrr: activeSubscriptionsByClient.reduce(
        (total, subscription) => total + Number(subscription.amount),
        0,
      ),
      status,
    };
  });

  const tickets: AdminTicketRow[] = ticketRecords.map((ticket) => ({
    id: ticket.id,
    protocol: toProtocol(ticket.id),
    title: ticket.title,
    status: ticket.status,
    priority: ticket.priority,
    clientName: ticket.client.name,
    productName: ticket.product.name,
    createdAt: ticket.createdAt,
  }));

  return {
    metrics: {
      mrrTotal: Number(mrrAggregate._sum.amount ?? 0),
      activeSubscriptions,
      totalClients,
      activeClients,
      overdueClients,
      openTickets,
      highPriorityTickets,
    },
    clients,
    tickets,
  };
}

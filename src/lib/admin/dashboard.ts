import type {
  LeadStatus,
  SubscriptionStatus,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from "@/generated/prisma/enums";
import {
  addDays,
  startOfTodayUtc,
} from "@/lib/admin/helpers";
import { requirePrismaClient } from "@/lib/prisma";

export type DashboardLead = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  status: LeadStatus;
  createdAt: Date;
  productName: string | null;
};

export type DashboardRenewal = {
  id: string;
  clientName: string;
  productName: string;
  planName: string;
  amount: number;
  status: SubscriptionStatus;
  currentPeriodEnd: Date;
  dueDay: number | null;
};

export type DashboardTicket = {
  id: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  createdAt: Date;
  clientName: string;
  productName: string;
  category: TicketCategory;
  sourceSystem: string | null;
  reporterName: string | null;
  reporterContact: string | null;
  pageUrl: string | null;
  externalTicketId: string | null;
  promotedToRoadmap: boolean;
};

export type DashboardMetrics = {
  newLeads: number;
  totalLeads: number;
  activeClients: number;
  totalClients: number;
  mrrTotal: number;
  activeSubscriptions: number;
  openTickets: number;
  highPriorityTickets: number;
  overdueSubscriptions: number;
};

export type AdminDashboard = {
  metrics: DashboardMetrics;
  recentLeads: DashboardLead[];
  upcomingRenewals: DashboardRenewal[];
  openTicketsList: DashboardTicket[];
};

/**
 * Consulta exclusivamente dados reais do PostgreSQL. Erros de banco são
 * propagados para a página, que exibe um estado de falha explícito.
 */
export async function getAdminDashboard(): Promise<AdminDashboard> {
  const prisma = requirePrismaClient();
  const today = startOfTodayUtc();
  const horizon = addDays(today, 15);

  const [
    newLeads,
    totalLeads,
    activeClients,
    totalClients,
    mrrAggregate,
    activeSubscriptions,
    openTickets,
    highPriorityTickets,
    overdueSubscriptions,
    recentLeadRecords,
    renewalRecords,
    openTicketRecords,
  ] = await Promise.all([
    prisma.lead.count({ where: { status: "NEW" } }),
    prisma.lead.count(),
    prisma.client.count({
      where: {
        archived: false,
        subscriptions: { some: { status: "ACTIVE" } },
      },
    }),
    prisma.client.count({ where: { archived: false } }),
    prisma.subscription.aggregate({
      where: { status: "ACTIVE" },
      _sum: { amount: true },
    }),
    prisma.subscription.count({ where: { status: "ACTIVE" } }),
    prisma.ticket.count({
      where: { status: { in: ["OPEN", "IN_PROGRESS"] } },
    }),
    prisma.ticket.count({
      where: {
        status: { in: ["OPEN", "IN_PROGRESS"] },
        priority: "HIGH",
      },
    }),
    prisma.subscription.count({
      where: {
        AND: [
          { status: { in: ["ACTIVE", "PAST_DUE"] } },
          {
            OR: [
              { status: "PAST_DUE" },
              { currentPeriodEnd: { lt: today } },
            ],
          },
        ],
      },
    }),
    prisma.lead.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        company: true,
        status: true,
        createdAt: true,
        product: { select: { name: true } },
      },
    }),
    prisma.subscription.findMany({
      take: 6,
      where: {
        status: { in: ["ACTIVE", "PAST_DUE"] },
        currentPeriodEnd: { gte: today, lte: horizon },
      },
      orderBy: { currentPeriodEnd: "asc" },
      select: {
        id: true,
        planName: true,
        amount: true,
        status: true,
        currentPeriodEnd: true,
        dueDay: true,
        client: { select: { name: true } },
        product: { select: { name: true } },
      },
    }),
    prisma.ticket.findMany({
      take: 6,
      where: { status: { in: ["OPEN", "IN_PROGRESS"] } },
      orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        category: true,
        sourceSystem: true,
        reporterName: true,
        reporterContact: true,
        pageUrl: true,
        externalTicketId: true,
        createdAt: true,
        client: { select: { name: true } },
        product: { select: { name: true } },
      },
    }),
  ]);
  const roadmapRecords =
    openTicketRecords.length > 0
      ? await prisma.roadmapItem.findMany({
          where: {
            sourceTicketId: {
              in: openTicketRecords.map((ticket) => ticket.id),
            },
          },
          select: { sourceTicketId: true },
        })
      : [];
  const promotedTicketIds = new Set(
    roadmapRecords
      .map((item) => item.sourceTicketId)
      .filter((id): id is string => id !== null),
  );

  return {
    metrics: {
      newLeads,
      totalLeads,
      activeClients,
      totalClients,
      mrrTotal: Number(mrrAggregate._sum.amount ?? 0),
      activeSubscriptions,
      openTickets,
      highPriorityTickets,
      overdueSubscriptions,
    },
    recentLeads: recentLeadRecords.map((lead) => ({
      id: lead.id,
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      company: lead.company,
      status: lead.status,
      createdAt: lead.createdAt,
      productName: lead.product?.name ?? null,
    })),
    upcomingRenewals: renewalRecords.map((subscription) => ({
      id: subscription.id,
      clientName: subscription.client.name,
      productName: subscription.product.name,
      planName: subscription.planName,
      amount: Number(subscription.amount),
      status: subscription.status,
      currentPeriodEnd: subscription.currentPeriodEnd as Date,
      dueDay: subscription.dueDay,
    })),
    openTicketsList: openTicketRecords.map((ticket) => ({
      id: ticket.id,
      title: ticket.title,
      status: ticket.status,
      priority: ticket.priority,
      createdAt: ticket.createdAt,
      clientName: ticket.client?.name ?? ticket.reporterName ?? "Sem cliente",
      productName: ticket.product.name,
      category: ticket.category,
      sourceSystem: ticket.sourceSystem,
      reporterName: ticket.reporterName,
      reporterContact: ticket.reporterContact,
      pageUrl: ticket.pageUrl,
      externalTicketId: ticket.externalTicketId,
      promotedToRoadmap: promotedTicketIds.has(ticket.id),
    })),
  };
}

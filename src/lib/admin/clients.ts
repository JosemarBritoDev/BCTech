import type {
  ProductStatus,
  SubscriptionStatus,
  TicketPriority,
  TicketStatus,
} from "@/generated/prisma/enums";
import {
  ADMIN_PAGE_SIZE,
  totalPagesFor,
} from "@/lib/admin/helpers";
import { requirePrismaClient } from "@/lib/prisma";

export type ClientBillingStatus =
  | "TRIAL"
  | "ACTIVE"
  | "PAST_DUE"
  | "INACTIVE"
  | "CANCELED"
  | "NONE";

export type ClientFilter = "active" | "archived" | "all";

export type ClientListItem = {
  id: string;
  name: string;
  email: string | null;
  document: string | null;
  archived: boolean;
  createdAt: Date;
  products: string[];
  plan: string;
  mrr: number;
  billingStatus: ClientBillingStatus;
  openTickets: number;
};

export type ClientsPage = {
  items: ClientListItem[];
  total: number;
  page: number;
  totalPages: number;
  pageSize: number;
};

export type ClientSubscription = {
  id: string;
  planName: string;
  amount: number;
  status: SubscriptionStatus;
  currentPeriodEnd: Date | null;
  dueDay: number | null;
  productName: string;
  productStatus: ProductStatus;
};

export type ClientTicket = {
  id: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  createdAt: Date;
  productName: string;
};

export type ClientDetail = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  document: string | null;
  archived: boolean;
  createdAt: Date;
  updatedAt: Date;
  subscriptions: ClientSubscription[];
  tickets: ClientTicket[];
};

export type ClientOption = {
  id: string;
  name: string;
  email: string | null;
  document: string | null;
  archived: boolean;
};

function deriveBillingStatus(
  subscriptions: { status: SubscriptionStatus }[],
): ClientBillingStatus {
  if (
    subscriptions.some((subscription) => subscription.status === "PAST_DUE")
  ) {
    return "PAST_DUE";
  }

  if (subscriptions.some((subscription) => subscription.status === "ACTIVE")) {
    return "ACTIVE";
  }

  if (subscriptions.some((subscription) => subscription.status === "TRIAL")) {
    return "TRIAL";
  }

  if (subscriptions.some((subscription) => subscription.status === "CANCELED")) {
    return "CANCELED";
  }

  if (subscriptions.length > 0) {
    return "INACTIVE";
  }

  return "NONE";
}

export async function getClientsPage(
  filter: ClientFilter,
  page: number,
): Promise<ClientsPage> {
  const prisma = requirePrismaClient();
  const where =
    filter === "active"
      ? { archived: false }
      : filter === "archived"
        ? { archived: true }
        : {};

  const total = await prisma.client.count({ where });
  const totalPages = totalPagesFor(total);
  const safePage = Math.min(Math.max(1, page), totalPages);

  const records = await prisma.client.findMany({
    where,
    skip: (safePage - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
    orderBy: [{ archived: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      document: true,
      archived: true,
      createdAt: true,
      subscriptions: {
        select: {
          status: true,
          planName: true,
          amount: true,
          product: { select: { name: true } },
        },
      },
      _count: {
        select: {
          tickets: {
            where: { status: { in: ["OPEN", "IN_PROGRESS"] } },
          },
        },
      },
    },
  });

  const items = records.map((client) => {
    const activeSubscriptions = client.subscriptions.filter(
      (subscription) => subscription.status === "ACTIVE",
    );

    const primarySubscription =
      activeSubscriptions[0] ??
      client.subscriptions.find(
        (subscription) => subscription.status === "PAST_DUE",
      ) ??
      client.subscriptions[0];

    return {
      id: client.id,
      name: client.name,
      email: client.email,
      document: client.document,
      archived: client.archived,
      createdAt: client.createdAt,
      products: [
        ...new Set(
          client.subscriptions.map(
            (subscription) => subscription.product.name,
          ),
        ),
      ],
      plan: primarySubscription?.planName ?? "Sem plano",
      mrr: activeSubscriptions.reduce(
        (total, subscription) => total + Number(subscription.amount),
        0,
      ),
      billingStatus: deriveBillingStatus(client.subscriptions),
      openTickets: client._count.tickets,
    };
  });

  return {
    items,
    total,
    page: safePage,
    totalPages,
    pageSize: ADMIN_PAGE_SIZE,
  };
}

export async function getClientById(id: string): Promise<ClientDetail | null> {
  const prisma = requirePrismaClient();
  const client = await prisma.client.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      document: true,
      archived: true,
      createdAt: true,
      updatedAt: true,
      subscriptions: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          planName: true,
          amount: true,
          status: true,
          currentPeriodEnd: true,
          dueDay: true,
          product: { select: { name: true, status: true } },
        },
      },
      tickets: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          status: true,
          priority: true,
          createdAt: true,
          product: { select: { name: true } },
        },
      },
    },
  });

  if (!client) {
    return null;
  }

  return {
    id: client.id,
    name: client.name,
    email: client.email,
    phone: client.phone,
    document: client.document,
    archived: client.archived,
    createdAt: client.createdAt,
    updatedAt: client.updatedAt,
    subscriptions: client.subscriptions.map((subscription) => ({
      id: subscription.id,
      planName: subscription.planName,
      amount: Number(subscription.amount),
      status: subscription.status,
      currentPeriodEnd: subscription.currentPeriodEnd,
      dueDay: subscription.dueDay,
      productName: subscription.product.name,
      productStatus: subscription.product.status,
    })),
    tickets: client.tickets.map((ticket) => ({
      id: ticket.id,
      title: ticket.title,
      status: ticket.status,
      priority: ticket.priority,
      createdAt: ticket.createdAt,
      productName: ticket.product.name,
    })),
  };
}

export async function getClientOptions(): Promise<ClientOption[]> {
  const prisma = requirePrismaClient();

  return prisma.client.findMany({
    orderBy: [{ archived: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      document: true,
      archived: true,
    },
  });
}

export async function findClientByDocument(document: string) {
  const prisma = requirePrismaClient();

  return prisma.client.findUnique({
    where: { document },
    select: { id: true },
  });
}

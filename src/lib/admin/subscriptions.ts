import type { SubscriptionStatus } from "@/generated/prisma/enums";
import {
  ADMIN_PAGE_SIZE,
  addDays,
  startOfTodayUtc,
  totalPagesFor,
} from "@/lib/admin/helpers";
import { requirePrismaClient } from "@/lib/prisma";

export type SubscriptionFilter = "all" | "overdue" | "upcoming" | "active";

export type SubscriptionListItem = {
  id: string;
  clientId: string;
  clientName: string;
  productName: string;
  planName: string;
  amount: number;
  status: SubscriptionStatus;
  currentPeriodEnd: Date | null;
  dueDay: number | null;
};

export type SubscriptionDetail = SubscriptionListItem & {
  productId: string;
  asaasCustomerId: string | null;
  asaasSubscriptionId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type SubscriptionsPage = {
  items: SubscriptionListItem[];
  total: number;
  page: number;
  totalPages: number;
  pageSize: number;
};

export type SubscriptionCounts = {
  all: number;
  overdue: number;
  upcoming: number;
  active: number;
};

export const SUBSCRIPTION_FILTERS: readonly SubscriptionFilter[] = [
  "all",
  "overdue",
  "upcoming",
  "active",
];

export const UPCOMING_WINDOW_DAYS = 15;

function buildFilterWhere(filter: SubscriptionFilter) {
  const today = startOfTodayUtc();
  const horizon = addDays(today, UPCOMING_WINDOW_DAYS);

  switch (filter) {
    case "overdue":
      return {
        AND: [
          { status: { in: ["ACTIVE", "PAST_DUE"] as SubscriptionStatus[] } },
          {
            OR: [
              { status: "PAST_DUE" as const },
              { currentPeriodEnd: { lt: today } },
            ],
          },
        ],
      };
    case "upcoming":
      return {
        status: { in: ["ACTIVE", "PAST_DUE"] as SubscriptionStatus[] },
        currentPeriodEnd: { gte: today, lte: horizon },
      };
    case "active":
      return { status: "ACTIVE" as const };
    default:
      return {};
  }
}

export async function getSubscriptionsPage(
  filter: SubscriptionFilter,
  page: number,
): Promise<SubscriptionsPage> {
  const prisma = requirePrismaClient();
  const where = buildFilterWhere(filter);

  const total = await prisma.subscription.count({ where });
  const totalPages = totalPagesFor(total);
  const safePage = Math.min(Math.max(1, page), totalPages);

  const records = await prisma.subscription.findMany({
    where,
    skip: (safePage - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
    orderBy: { currentPeriodEnd: "asc" },
    select: {
      id: true,
      clientId: true,
      planName: true,
      amount: true,
      status: true,
      currentPeriodEnd: true,
      dueDay: true,
      client: { select: { name: true } },
      product: { select: { name: true } },
    },
  });

  return {
    items: records.map((subscription) => ({
      id: subscription.id,
      clientId: subscription.clientId,
      clientName: subscription.client.name,
      productName: subscription.product.name,
      planName: subscription.planName,
      amount: Number(subscription.amount),
      status: subscription.status,
      currentPeriodEnd: subscription.currentPeriodEnd,
      dueDay: subscription.dueDay,
    })),
    total,
    page: safePage,
    totalPages,
    pageSize: ADMIN_PAGE_SIZE,
  };
}

export async function getSubscriptionCounts(): Promise<SubscriptionCounts> {
  const prisma = requirePrismaClient();

  const [all, overdue, upcoming, active] = await Promise.all([
    prisma.subscription.count(),
    prisma.subscription.count({ where: buildFilterWhere("overdue") }),
    prisma.subscription.count({ where: buildFilterWhere("upcoming") }),
    prisma.subscription.count({ where: buildFilterWhere("active") }),
  ]);

  return { all, overdue, upcoming, active };
}

export async function getSubscriptionById(
  id: string,
): Promise<SubscriptionDetail | null> {
  const prisma = requirePrismaClient();
  const subscription = await prisma.subscription.findUnique({
    where: { id },
    select: {
      id: true,
      clientId: true,
      productId: true,
      planName: true,
      amount: true,
      status: true,
      currentPeriodEnd: true,
      dueDay: true,
      asaasCustomerId: true,
      asaasSubscriptionId: true,
      createdAt: true,
      updatedAt: true,
      client: { select: { name: true } },
      product: { select: { name: true } },
    },
  });

  if (!subscription) {
    return null;
  }

  return {
    id: subscription.id,
    clientId: subscription.clientId,
    clientName: subscription.client.name,
    productId: subscription.productId,
    productName: subscription.product.name,
    planName: subscription.planName,
    amount: Number(subscription.amount),
    status: subscription.status,
    currentPeriodEnd: subscription.currentPeriodEnd,
    dueDay: subscription.dueDay,
    asaasCustomerId: subscription.asaasCustomerId,
    asaasSubscriptionId: subscription.asaasSubscriptionId,
    createdAt: subscription.createdAt,
    updatedAt: subscription.updatedAt,
  };
}

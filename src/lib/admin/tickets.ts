import type {
  TicketPriority,
  TicketStatus,
} from "@/generated/prisma/enums";
import {
  ADMIN_PAGE_SIZE,
  totalPagesFor,
} from "@/lib/admin/helpers";
import { requirePrismaClient } from "@/lib/prisma";

export type TicketListItem = {
  id: string;
  clientId: string;
  clientName: string;
  productName: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  createdAt: Date;
};

export type TicketDetail = TicketListItem & {
  description: string;
  productId: string;
  updatedAt: Date;
};

export type TicketsPage = {
  items: TicketListItem[];
  total: number;
  page: number;
  totalPages: number;
  pageSize: number;
};

export async function getTicketsPage(
  status: TicketStatus | null,
  priority: TicketPriority | null,
  page: number,
): Promise<TicketsPage> {
  const prisma = requirePrismaClient();
  const where = {
    ...(status ? { status } : {}),
    ...(priority ? { priority } : {}),
  };

  const total = await prisma.ticket.count({ where });
  const totalPages = totalPagesFor(total);
  const safePage = Math.min(Math.max(1, page), totalPages);

  const records = await prisma.ticket.findMany({
    where,
    skip: (safePage - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      clientId: true,
      title: true,
      status: true,
      priority: true,
      createdAt: true,
      client: { select: { name: true } },
      product: { select: { name: true } },
    },
  });

  return {
    items: records.map((ticket) => ({
      id: ticket.id,
      clientId: ticket.clientId,
      clientName: ticket.client.name,
      productName: ticket.product.name,
      title: ticket.title,
      status: ticket.status,
      priority: ticket.priority,
      createdAt: ticket.createdAt,
    })),
    total,
    page: safePage,
    totalPages,
    pageSize: ADMIN_PAGE_SIZE,
  };
}

export async function getTicketById(id: string): Promise<TicketDetail | null> {
  const prisma = requirePrismaClient();
  const ticket = await prisma.ticket.findUnique({
    where: { id },
    select: {
      id: true,
      clientId: true,
      productId: true,
      title: true,
      description: true,
      status: true,
      priority: true,
      createdAt: true,
      updatedAt: true,
      client: { select: { name: true } },
      product: { select: { name: true } },
    },
  });

  if (!ticket) {
    return null;
  }

  return {
    id: ticket.id,
    clientId: ticket.clientId,
    clientName: ticket.client.name,
    productId: ticket.productId,
    productName: ticket.product.name,
    title: ticket.title,
    description: ticket.description,
    status: ticket.status,
    priority: ticket.priority,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
  };
}

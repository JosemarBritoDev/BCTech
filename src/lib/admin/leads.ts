import type { LeadStatus } from "@/generated/prisma/enums";
import {
  ADMIN_PAGE_SIZE,
  totalPagesFor,
} from "@/lib/admin/helpers";
import { requirePrismaClient } from "@/lib/prisma";

export type LeadListItem = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  status: LeadStatus;
  createdAt: Date;
  productName: string | null;
};

export type LeadDetail = LeadListItem & {
  message: string | null;
  internalNotes: string | null;
  updatedAt: Date;
  productSlug: string | null;
};

export type LeadsPage = {
  items: LeadListItem[];
  total: number;
  page: number;
  totalPages: number;
  pageSize: number;
};

export async function getLeadsPage(
  status: LeadStatus | null,
  page: number,
): Promise<LeadsPage> {
  const prisma = requirePrismaClient();
  const where = status ? { status } : {};
  const total = await prisma.lead.count({ where });
  const totalPages = totalPagesFor(total);
  const safePage = Math.min(Math.max(1, page), totalPages);

  const records = await prisma.lead.findMany({
    where,
    skip: (safePage - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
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
  });

  return {
    items: records.map((lead) => ({
      id: lead.id,
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      company: lead.company,
      status: lead.status,
      createdAt: lead.createdAt,
      productName: lead.product?.name ?? null,
    })),
    total,
    page: safePage,
    totalPages,
    pageSize: ADMIN_PAGE_SIZE,
  };
}

export async function getLeadById(id: string): Promise<LeadDetail | null> {
  const prisma = requirePrismaClient();
  const lead = await prisma.lead.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      company: true,
      message: true,
      internalNotes: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      product: { select: { name: true, slug: true } },
    },
  });

  if (!lead) {
    return null;
  }

  return {
    id: lead.id,
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    company: lead.company,
    message: lead.message,
    internalNotes: lead.internalNotes,
    status: lead.status,
    createdAt: lead.createdAt,
    updatedAt: lead.updatedAt,
    productName: lead.product?.name ?? null,
    productSlug: lead.product?.slug ?? null,
  };
}

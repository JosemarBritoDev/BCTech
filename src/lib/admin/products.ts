import type { ProductStatus } from "@/generated/prisma/enums";
import {
  ADMIN_PAGE_SIZE,
  totalPagesFor,
} from "@/lib/admin/helpers";
import { requirePrismaClient } from "@/lib/prisma";

export type ProductListItem = {
  id: string;
  name: string;
  slug: string;
  description: string;
  status: ProductStatus;
  published: boolean;
  demoUrl: string | null;
  repositoryUrl: string | null;
  updatedAt: Date;
};

export type ProductDetail = ProductListItem & {
  createdAt: Date;
};

export type ProductsPage = {
  items: ProductListItem[];
  total: number;
  page: number;
  totalPages: number;
  pageSize: number;
};

export type ProductOption = {
  id: string;
  name: string;
  slug: string;
  published: boolean;
};

export async function getProductsPage(page: number): Promise<ProductsPage> {
  const prisma = requirePrismaClient();
  const total = await prisma.product.count();
  const totalPages = totalPagesFor(total);
  const safePage = Math.min(Math.max(1, page), totalPages);

  const records = await prisma.product.findMany({
    skip: (safePage - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      status: true,
      published: true,
      demoUrl: true,
      repositoryUrl: true,
      updatedAt: true,
    },
  });

  return {
    items: records,
    total,
    page: safePage,
    totalPages,
    pageSize: ADMIN_PAGE_SIZE,
  };
}

export async function getProductById(
  id: string,
): Promise<ProductDetail | null> {
  const prisma = requirePrismaClient();

  return prisma.product.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      status: true,
      published: true,
      demoUrl: true,
      repositoryUrl: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function getProductBySlug(slug: string) {
  const prisma = requirePrismaClient();

  return prisma.product.findUnique({
    where: { slug },
    select: { id: true, slug: true },
  });
}

export async function getProductOptions(): Promise<ProductOption[]> {
  const prisma = requirePrismaClient();

  return prisma.product.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true, published: true },
  });
}

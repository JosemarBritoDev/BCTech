import { cache } from "react";

import type { ProductStatus } from "@/generated/prisma/enums";
import {
  getProductBySlug as getStaticProductBySlug,
  type ProductBenefit,
} from "@/lib/products";
import { requirePrismaClient } from "@/lib/prisma";

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  status: ProductStatus;
  demoUrl: string | null;
  repositoryUrl: string | null;
  tagline: string;
  category: string;
  audience: string;
  features: readonly string[];
  benefits: readonly ProductBenefit[];
  hasEditorialContent: boolean;
};

export type CatalogProductOption = {
  slug: string;
  name: string;
  tagline: string;
};

const productSelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
  status: true,
  demoUrl: true,
  repositoryUrl: true,
} as const;

type ProductRecord = {
  id: string;
  slug: string;
  name: string;
  description: string;
  status: ProductStatus;
  demoUrl: string | null;
  repositoryUrl: string | null;
};

function toCatalogProduct(record: ProductRecord): CatalogProduct {
  const editorial = getStaticProductBySlug(record.slug);

  return {
    id: record.id,
    slug: record.slug,
    name: record.name,
    description: record.description,
    status: record.status,
    demoUrl: record.demoUrl,
    repositoryUrl: record.repositoryUrl,
    tagline: editorial?.tagline ?? "Sistema de gestão BCTech",
    category: editorial?.category ?? "Sistema BCTech",
    audience:
      editorial?.audience ??
      "Empresas que precisam organizar a gestão em um só lugar",
    features: editorial?.features ?? [],
    benefits: editorial?.benefits ?? [],
    hasEditorialContent: Boolean(editorial),
  };
}

/**
 * Catálogo público. Somente sistemas publicados aparecem na vitrine.
 * A consulta é memoizada por requisição para evitar duplicidade entre
 * `generateMetadata`, a página e componentes compartilhados.
 */
export const getPublishedProducts = cache(
  async (): Promise<CatalogProduct[]> => {
    const prisma = requirePrismaClient();
    const records = await prisma.product.findMany({
      where: { published: true },
      orderBy: { createdAt: "asc" },
      select: productSelect,
    });

    return records.map(toCatalogProduct);
  },
);

export const getPublishedProductBySlug = cache(
  async (slug: string): Promise<CatalogProduct | null> => {
    const prisma = requirePrismaClient();
    const record = await prisma.product.findFirst({
      where: { slug, published: true },
      select: productSelect,
    });

    return record ? toCatalogProduct(record) : null;
  },
);

export function toCatalogProductOptions(
  products: CatalogProduct[],
): CatalogProductOption[] {
  return products.map((product) => ({
    slug: product.slug,
    name: product.name,
    tagline: product.tagline,
  }));
}

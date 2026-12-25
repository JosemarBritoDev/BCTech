import { cache } from "react";

import type { ProductStatus } from "@/generated/prisma/enums";
import {
  PRODUCTS,
  getProductBySlug as getStaticProductBySlug,
  type ProductBenefit,
  type ProductCommercial,
  type ProductDefinition,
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
  commercial: ProductCommercial | null;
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
  published: true,
  demoUrl: true,
  repositoryUrl: true,
} as const;

type ProductRecord = {
  id: string;
  slug: string;
  name: string;
  description: string;
  status: ProductStatus;
  published: boolean;
  demoUrl: string | null;
  repositoryUrl: string | null;
};

function toCatalogProduct(record: ProductRecord): CatalogProduct {
  const editorial = getStaticProductBySlug(record.slug);

  return {
    id: record.id,
    slug: record.slug,
    name: record.name,
    description: editorial?.description ?? record.description,
    status: record.status,
    demoUrl: record.demoUrl ?? editorial?.demoUrl ?? null,
    repositoryUrl: record.repositoryUrl ?? editorial?.repositoryUrl ?? null,
    tagline: editorial?.tagline ?? "Sistema de gestão BCTech",
    category: editorial?.category ?? "Sistema BCTech",
    audience:
      editorial?.audience ??
      "Empresas que precisam organizar a gestão em um só lugar",
    features: editorial?.features ?? [],
    benefits: editorial?.benefits ?? [],
    commercial: editorial?.commercial ?? null,
    hasEditorialContent: Boolean(editorial),
  };
}

function toStaticCatalogProduct(
  definition: ProductDefinition,
): CatalogProduct {
  return {
    id: `static:${definition.slug}`,
    slug: definition.slug,
    name: definition.name,
    description: definition.description,
    status: definition.status,
    demoUrl: definition.demoUrl,
    repositoryUrl: definition.repositoryUrl,
    tagline: definition.tagline,
    category: definition.category,
    audience: definition.audience,
    features: definition.features,
    benefits: definition.benefits,
    commercial: definition.commercial ?? null,
    hasEditorialContent: true,
  };
}

/**
 * Catálogo público. Somente sistemas publicados aparecem na vitrine.
 * A consulta é memoizada por requisição para evitar duplicidade entre
 * `generateMetadata`, a página e componentes compartilhados.
 *
 * Sistemas oficiais ausentes no banco (por exemplo, antes de rodar o seed)
 * entram a partir do catálogo estático. Se houver registro no banco, ele
 * prevalece — inclusive quando estiver despublicado.
 */
export const getPublishedProducts = cache(
  async (): Promise<CatalogProduct[]> => {
    const prisma = requirePrismaClient();
    const records = await prisma.product.findMany({
      orderBy: { createdAt: "asc" },
      select: productSelect,
    });

    const seenSlugs = new Set<string>();
    const products: CatalogProduct[] = [];

    for (const record of records) {
      seenSlugs.add(record.slug);

      if (record.published) {
        products.push(toCatalogProduct(record));
      }
    }

    for (const definition of PRODUCTS) {
      if (!seenSlugs.has(definition.slug)) {
        products.push(toStaticCatalogProduct(definition));
      }
    }

    return products;
  },
);

export const getPublishedProductBySlug = cache(
  async (slug: string): Promise<CatalogProduct | null> => {
    const prisma = requirePrismaClient();
    const record = await prisma.product.findUnique({
      where: { slug },
      select: productSelect,
    });

    if (record) {
      return record.published ? toCatalogProduct(record) : null;
    }

    const editorial = getStaticProductBySlug(slug);

    return editorial ? toStaticCatalogProduct(editorial) : null;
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

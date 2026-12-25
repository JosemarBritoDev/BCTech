import type { MetadataRoute } from "next";

import { getPublishedProducts } from "@/lib/catalog";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();
  // Os documentos legais têm data de atualização própria (Dezembro de 2026).
  const legalLastModified = new Date("2026-12-11T00:00:00.000Z");
  const products = await getPublishedProducts();

  return [
    {
      url: SITE.url,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE.url}/acesso`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE.url}/parceiros`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE.url}/parceiros/contrato`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${SITE.url}/termos-de-uso`,
      lastModified: legalLastModified,
      changeFrequency: "yearly",
      priority: 0.5,
    },
    {
      url: `${SITE.url}/politica-de-privacidade`,
      lastModified: legalLastModified,
      changeFrequency: "yearly",
      priority: 0.5,
    },
    {
      url: `${SITE.url}/lgpd`,
      lastModified: legalLastModified,
      changeFrequency: "yearly",
      priority: 0.5,
    },
    ...products.map((product) => ({
      url: `${SITE.url}/sistemas/${product.slug}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
  ];
}

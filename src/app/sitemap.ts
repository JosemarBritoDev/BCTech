import type { MetadataRoute } from "next";

import { PRODUCTS } from "@/lib/products";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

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
    ...PRODUCTS.map((product) => ({
      url: `${SITE.url}/sistemas/${product.slug}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
  ];
}

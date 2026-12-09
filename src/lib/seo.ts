import type { Metadata } from "next";

import { SITE } from "@/lib/site";

const ogImage = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: "BCTech — sistemas de gestão para igrejas, lojas, clínicas e moda.",
};

type BuildMetadataOptions = {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
};

/**
 * Centraliza canonical, Open Graph e Twitter para as páginas públicas.
 */
export function buildMetadata({
  title,
  description,
  path,
  keywords,
}: BuildMetadataOptions): Metadata {
  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: path,
    },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      url: path,
      siteName: SITE.name,
      title,
      description,
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage.url],
    },
  };
}

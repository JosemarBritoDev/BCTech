import type { ComponentType } from "react";
import { Church, Hammer, HeartPulse, Shirt } from "lucide-react";

import type { ProductSlug } from "@/lib/products";

type Icon = ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

const icons: Record<ProductSlug, Icon> = {
  "atos-office": Church,
  matcom: Hammer,
  "britoscode-health": HeartPulse,
  bcmodas: Shirt,
};

type ProductIconProps = {
  slug: ProductSlug;
  className?: string;
};

export function ProductIcon({ slug, className }: ProductIconProps) {
  const Icon = icons[slug];

  return <Icon className={className} aria-hidden="true" />;
}

import type { ComponentType } from "react";
import {
  Boxes,
  Building2,
  Church,
  Hammer,
  HeartPulse,
  Shirt,
} from "lucide-react";

type Icon = ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

const icons: Record<string, Icon> = {
  "atos-office": Church,
  matcom: Hammer,
  "britoscode-health": HeartPulse,
  bcmodas: Shirt,
  mycondo: Building2,
};

type ProductIconProps = {
  slug: string;
  className?: string;
};

export function ProductIcon({ slug, className }: ProductIconProps) {
  const Icon = icons[slug] ?? Boxes;

  return <Icon className={className} aria-hidden="true" />;
}

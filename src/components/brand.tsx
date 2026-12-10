import Image from "next/image";
import Link from "next/link";

import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

type BrandProps = {
  className?: string;
};

export function Brand({ className }: BrandProps) {
  return (
    <Link
      href="/"
      aria-label={`${SITE.name} — página inicial da ${SITE.company}`}
      className={cn("group inline-flex items-center gap-2.5", className)}
    >
      <span className="relative shrink-0 rounded-[14px] bg-[#0b0713] p-[3px] shadow-[0_4px_18px_-6px_rgba(9,9,11,0.65)] ring-1 ring-black/10 transition-shadow group-hover:shadow-[0_4px_22px_-4px_rgba(168,85,247,0.55)] dark:ring-white/10">
        <Image
          src="/logo-bc.jpeg"
          alt=""
          width={40}
          height={40}
          priority
          className="size-9 rounded-[11px] object-cover"
        />
      </span>
      <span className="text-base font-semibold tracking-tight text-foreground">
        {SITE.name}
      </span>
    </Link>
  );
}

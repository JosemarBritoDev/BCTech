"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import {
  ChevronDown,
  ExternalLink,
  LogOut,
  Moon,
  Sun,
} from "lucide-react";

import { useTheme, type Theme } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const DEFAULT_ROLE_LABEL = "Administrador BCTech";
const DEFAULT_ORGANIZATION_NAME = "BritosCode";
const DEFAULT_PANEL_LABEL = "Painel Master BCTech";

const MENU_ITEM =
  "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800/70 hover:text-zinc-50";
const THEME_TAB =
  "inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors";

type AdminUserMenuProps = {
  user: {
    name: string;
    email: string;
    initials: string;
  };
  roleLabel?: string;
  organizationName?: string;
  panelLabel?: string;
};

function UserAvatar({
  initials,
  size = "sm",
}: {
  initials: string;
  size?: "sm" | "md";
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-fuchsia-500 font-semibold tracking-wide text-white ring-1 ring-white/15",
        size === "md" ? "size-10 text-xs" : "size-9 text-[11px]",
      )}
    >
      {initials}
    </span>
  );
}

/** Bloco único do usuário logado no topo do painel administrativo. */
export function AdminUserMenu({
  user,
  roleLabel = DEFAULT_ROLE_LABEL,
  organizationName = DEFAULT_ORGANIZATION_NAME,
  panelLabel = DEFAULT_PANEL_LABEL,
}: AdminUserMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const { theme, mounted, setThemeMode } = useTheme();
  const isLight = mounted ? theme === "light" : true;

  function closeMenu() {
    setOpen(false);
  }

  useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function selectTheme(nextTheme: Theme) {
    setThemeMode(nextTheme);
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Abrir menu de ${user.name}`}
        className="flex min-w-0 items-center gap-2 rounded-2xl border border-zinc-800 bg-surface/70 p-1.5 text-left transition-colors hover:border-brand/40 hover:bg-surface sm:pr-2.5"
      >
        <UserAvatar initials={user.initials} />
        <span className="min-w-0 max-w-[76px] sm:max-w-[150px]">
          <span className="block truncate text-xs font-semibold text-zinc-100">
            {user.name}
          </span>
          <span className="block truncate text-[10px] text-zinc-500">
            {panelLabel}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 text-zinc-500 transition-transform duration-200",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label="Menu do usuário"
          className="absolute top-full right-0 z-50 mt-2 max-h-[calc(100dvh-5rem)] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-zinc-800 bg-surface shadow-2xl"
        >
          <div className="border-b border-zinc-800 bg-surface-elevated/60 p-4">
            <div className="flex items-start gap-3">
              <UserAvatar initials={user.initials} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-zinc-50" title={user.name}>
                  {user.name}
                </p>
                <p className="truncate text-[11px] text-zinc-400" title={user.email}>
                  {user.email}
                </p>
                <p
                  className="mt-1 truncate text-[10px] text-zinc-500"
                  title={`${roleLabel} · ${organizationName}`}
                >
                  {roleLabel} · {organizationName}
                </p>
              </div>
            </div>
          </div>

          <div className="p-1.5">
            <div className="px-3 py-2">
              <p className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
                Modo de cor da tela
              </p>
              <div
                role="group"
                aria-label="Modo de cor da tela"
                className="mt-2 grid grid-cols-2 gap-1 rounded-lg border border-zinc-800 bg-surface-elevated/60 p-1"
              >
                <button
                  type="button"
                  onClick={() => selectTheme("light")}
                  aria-pressed={isLight}
                  className={cn(
                    THEME_TAB,
                    isLight
                      ? "bg-zinc-800 text-zinc-50 shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200",
                  )}
                >
                  <Sun className="size-3.5" aria-hidden="true" />
                  Claro
                </button>
                <button
                  type="button"
                  onClick={() => selectTheme("dark")}
                  aria-pressed={!isLight}
                  className={cn(
                    THEME_TAB,
                    !isLight
                      ? "bg-zinc-800 text-zinc-50 shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200",
                  )}
                >
                  <Moon className="size-3.5" aria-hidden="true" />
                  Escuro
                </button>
              </div>
            </div>

            <div className="my-1 h-px bg-zinc-800" />

            <Link
              href="/"
              target="_blank"
              rel="noreferrer"
              role="menuitem"
              onClick={closeMenu}
              aria-label="Ver site em nova aba"
              className={MENU_ITEM}
            >
              <ExternalLink className="size-4" aria-hidden="true" />
              Ver site
            </Link>

            <form action="/bc-core/logout" method="post" role="none">
              <button
                type="submit"
                role="menuitem"
                aria-label="Encerrar sessão"
                className={cn(
                  MENU_ITEM,
                  "text-red-600 hover:bg-red-500/10 hover:text-red-700 dark:text-red-300 dark:hover:text-red-200",
                )}
              >
                <LogOut className="size-4" aria-hidden="true" />
                Sair da plataforma
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

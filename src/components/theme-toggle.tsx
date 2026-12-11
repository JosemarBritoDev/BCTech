"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

import { cn } from "@/lib/utils";

export const THEME_STORAGE_KEY = "bctech-theme";
const TOGGLE_LABEL = "Alternar entre tema claro e escuro";

export type Theme = "light" | "dark";

function readTheme(): Theme {
  if (typeof window === "undefined") {
    return "light";
  }

  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === "dark"
      ? "dark"
      : "light";
  } catch {
    return document.documentElement.classList.contains("dark")
      ? "dark"
      : "light";
  }
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Navegação privada pode bloquear o localStorage; o tema ainda alterna.
  }
}

/**
 * Estado de tema compartilhado entre o botão compacto e o menu do usuário.
 * Usa a mesma chave e a mesma classe `.dark` do script de inicialização.
 */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const initial = readTheme();

    document.documentElement.classList.toggle("dark", initial === "dark");
    setThemeState(initial);
    setMounted(true);
  }, []);

  function setThemeMode(next: Theme) {
    setThemeState(next);
    applyTheme(next);
  }

  function toggle() {
    const next = document.documentElement.classList.contains("dark")
      ? "light"
      : "dark";

    setThemeMode(next);
  }

  return { theme, mounted, setThemeMode, toggle };
}

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, mounted, toggle } = useTheme();
  const isDark = mounted && theme === "dark";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
      aria-pressed={isDark}
      title={TOGGLE_LABEL}
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full border border-zinc-800 bg-surface/70 text-zinc-500 transition-colors hover:border-brand/40 hover:text-brand",
        className,
      )}
    >
      <Sun className="hidden size-4 dark:block" aria-hidden="true" />
      <Moon className="size-4 dark:hidden" aria-hidden="true" />
    </button>
  );
}

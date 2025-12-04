"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function AppearanceToggle() {
  const { theme, setTheme, systemTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div className="w-16 h-8 surface-overlay animate-pulse" />
    );
  }

  const currentTheme = theme === "system" ? (systemTheme ?? "light") : theme;
  const isDark = currentTheme === "dark";

  return (
    <button
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="relative group"
      aria-label={`Cambiar a modo ${isDark ? "claro" : "oscuro"}`}
      title={`Modo ${isDark ? "claro" : "oscuro"}`}
    >
      <div className="flex items-center gap-0 border-2 border-[rgb(var(--divider))] overflow-hidden">
        {/* Modo Claro */}
        <div
          className={`
            flex items-center justify-center w-10 h-8
            transition-all duration-200
            ${!isDark 
              ? 'bg-[rgb(var(--accent))] text-[rgb(var(--surface-base))]' 
              : 'bg-transparent text-[rgb(var(--content-tertiary))]'
            }
          `}
        >
          <Sun className="w-4 h-4" strokeWidth={2.5} />
        </div>

        {/* Modo Oscuro */}
        <div
          className={`
            flex items-center justify-center w-10 h-8
            transition-all duration-200
            ${isDark 
              ? 'bg-[rgb(var(--accent))] text-[rgb(var(--surface-base))]' 
              : 'bg-transparent text-[rgb(var(--content-tertiary))]'
            }
          `}
        >
          <Moon className="w-4 h-4" strokeWidth={2.5} />
        </div>
      </div>

      {/* Indicador de estado actual (línea debajo) */}
      <div className="absolute -bottom-0.5 left-0 right-0 h-0.5 bg-[rgb(var(--accent))]" />
    </button>
  );
}
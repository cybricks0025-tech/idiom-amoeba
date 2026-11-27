"use client";

import React, { useSyncExternalStore } from "react";
import { IconMoon, IconSun } from "@/components/Icons";

type ResolvedScheme = "light" | "dark";

function getSystemIsDark(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function getRenderedScheme(): ResolvedScheme {
  if (typeof document === "undefined") return "light";
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  const content = meta?.getAttribute("content");
  if (content === "dark") return "dark";
  if (content === "light") return "light";
  return getSystemIsDark() ? "dark" : "light";
}

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(prefers-color-scheme: dark)");

  const handleStorage = (e: StorageEvent) => {
    if (e.key === "color-scheme" || e.key === null) {
      const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
      if (meta) {
        const next =
          e.newValue === "light" || e.newValue === "dark" ? e.newValue : "light dark";
        meta.setAttribute("content", next);
      }
      callback();
    }
  };

  mq.addEventListener("change", callback);
  window.addEventListener("storage", handleStorage);
  window.addEventListener("color-scheme-change", callback);

  return () => {
    mq.removeEventListener("change", callback);
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener("color-scheme-change", callback);
  };
}

interface ThemeToggleProps {
  compact?: boolean;
}

export function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const scheme = useSyncExternalStore<ResolvedScheme>(
    subscribeTheme,
    getRenderedScheme,
    () => "light"
  );

  const handleToggle = () => {
    const systemDark = getSystemIsDark();
    const target: ResolvedScheme = scheme === "dark" ? "light" : "dark";
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');

    try {
      if ((target === "dark") === systemDark) {
        localStorage.removeItem("color-scheme");
        meta?.setAttribute("content", "light dark");
      } else {
        localStorage.setItem("color-scheme", target);
        meta?.setAttribute("content", target);
      }
    } catch {
      meta?.setAttribute("content", target);
    }

    window.dispatchEvent(new Event("color-scheme-change"));
  };

  const isDark = scheme === "dark";

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? "切換至淺色模式" : "切換至深色模式"}
      title={isDark ? "切換至淺色模式" : "切換至深色模式"}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-input-bg border border-panel-border text-text-primary hover:border-accent-primary/60 active:scale-95 transition-all text-xs font-semibold cursor-pointer ${
        compact ? "w-10 h-10 p-0" : "px-3 py-2 min-h-[40px]"
      }`}
    >
      {isDark ? <IconSun className="w-4 h-4 text-amber-400" /> : <IconMoon className="w-4 h-4 text-indigo-500" />}
      {!compact && <span>{isDark ? "淺色" : "深色"}</span>}
    </button>
  );
}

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
  const attr = document.documentElement.dataset.colorScheme;
  if (attr === "dark" || attr === "light") return attr;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  const content = meta?.getAttribute("content");
  if (content === "dark" || content === "light") return content;
  return getSystemIsDark() ? "dark" : "light";
}

function applyColorScheme(value: ResolvedScheme | "light dark"): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (value === "light" || value === "dark") {
    root.dataset.colorScheme = value;
    root.style.colorScheme = value;
  } else {
    delete root.dataset.colorScheme;
    root.style.colorScheme = "light dark";
  }
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="color-scheme"]');
  metas.forEach((meta) => meta.setAttribute("content", value));
}

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(prefers-color-scheme: dark)");

  const handleStorage = (e: StorageEvent) => {
    if (e.key === "color-scheme" || e.key === null) {
      const next =
        e.newValue === "light" || e.newValue === "dark" ? e.newValue : "light dark";
      applyColorScheme(next);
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

    try {
      if ((target === "dark") === systemDark) {
        localStorage.removeItem("color-scheme");
        applyColorScheme("light dark");
      } else {
        localStorage.setItem("color-scheme", target);
        applyColorScheme(target);
      }
    } catch {
      applyColorScheme(target);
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
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-input-bg border border-panel-border text-text-primary hover:border-accent-primary/60 active:scale-95 transition-all text-xs font-semibold cursor-pointer touch-manipulation ${
        compact ? "w-11 h-11 p-0" : "px-3 py-2 min-h-[44px]"
      }`}
    >
      {isDark ? <IconSun className="w-4 h-4 text-amber-400" /> : <IconMoon className="w-4 h-4 text-indigo-500" />}
      {!compact && <span>{isDark ? "淺色" : "深色"}</span>}
    </button>
  );
}

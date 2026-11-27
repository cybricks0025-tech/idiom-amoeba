"use client";

import React from "react";
import { IconChevronRight } from "@/components/Icons";
import { ThemeToggle } from "@/components/ThemeToggle";
import { MODE_METADATA } from "@/lib/gameConfig";
import type { GameMode, HighScores } from "@/types/game";

interface ModeSelectScreenProps {
  highScores: HighScores;
  onStartMode: (mode: GameMode) => void;
}

const ACCENT_ICON_BG: Record<string, string> = {
  purple: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-300",
  amber: "bg-amber-500/14 text-amber-700 dark:text-amber-300",
  pink: "bg-rose-500/12 text-rose-600 dark:text-rose-300",
  emerald: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
};

export function ModeSelectScreen({ highScores, onStartMode }: ModeSelectScreenProps) {
  const getHighScoreText = (mode: GameMode): string | null => {
    if (mode === "dungeon" && highScores.dungeon.score > 0) {
      return `最佳 第${highScores.dungeon.chapter}章 · ${highScores.dungeon.score}分`;
    }
    if (mode === "challenge" && highScores.challenge > 0) {
      return `最高 ${highScores.challenge}分`;
    }
    if (mode === "battle" && highScores.battle > 0) {
      return `單場最高 ${highScores.battle}分`;
    }
    if (mode === "free" && highScores.free > 0) {
      return `最高 ${highScores.free}分`;
    }
    return null;
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-12 flex flex-col gap-6 sm:gap-8">
      {/* Minimal Header */}
      <header className="flex items-center justify-between gap-4 border-b border-panel-border pb-4 sm:pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text-primary">
            成語阿米巴
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
            跨字智慧對齊 × Roguelike 策略接龍
          </p>
        </div>

        <ThemeToggle />
      </header>

      {/* 4 Mode Cards (Compact horizontal on mobile, editorial 2x2 on desktop) */}
      <main className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        {MODE_METADATA.map((mode) => {
          const iconBg = ACCENT_ICON_BG[mode.accentClass] || ACCENT_ICON_BG.purple;
          const bestText = getHighScoreText(mode.id);

          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => onStartMode(mode.id)}
              className="group text-left bg-panel-bg border border-panel-border hover:border-accent-primary/60 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 transition-all duration-150 hover:-translate-y-0.5 active:scale-99 cursor-pointer shadow-2xs hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-3 w-full">
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className={`w-11 h-11 rounded-xl flex items-center justify-center text-2xl shrink-0 ${iconBg}`}
                    aria-hidden="true"
                  >
                    {mode.icon}
                  </span>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base sm:text-lg font-bold text-text-primary">
                        {mode.title}
                      </h2>
                      {bestText && (
                        <span className="text-[11px] font-mono tabular-nums font-semibold px-2 py-0.5 rounded-full bg-surface-subtle text-text-secondary border border-panel-border">
                          {bestText}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-text-secondary mt-0.5">
                      {mode.subtitle}
                    </p>
                  </div>
                </div>

                <IconChevronRight className="w-4 h-4 text-text-muted group-hover:text-accent-primary group-hover:translate-x-0.5 transition-all shrink-0" />
              </div>

              <ul className="hidden md:flex flex-col gap-1.5 pt-3 border-t border-panel-border text-xs text-text-secondary leading-relaxed">
                {mode.bullets.slice(0, 2).map((b, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-accent-primary font-bold">·</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </button>
          );
        })}
      </main>

      {/* Secondary Collapsible Rules */}
      <details className="bg-panel-bg border border-panel-border rounded-2xl px-4 sm:px-5 py-3.5">
        <summary className="cursor-pointer select-none font-semibold text-xs sm:text-sm text-text-primary flex items-center justify-between outline-none min-h-[28px]">
          <span>核心玩法與計分說明</span>
          <span className="text-xs text-text-muted font-normal">展開查看</span>
        </summary>

        <div className="mt-3.5 pt-3.5 border-t border-panel-border grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-text-secondary leading-relaxed">
          <div className="space-y-1.5">
            <h3 className="font-bold text-text-primary">智慧對齊與四方向接龍</h3>
            <p>
              支援 <strong>→ 向右、↓ 向下、← 向左、↑ 向上</strong> 四個方向自由書寫！點擊盤面既有漢字（如「天」）並輸入「海闊天空」，系統自動將「天」字精準對齊該格；採台灣常用成語題庫且支援簡繁與常見異體寬容。同一局（地牢為同一章）每個成語限用 1 次。
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-bold text-text-primary">計分與首領戰</h3>
            <p>
              4 字基礎 <strong>60 分</strong>、5 字基礎 <strong>90 分</strong>，同時重疊 <code className="font-mono">k</code> 字觸發 <code className="font-mono">×k</code> 倍 Combo（上限 ×4），<code className="font-mono">♦</code> 養分 +100 分。地牢達目標分後相鄰首領或拆彈／攔截即可攻擊。
            </p>
          </div>
        </div>
      </details>
    </div>
  );
}

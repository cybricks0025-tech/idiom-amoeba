"use client";

import React from "react";
import {
  IconArrowLeft,
  IconBook,
  IconHelp,
  IconMore,
  IconRefresh,
  IconVolumeOff,
  IconVolumeOn,
} from "@/components/Icons";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { ChapterConfig, GameMode } from "@/types/game";

interface GameHeaderProps {
  gameMode: GameMode;
  chapterConfig: ChapterConfig;
  chapterScore: number;
  bossActive: boolean;
  bossHp: number;
  bossMaxHp: number;
  hp: number;
  maxHp: number;
  hintsCount: number;
  scores: { p1: number; p2: number };
  lives: { p1: number; p2: number };
  currentPlayer: 1 | 2;
  timeLeft: number;
  lastTimeBonus: number;
  timerBonusTrigger: number;
  historyCount: number;
  hasSelectedIdiomDetails: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onReturnMenu: () => void;
  onOpenRules: () => void;
  onRestart: () => void;
  onOpenMobileInspector: () => void;
  onOpenMobileMenu: () => void;
}

const MODE_LABELS: Record<GameMode, string> = {
  dungeon: "地牢冒險",
  challenge: "積分挑戰",
  battle: "雙人對決",
  free: "自由練習",
};

const MODE_SHORT: Record<GameMode, string> = {
  dungeon: "地牢",
  challenge: "挑戰",
  battle: "對決",
  free: "練習",
};

export function GameHeader({
  gameMode,
  chapterConfig,
  chapterScore,
  bossActive,
  bossHp,
  bossMaxHp,
  hp,
  maxHp,
  hintsCount,
  scores,
  lives,
  currentPlayer,
  timeLeft,
  lastTimeBonus,
  timerBonusTrigger,
  historyCount,
  hasSelectedIdiomDetails,
  muted,
  onToggleMute,
  onReturnMenu,
  onOpenRules,
  onRestart,
  onOpenMobileInspector,
  onOpenMobileMenu,
}: GameHeaderProps) {
  const progressPct =
    gameMode === "dungeon"
      ? bossActive
        ? Math.max(0, Math.min(100, (bossHp / Math.max(1, bossMaxHp)) * 100))
        : Math.max(
            0,
            Math.min(100, (chapterScore / Math.max(1, chapterConfig.targetScore)) * 100)
          )
      : 0;

  return (
    <header className="sticky top-0 z-20 w-full bg-panel-bg/92 backdrop-blur-md border-b border-panel-border safe-top">
      <div className="max-w-6xl mx-auto h-12 flex items-center justify-between gap-2 pb-1">
        {/* Left: Back + Mode Label */}
        <div className="flex items-center gap-1 min-w-0 shrink-0">
          <button
            type="button"
            onClick={onReturnMenu}
            aria-label="返回模式選單"
            title="返回模式選單"
            className="w-10 h-10 -ml-1.5 rounded-xl flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-surface-subtle active:scale-95 transition-all cursor-pointer"
          >
            <IconArrowLeft className="w-5 h-5" />
          </button>

          <span className="sm:hidden text-xs font-bold text-text-primary truncate">
            {gameMode === "dungeon"
              ? `第${chapterConfig.chapter}章`
              : MODE_SHORT[gameMode]}
          </span>
          <div className="hidden sm:flex items-center gap-2">
            <span className="font-black text-base tracking-tight text-text-primary">
              成語阿米巴
            </span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-surface-subtle text-text-secondary border border-panel-border">
              {gameMode === "dungeon" ? chapterConfig.title : MODE_LABELS[gameMode]}
            </span>
          </div>
        </div>

        {/* Center: Clean Tabular HUD (Single row, never wraps) */}
        <div className="flex items-center gap-2 sm:gap-3.5 text-xs sm:text-sm font-mono tabular-nums font-bold text-text-primary min-w-0">
          {gameMode === "dungeon" && (
            <>
              <span
                className={
                  bossActive
                    ? "text-red-600 dark:text-red-400"
                    : "text-text-secondary"
                }
              >
                {bossActive ? "BOSS" : `${chapterScore}/${chapterConfig.targetScore}`}
              </span>
              <span className="text-panel-border">·</span>
              <span
                className="inline-flex items-center gap-0.5 text-rose-600 dark:text-rose-400"
                title={`生命 ${hp}/${maxHp}`}
              >
                <span>♥</span>
                <span>{hp}</span>
              </span>
              <span
                className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400"
                title={`提示 ${hintsCount}`}
              >
                <span aria-hidden="true">💡</span>
                <span>{hintsCount}</span>
              </span>
              <span className="text-text-primary">{scores.p1}分</span>
            </>
          )}

          {gameMode === "challenge" && (
            <>
              <span
                className={`relative ${
                  timeLeft <= 15
                    ? "text-red-600 dark:text-red-400"
                    : "text-amber-600 dark:text-amber-400"
                }`}
              >
                {timeLeft}s
                {timerBonusTrigger > 0 && lastTimeBonus > 0 && (
                  <span
                    key={timerBonusTrigger}
                    className="absolute -top-3 -right-5 text-[10px] font-bold text-emerald-500 animate-float-up pointer-events-none"
                  >
                    +{lastTimeBonus}s
                  </span>
                )}
              </span>
              <span className="text-panel-border">·</span>
              <span>{scores.p1}分</span>
            </>
          )}

          {gameMode === "battle" && (
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] sm:text-xs ${
                  currentPlayer === 1
                    ? "bg-cell-bg-p1 border-cell-border-p1 text-cell-text-p1"
                    : "border-transparent text-text-secondary opacity-70"
                }`}
              >
                <span>P1</span>
                <span>♥{lives.p1}</span>
                <span>{scores.p1}</span>
              </span>
              <span
                className={`text-[11px] sm:text-xs ${
                  timeLeft <= 10 ? "text-red-600 dark:text-red-400" : "text-text-secondary"
                }`}
              >
                {timeLeft}s
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] sm:text-xs ${
                  currentPlayer === 2
                    ? "bg-cell-bg-p2 border-cell-border-p2 text-cell-text-p2"
                    : "border-transparent text-text-secondary opacity-70"
                }`}
              >
                <span>P2</span>
                <span>♥{lives.p2}</span>
                <span>{scores.p2}</span>
              </span>
            </div>
          )}

          {gameMode === "free" && (
            <>
              <span className="text-text-secondary">{historyCount}詞</span>
              <span className="text-panel-border">·</span>
              <span>{scores.p1}分</span>
            </>
          )}
        </div>

        {/* Right: Mobile Compact Icons / Desktop Utility Bar */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Mobile-only triggers */}
          <div className="flex lg:hidden items-center gap-0.5">
            <button
              type="button"
              onClick={onOpenMobileInspector}
              aria-label="成語釋義與戰況"
              title="成語釋義與戰況"
              className="relative w-10 h-10 rounded-xl flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-surface-subtle active:scale-95 transition-all cursor-pointer"
            >
              <IconBook className="w-4.5 h-4.5" />
              {hasSelectedIdiomDetails && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-accent-primary" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="開啟更多選單"
              title="更多選項"
              className="w-10 h-10 -mr-1 rounded-xl flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-surface-subtle active:scale-95 transition-all cursor-pointer"
            >
              <IconMore className="w-5 h-5" />
            </button>
          </div>

          {/* Desktop-only utility buttons */}
          <div className="hidden lg:flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenRules}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-input-bg border border-panel-border text-xs font-semibold text-text-primary hover:border-accent-primary/60 active:scale-95 transition-all cursor-pointer min-h-[40px]"
            >
              <IconHelp className="w-3.5 h-3.5 text-text-secondary" />
              <span>規則</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? "開啟音效" : "靜音"}
              title={muted ? "開啟音效" : "靜音"}
              className="w-10 h-10 rounded-xl bg-input-bg border border-panel-border text-text-primary hover:border-accent-primary/60 active:scale-95 transition-all flex items-center justify-center cursor-pointer"
            >
              {muted ? (
                <IconVolumeOff className="w-4 h-4 text-text-muted" />
              ) : (
                <IconVolumeOn className="w-4 h-4 text-text-secondary" />
              )}
            </button>

            <ThemeToggle compact />

            <button
              type="button"
              onClick={onRestart}
              aria-label="重新開始"
              title="重新開始"
              className="w-10 h-10 rounded-xl bg-input-bg border border-panel-border text-text-secondary hover:text-red-600 dark:hover:text-red-400 hover:border-red-500/40 active:scale-95 transition-all flex items-center justify-center cursor-pointer"
            >
              <IconRefresh className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Slim 2px Chapter / Boss Progress Line */}
      {gameMode === "dungeon" && (
        <div className="w-full h-[2px] bg-surface-subtle overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              bossActive ? "bg-red-500" : "bg-accent-primary"
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}
    </header>
  );
}

"use client";

import React from "react";
import {
  IconArrowDown,
  IconArrowLeftDir,
  IconArrowRight,
  IconArrowUp,
  IconBook,
  IconClose,
  IconLightbulb,
} from "@/components/Icons";
import { DIRECTION_META, DIRECTION_ORDER } from "@/lib/gameConfig";
import { formatCoordLabel } from "@/lib/gameEngine";
import type {
  Direction,
  GameMode,
  GameState,
  PlacedIdiom,
  PreviewResult,
  SelectedCell,
} from "@/types/game";

interface MobileBottomBarProps {
  gameMode: GameMode;
  gameState: GameState;
  selectedCell: SelectedCell | null;
  direction: Direction;
  selectedCellChar: string;
  charIdiomCount: number;
  selectedCellIdioms: PlacedIdiom[];
  inputWord: string;
  preview: PreviewResult | null;
  loadingDict: boolean;
  hintsCount: number;
  scores: { p1: number; p2: number };
  lives: { p1: number; p2: number };
  currentPlayer: 1 | 2;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onInputChange: (val: string) => void;
  onDirectionChange: (dir: Direction) => void;
  onPlaceIdiom: () => void;
  onGetHint: () => void;
  onOpenMobileInspector: () => void;
}

export function MobileBottomBar({
  gameMode,
  gameState,
  selectedCell,
  direction,
  selectedCellChar,
  charIdiomCount,
  selectedCellIdioms,
  inputWord,
  preview,
  loadingDict,
  hintsCount,
  scores,
  lives,
  currentPlayer,
  inputRef,
  onInputChange,
  onDirectionChange,
  onPlaceIdiom,
  onGetHint,
  onOpenMobileInspector,
}: MobileBottomBarProps) {
  const hintDisabled =
    gameState !== "playing" ||
    loadingDict ||
    (gameMode === "dungeon" && hintsCount <= 0) ||
    (gameMode === "challenge" && scores.p1 < 50) ||
    (gameMode === "battle" && (currentPlayer === 1 ? lives.p1 <= 0 : lives.p2 <= 0));

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const nativeEvt = e.nativeEvent as KeyboardEvent;
    if (nativeEvt.isComposing || nativeEvt.keyCode === 229) return;
    if (e.key === "Enter") {
      e.preventDefault();
      if (preview?.isValid) {
        onPlaceIdiom();
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (preview?.isValid) {
      onPlaceIdiom();
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 lg:hidden bg-panel-bg/95 backdrop-blur-lg border-t border-panel-border safe-bottom shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
      <div className="max-w-xl mx-auto pt-1.5 flex flex-col gap-1.5">
        {/* Compact Status & Direction Strip */}
        <div className="flex items-center justify-between gap-2 min-h-[28px]">
          <div className="min-w-0 flex-1 text-xs truncate">
            {preview ? (
              preview.isValid ? (
                <span className="font-semibold text-emerald-700 dark:text-emerald-300 font-mono tabular-nums">
                  ✓ +{preview.estimatedScore}分
                  {preview.comboMultiplier > 1 ? ` · ×${preview.comboMultiplier}` : ""}
                  {preview.estimatedBossDamage > 0
                    ? ` · BOSS -${preview.estimatedBossDamage}`
                    : ""}
                  {preview.willDefuseBomb ? " · 拆彈!" : ""}
                  {preview.willInterceptPython ? " · 暈眩!" : ""}
                </span>
              ) : preview.suggestedDirection ? (
                <button
                  type="button"
                  onClick={() => onDirectionChange(preview.suggestedDirection!)}
                  className="compact-chip inline-flex items-center gap-1 text-xs font-semibold text-accent-primary cursor-pointer"
                >
                  <span className="text-red-600 dark:text-red-400 truncate">
                    {preview.errorReason}
                  </span>
                  <span className="shrink-0 px-1.5 py-0.5 rounded bg-indigo-500/12 text-accent-primary font-bold">
                    改用 {DIRECTION_META[preview.suggestedDirection].arrow}
                  </span>
                </button>
              ) : (
                <span className="font-medium text-red-600 dark:text-red-400">
                  {preview.errorReason}
                </span>
              )
            ) : selectedCell ? (
              selectedCellIdioms.length > 0 ? (
                <button
                  type="button"
                  onClick={onOpenMobileInspector}
                  className="compact-chip inline-flex items-center gap-1 text-xs font-semibold text-accent-primary cursor-pointer"
                >
                  <IconBook className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    「{selectedCellIdioms[0].word}」釋義
                    {selectedCellChar ? ` · ${charIdiomCount}詞可接` : ""}
                  </span>
                </button>
              ) : (
                <span className="text-text-secondary">
                  起點{" "}
                  <strong className="font-mono text-text-primary">
                    {formatCoordLabel(selectedCell.row, selectedCell.col)}
                  </strong>
                  {selectedCellChar ? `「${selectedCellChar}」` : ""}
                </span>
              )
            ) : (
              <span className="text-text-muted">點選棋盤任一格位開始</span>
            )}
          </div>

          <div
            role="group"
            aria-label="選擇輸入方向"
            className="shrink-0 inline-flex items-center rounded-full bg-surface-subtle p-0.5 border border-panel-border"
          >
            {DIRECTION_ORDER.map((dir) => {
              const meta = DIRECTION_META[dir];
              const active = direction === dir;
              const Icon =
                dir === "H"
                  ? IconArrowRight
                  : dir === "V"
                  ? IconArrowDown
                  : dir === "HR"
                  ? IconArrowLeftDir
                  : IconArrowUp;
              return (
                <button
                  key={dir}
                  type="button"
                  disabled={!selectedCell || gameState !== "playing"}
                  onClick={() => onDirectionChange(dir)}
                  aria-label={`${meta.label}（${meta.desc}）`}
                  aria-pressed={active}
                  title={`${meta.label}（${meta.desc}）`}
                  className={`compact-chip w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer disabled:opacity-45 ${
                    active
                      ? "bg-accent-primary text-white shadow-2xs"
                      : "text-text-secondary hover:text-text-primary"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>
        </div>

        {/* IME-Safe Form Row (44px controls, 16px input font to avoid iOS zoom) */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <button
            type="button"
            disabled={hintDisabled}
            onClick={onGetHint}
            aria-label="獲取智慧提示"
            title={
              gameMode === "dungeon"
                ? `提示（剩 ${hintsCount}）`
                : gameMode === "challenge"
                ? "提示（-50 分）"
                : gameMode === "battle"
                ? "提示（-1 命）"
                : "免費提示"
            }
            className="w-11 h-11 shrink-0 rounded-xl bg-surface-subtle border border-panel-border flex items-center justify-center text-amber-600 dark:text-amber-400 active:scale-95 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <IconLightbulb className="w-5 h-5" />
          </button>

          <div className="relative flex-1 min-w-0">
            <label htmlFor="mobile-idiom-input" className="sr-only">
              輸入 4 至 5 字成語
            </label>
            <input
              id="mobile-idiom-input"
              ref={inputRef}
              type="text"
              maxLength={5}
              value={inputWord}
              disabled={!selectedCell || gameState !== "playing"}
              onChange={(e) => onInputChange(e.target.value.trim())}
              onKeyDown={handleKeyDown}
              enterKeyHint="send"
              placeholder={
                selectedCell
                  ? selectedCellChar
                    ? `含「${selectedCellChar}」4-5字成語`
                    : "輸入 4-5 字成語"
                  : "請先點選棋盤"
              }
              className="w-full h-11 bg-input-bg border border-input-border focus:border-accent-primary focus:outline-none rounded-xl pl-3.5 pr-8 text-base font-medium text-text-primary placeholder:text-text-muted placeholder:text-sm disabled:opacity-50"
            />
            {inputWord && (
              <button
                type="button"
                onClick={() => onInputChange("")}
                aria-label="清除輸入"
                className="compact-chip absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary cursor-pointer"
              >
                <IconClose className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={!preview?.isValid || gameState !== "playing"}
            className={`h-11 px-4 shrink-0 rounded-xl font-bold text-sm transition-all cursor-pointer active:scale-97 disabled:opacity-40 disabled:cursor-not-allowed ${
              gameMode === "battle" && currentPlayer === 2
                ? "bg-rose-600 text-white"
                : "bg-accent-primary hover:bg-accent-primary-hover text-white"
            }`}
          >
            放置
          </button>
        </form>
      </div>
    </div>
  );
}

"use client";

import React from "react";
import {
  IconArrowDown,
  IconArrowLeftDir,
  IconArrowRight,
  IconArrowUp,
  IconClose,
  IconLightbulb,
} from "@/components/Icons";
import { InspectorContent } from "@/components/InspectorContent";
import { DIRECTION_META, DIRECTION_ORDER, RELIC_CATALOG } from "@/lib/gameConfig";
import { cycleDirection, formatCoordLabel } from "@/lib/gameEngine";
import type {
  Direction,
  GameMode,
  GameState,
  IdiomDetail,
  LogEntry,
  PlacedIdiom,
  PreviewResult,
  RelicDef,
  RelicId,
  SelectedCell,
} from "@/types/game";

interface ControlDockProps {
  gameMode: GameMode;
  gameState: GameState;
  selectedCell: SelectedCell | null;
  direction: Direction;
  selectedCellChar: string;
  charIdiomCount: number;
  inputWord: string;
  preview: PreviewResult | null;
  loadingDict: boolean;
  hintsCount: number;
  scores: { p1: number; p2: number };
  lives: { p1: number; p2: number };
  currentPlayer: 1 | 2;
  relics: RelicId[];
  selectedCellIdioms: PlacedIdiom[];
  history: PlacedIdiom[];
  logs: LogEntry[];
  idiomsDetails: Record<string, IdiomDetail>;
  activeInspectorTab: "details" | "history" | "logs";
  inputRef: React.RefObject<HTMLInputElement | null>;
  onInputChange: (val: string) => void;
  onDirectionChange: (dir: Direction) => void;
  onPlaceIdiom: () => void;
  onGetHint: () => void;
  onPassTurn: () => void;
  onGiveUp: () => void;
  onSelectRelic: (def: RelicDef) => void;
  onSelectHistoryIdiom: (item: PlacedIdiom) => void;
  onTabChange: (tab: "details" | "history" | "logs") => void;
}

export function ControlDock({
  gameMode,
  gameState,
  selectedCell,
  direction,
  selectedCellChar,
  charIdiomCount,
  inputWord,
  preview,
  loadingDict,
  hintsCount,
  scores,
  lives,
  currentPlayer,
  relics,
  selectedCellIdioms,
  history,
  logs,
  idiomsDetails,
  activeInspectorTab,
  inputRef,
  onInputChange,
  onDirectionChange,
  onPlaceIdiom,
  onGetHint,
  onPassTurn,
  onGiveUp,
  onSelectRelic,
  onSelectHistoryIdiom,
  onTabChange,
}: ControlDockProps) {
  const hintDisabled =
    gameState !== "playing" ||
    loadingDict ||
    (gameMode === "dungeon" && hintsCount <= 0) ||
    (gameMode === "challenge" && scores.p1 < 50) ||
    (gameMode === "battle" && (currentPlayer === 1 ? lives.p1 <= 0 : lives.p2 <= 0));

  const hintCostLabel =
    gameMode === "dungeon"
      ? `剩 ${hintsCount}`
      : gameMode === "challenge"
      ? "-50分"
      : gameMode === "battle"
      ? "-1命"
      : "免費";

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const nativeEvt = e.nativeEvent as KeyboardEvent;
    if (nativeEvt.isComposing || nativeEvt.keyCode === 229) return;
    if (e.key === "Enter") {
      e.preventDefault();
      if (preview?.isValid) {
        onPlaceIdiom();
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      onDirectionChange(cycleDirection(direction));
    } else if ((e.key === " " || e.key === "Spacebar") && inputWord.length === 0) {
      e.preventDefault();
      onDirectionChange(cycleDirection(direction));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (preview?.isValid) {
      onPlaceIdiom();
    }
  };

  const relicCounts = new Map<RelicId, number>();
  for (const rId of relics) {
    relicCounts.set(rId, (relicCounts.get(rId) ?? 0) + 1);
  }

  return (
    <aside className="hidden lg:flex flex-col gap-4">
      {/* 1. Minimal Input & Placement Card */}
      <section className="bg-panel-bg border border-panel-border rounded-2xl p-4 shadow-2xs flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-semibold text-text-secondary">起點</span>
            {selectedCell ? (
              <span className="font-mono font-bold px-2 py-0.5 rounded-md bg-surface-subtle border border-panel-border text-text-primary">
                {formatCoordLabel(selectedCell.row, selectedCell.col)}
                {selectedCellChar ? `「${selectedCellChar}」` : ""}
              </span>
            ) : (
              <span className="text-text-muted">未選取</span>
            )}
          </div>

          <div
            role="group"
            aria-label="選擇成語輸入方向"
            className="inline-flex items-center rounded-xl bg-surface-subtle p-0.5 border border-panel-border"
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
                  className={`compact-chip inline-flex items-center justify-center w-8 h-7 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                    active
                      ? "bg-accent-primary text-white shadow-2xs"
                      : "text-text-secondary hover:text-text-primary"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
            <span className="text-[11px] font-medium text-text-secondary px-2 select-none">
              {DIRECTION_META[direction].label}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
          <div className="relative">
            <label htmlFor="desktop-idiom-input" className="sr-only">
              輸入 4 至 5 字成語
            </label>
            <input
              id="desktop-idiom-input"
              ref={inputRef}
              type="text"
              maxLength={5}
              value={inputWord}
              disabled={!selectedCell || gameState !== "playing"}
              onChange={(e) => onInputChange(e.target.value.trim())}
              onKeyDown={handleKeyDown}
              placeholder={
                selectedCell
                  ? selectedCellChar
                    ? `輸入含「${selectedCellChar}」的 4–5 字成語`
                    : "輸入 4–5 字中文成語"
                  : "請先點擊左側棋盤格位"
              }
              className="w-full h-11 bg-input-bg border border-input-border focus:border-accent-primary focus:outline-none rounded-xl pl-3.5 pr-9 text-sm font-medium text-text-primary placeholder:text-text-muted disabled:opacity-50"
            />
            {inputWord && (
              <button
                type="button"
                onClick={() => onInputChange("")}
                aria-label="清除輸入"
                className="compact-chip absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary cursor-pointer p-1"
              >
                <IconClose className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Single-line Feedback */}
          {preview ? (
            <div
              className={`rounded-xl px-3 py-2 border text-xs leading-snug ${
                preview.isValid
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                  : "bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300"
              }`}
            >
              {preview.isValid ? (
                <div className="flex flex-wrap items-center gap-1.5 font-semibold font-mono tabular-nums">
                  <span>✓ 預估 +{preview.estimatedScore} 分</span>
                  {preview.comboMultiplier > 1 && (
                    <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-accent-primary text-[10px]">
                      Combo ×{preview.comboMultiplier}
                    </span>
                  )}
                  {preview.willDefuseBomb && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px]">
                      拆彈 2×
                    </span>
                  )}
                  {preview.willInterceptPython && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px]">
                      攔截暈眩
                    </span>
                  )}
                  {preview.estimatedBossDamage > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-red-500/15 text-red-600 dark:text-red-300 text-[10px]">
                      BOSS -{preview.estimatedBossDamage}
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{preview.errorReason}</span>
                  {preview.suggestedDirection && (
                    <button
                      type="button"
                      onClick={() => onDirectionChange(preview.suggestedDirection!)}
                      className="compact-chip shrink-0 px-2 py-0.5 rounded-md bg-panel-bg border border-panel-border text-[11px] font-bold text-accent-primary hover:border-accent-primary cursor-pointer"
                    >
                      改用 {DIRECTION_META[preview.suggestedDirection].arrow}{" "}
                      {DIRECTION_META[preview.suggestedDirection].label}
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl px-3 py-2 bg-surface-subtle border border-panel-border text-xs text-text-secondary">
              {selectedCell ? (
                selectedCellChar ? (
                  <span>
                    已選「<strong>{selectedCellChar}</strong>」
                    {!loadingDict && (
                      <span className="text-text-muted">
                        · 詞庫 {charIdiomCount} 組可用（自動對齊）
                      </span>
                    )}
                  </span>
                ) : (
                  <span>
                    在 {formatCoordLabel(selectedCell.row, selectedCell.col)} 輸入 4–5 字成語
                  </span>
                )
              ) : (
                <span>點擊左側棋盤任一格位設定起點</span>
              )}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={!preview?.isValid || gameState !== "playing"}
              className={`flex-1 h-10 px-4 rounded-xl font-bold text-sm transition-all cursor-pointer active:scale-98 disabled:opacity-40 disabled:cursor-not-allowed ${
                gameMode === "battle" && currentPlayer === 2
                  ? "bg-rose-600 hover:bg-rose-500 text-white"
                  : "bg-accent-primary hover:bg-accent-primary-hover text-white"
              }`}
            >
              {gameMode === "battle"
                ? currentPlayer === 1
                  ? "P1 放置成語"
                  : "P2 放置成語"
                : "放置成語"}
            </button>

            <button
              type="button"
              disabled={hintDisabled}
              onClick={onGetHint}
              className="px-3.5 h-10 rounded-xl bg-surface-subtle border border-panel-border hover:border-accent-primary/60 text-text-primary text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <IconLightbulb className="w-4 h-4 text-amber-500" />
              <span>提示</span>
              <span className="font-mono tabular-nums text-[10px] text-text-muted">
                {hintCostLabel}
              </span>
            </button>
          </div>
        </form>

        <div className="flex items-center justify-between pt-2 border-t border-panel-border text-[11px] text-text-muted">
          <span>
            <kbd className="px-1 py-0.5 rounded bg-surface-subtle border border-panel-border text-[10px]">
              Space
            </kbd>{" "}
            換向 ·{" "}
            <kbd className="px-1 py-0.5 rounded bg-surface-subtle border border-panel-border text-[10px]">
              Enter
            </kbd>{" "}
            放置
          </span>

          <div className="flex items-center gap-3">
            {gameMode === "battle" && gameState === "playing" && (
              <button
                type="button"
                onClick={onPassTurn}
                className="compact-chip font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
              >
                棄權(-1命)
              </button>
            )}
            <button
              type="button"
              onClick={onGiveUp}
              className="compact-chip font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
            >
              {gameMode === "battle" ? "認輸" : "結束結算"}
            </button>
          </div>
        </div>
      </section>

      {/* 2. Compact Relics Strip (Dungeon only) */}
      {gameMode === "dungeon" && (
        <section className="bg-panel-bg border border-panel-border rounded-2xl px-4 py-3 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xs font-bold text-text-primary">
              突變遺物 ({relics.length})
            </h2>
            <span className="text-[11px] text-text-muted">點擊查看詳情</span>
          </div>

          {relics.length === 0 ? (
            <p className="text-xs text-text-muted">
              達章節 50% 分數或擊敗首領即可取得遺物
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {Array.from(relicCounts.entries()).map(([rId, count]) => {
                const def = RELIC_CATALOG[rId];
                return (
                  <button
                    key={rId}
                    type="button"
                    onClick={() => onSelectRelic(def)}
                    className="compact-chip inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-subtle border border-panel-border hover:border-accent-primary/60 text-xs font-semibold text-text-primary transition-colors cursor-pointer"
                  >
                    <span aria-hidden="true">{def.icon}</span>
                    <span>{def.title}</span>
                    {count > 1 && (
                      <span className="font-mono text-[10px] text-accent-primary">
                        ×{count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 3. Shared Tabbed Inspector */}
      <section className="bg-panel-bg border border-panel-border rounded-2xl p-4 shadow-2xs">
        <InspectorContent
          activeTab={activeInspectorTab}
          onTabChange={onTabChange}
          selectedCellIdioms={selectedCellIdioms}
          history={history}
          logs={logs}
          idiomsDetails={idiomsDetails}
          onSelectHistoryIdiom={onSelectHistoryIdiom}
        />
      </section>
    </aside>
  );
}

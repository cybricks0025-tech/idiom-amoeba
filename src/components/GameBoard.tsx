"use client";

import React, { useState } from "react";
import { IconZoomIn, IconZoomOut } from "@/components/Icons";
import { COL_LABELS, DIRECTION_META, RELIC_CATALOG } from "@/lib/gameConfig";
import { coordKey } from "@/lib/gameEngine";
import type {
  ActiveBomb,
  ChapterConfig,
  Direction,
  GameMode,
  GameState,
  GridCoord,
  Nutrient,
  PreviewResult,
  RelicDef,
  RelicId,
  SelectedCell,
  ToastMessage,
} from "@/types/game";

interface GameBoardProps {
  grid: string[][];
  gameMode: GameMode;
  gameState: GameState;
  selectedCell: SelectedCell | null;
  direction: Direction;
  preview: PreviewResult | null;
  cellOwners: Record<string, 1 | 2>;
  lastPlacedCells: Set<string>;
  nutrients: Nutrient[];
  rockCells: Set<string>;
  inkCells: Record<string, number>;
  bossActive: boolean;
  chapterConfig: ChapterConfig;
  bossHp: number;
  bossMaxHp: number;
  bossCells: GridCoord[];
  bossAttackZone: Set<string>;
  activeBomb: ActiveBomb | null;
  pythonNextMove: GridCoord | null;
  pythonStunned: boolean;
  relics: RelicId[];
  toast: ToastMessage | null;
  boardShake: boolean;
  onCellClick: (row: number, col: number) => void;
  onOpenBossGuide: () => void;
  onSelectRelic: (def: RelicDef) => void;
}

const TOAST_TONES: Record<ToastMessage["tone"], string> = {
  success: "bg-emerald-600 text-white border-emerald-400/50",
  warning: "bg-amber-500 text-slate-950 border-amber-300/60",
  error: "bg-red-600 text-white border-red-400/50",
  info: "bg-zinc-900 text-zinc-100 border-zinc-700",
};

export function GameBoard({
  grid,
  gameMode,
  gameState,
  selectedCell,
  direction,
  preview,
  cellOwners,
  lastPlacedCells,
  nutrients,
  rockCells,
  inkCells,
  bossActive,
  chapterConfig,
  bossHp,
  bossMaxHp,
  bossCells,
  bossAttackZone,
  activeBomb,
  pythonNextMove,
  pythonStunned,
  relics,
  toast,
  boardShake,
  onCellClick,
  onOpenBossGuide,
  onSelectRelic,
}: GameBoardProps) {
  const [mobileZoomed, setMobileZoomed] = useState(false);

  const gridSize = grid.length || 15;
  const isZoomed = mobileZoomed && gridSize >= 13;

  const bossCellKeys = new Set(
    bossActive ? bossCells.map((b) => coordKey(b.r, b.c)) : []
  );

  const nutrientMap = new Map<string, Nutrient>();
  for (const n of nutrients) {
    nutrientMap.set(coordKey(n.r, n.c), n);
  }

  const previewMap = new Map<string, NonNullable<PreviewResult>["cells"][number]>();
  if (preview) {
    for (const pc of preview.cells) {
      if (pc.inBounds) {
        previewMap.set(coordKey(pc.r, pc.c), pc);
      }
    }
  }

  const cellTextClass = isZoomed
    ? "text-sm"
    : gridSize <= 11
    ? "text-[15px] sm:text-lg"
    : gridSize <= 13
    ? "text-[13px] sm:text-base"
    : "text-[11px] sm:text-sm";

  const bossHintText =
    chapterConfig.bossType === "slime"
      ? "在紅紫虛線相鄰格落詞攻擊 BOSS（多格接觸傷害更高）"
      : chapterConfig.bossType === "hourglass"
      ? activeBomb
        ? `限時 ${activeBomb.timeLeft}s！用成語交叉穿過 ⏳ 炸彈格可拆彈並造成 2× 傷害`
        : "相鄰核心放詞可造成傷害，每 2 回合投擲時空炸彈"
      : pythonStunned
      ? "巨蟒暈眩停頓中！本回合不會移動，可安心相鄰輸出"
      : "搶先落字在紅框 🎯 攔截可使巨蟒暈眩＋2×傷害；相鄰身體亦可穩定輸出";

  // Group stacked relics for compact mobile strip
  const relicCounts = new Map<RelicId, number>();
  for (const rId of relics) {
    relicCounts.set(rId, (relicCounts.get(rId) ?? 0) + 1);
  }

  return (
    <section
      className={`sm:bg-panel-bg sm:border sm:border-panel-border sm:rounded-2xl px-2 py-2 sm:p-5 sm:shadow-2xs flex flex-col items-center relative ${
        boardShake ? "shake-board" : ""
      }`}
    >
      {/* Non-blocking Toast Pill */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={`fixed sm:absolute top-14 sm:top-3 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-full border text-xs font-semibold shadow-lg pointer-events-none max-w-[90vw] truncate ${TOAST_TONES[toast.tone]}`}
        >
          {toast.text}
        </div>
      )}

      {/* Compact Boss Bar */}
      {gameMode === "dungeon" && bossActive && (
        <div className="w-full max-w-[580px] mb-2.5 bg-panel-bg sm:bg-surface-subtle border border-red-500/30 rounded-xl px-3 py-2">
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-base" aria-hidden="true">
                {chapterConfig.bossIcon}
              </span>
              <span className="text-xs sm:text-sm font-bold text-red-600 dark:text-red-400 truncate">
                {chapterConfig.bossName}
              </span>
              {pythonStunned && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 shrink-0">
                  暈眩中
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-mono tabular-nums font-bold text-red-600 dark:text-red-300">
                {bossHp}/{bossMaxHp}
              </span>
              <button
                type="button"
                onClick={onOpenBossGuide}
                className="compact-chip text-[11px] font-semibold px-2 py-0.5 rounded-md bg-surface-subtle sm:bg-input-bg border border-panel-border text-text-secondary hover:text-text-primary cursor-pointer"
              >
                戰術
              </button>
            </div>
          </div>

          <div className="w-full h-1.5 rounded-full bg-panel-border overflow-hidden">
            <div
              className="h-full bg-red-500 transition-all duration-300"
              style={{
                width: `${Math.max(
                  0,
                  Math.min(100, (bossHp / Math.max(1, bossMaxHp)) * 100)
                )}%`,
              }}
            />
          </div>

          <p className="text-[11px] text-text-secondary mt-1 leading-snug">
            {bossHintText}
          </p>
        </div>
      )}

      {/* Mobile Zoom Toggle for >= 13x13 grids */}
      {gridSize >= 13 && (
        <div className="sm:hidden w-full max-w-[580px] flex items-center justify-between mb-1.5 px-0.5">
          <span className="text-[11px] text-text-muted">
            {gridSize}×{gridSize} 棋盤
          </span>
          <button
            type="button"
            onClick={() => setMobileZoomed((z) => !z)}
            className="compact-chip inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-panel-bg border border-panel-border text-[11px] font-semibold text-text-secondary active:scale-95 cursor-pointer"
          >
            {isZoomed ? (
              <>
                <IconZoomOut className="w-3.5 h-3.5" />
                <span>恢復全覽</span>
              </>
            ) : (
              <>
                <IconZoomIn className="w-3.5 h-3.5" />
                <span>放大盤面</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Responsive Square Grid */}
      <div
        role={isZoomed ? "region" : undefined}
        tabIndex={isZoomed ? 0 : undefined}
        aria-label={isZoomed ? "可捲動成語棋盤" : undefined}
        className={`w-full flex ${
          isZoomed ? "overflow-x-auto custom-scrollbar justify-start" : "justify-center"
        }`}
      >
        <div
          className={`w-full select-none ${
            isZoomed ? "min-w-[480px]" : "max-w-[580px]"
          }`}
        >
          <div
            className="amoeba-grid gap-[2px] sm:gap-1 bg-surface-subtle p-1.5 sm:p-2.5 rounded-xl border border-panel-border"
            style={{ "--grid-size": gridSize } as React.CSSProperties}
          >
            {/* Desktop-only top-left corner */}
            <div className="hidden sm:flex items-center justify-center" />

            {/* Desktop-only Column Headers A..O */}
            {COL_LABELS.slice(0, gridSize).map((colLabel) => (
              <div
                key={colLabel}
                className="hidden sm:flex items-center justify-center text-[10px] font-mono font-semibold text-text-muted pb-0.5"
              >
                {colLabel}
              </div>
            ))}

            {/* Grid Rows */}
            {grid.map((rowArr, rIdx) => (
              <React.Fragment key={rIdx}>
                {/* Desktop-only Row Header 1..15 */}
                <div className="hidden sm:flex items-center justify-center text-[10px] font-mono font-semibold text-text-muted">
                  {rIdx + 1}
                </div>

                {rowArr.map((cellValue, cIdx) => {
                  const k = coordKey(rIdx, cIdx);
                  const isSelected =
                    selectedCell?.row === rIdx && selectedCell?.col === cIdx;
                  const isRock = rockCells.has(k);
                  const inkTurns = gameMode === "dungeon" ? inkCells[k] ?? 0 : 0;
                  const isInk = inkTurns > 0;
                  const isBoss = bossCellKeys.has(k);
                  const isAttackZone = bossActive && bossAttackZone.has(k);
                  const isBomb = Boolean(
                    bossActive && activeBomb && activeBomb.r === rIdx && activeBomb.c === cIdx
                  );
                  const isPythonTarget = Boolean(
                    bossActive &&
                      chapterConfig.bossType === "python" &&
                      pythonNextMove &&
                      pythonNextMove.r === rIdx &&
                      pythonNextMove.c === cIdx
                  );
                  const cellNutrient = nutrientMap.get(k);
                  const pCell = previewMap.get(k);
                  const isLastPlaced = lastPlacedCells.has(k);
                  const owner = cellOwners[k];

                  let bgClass = "bg-cell-bg-default";
                  let borderClass = "border-cell-border-default";
                  let textClass = "text-cell-text-default";
                  let ringClass = "";

                  if (isBoss) {
                    bgClass = "bg-indigo-950/90";
                    borderClass = "border-indigo-400/70";
                    textClass = "text-indigo-100 font-bold";
                  } else if (isRock) {
                    bgClass = "bg-stone-700 dark:bg-zinc-800";
                    borderClass = "border-stone-800 dark:border-zinc-700";
                    textClass = "text-stone-300 font-bold";
                  } else if (isInk) {
                    bgClass = "bg-zinc-900";
                    borderClass = "border-zinc-700";
                    textClass = "text-zinc-400 font-bold";
                  } else if (pCell && !cellValue) {
                    if (pCell.clash) {
                      bgClass = "bg-red-500/15";
                      borderClass = "border-red-500/80";
                      textClass = "text-red-600 dark:text-red-400 font-bold";
                    } else if (pCell.isBombDefuse || pCell.isPythonIntercept) {
                      bgClass = "bg-amber-500/18";
                      borderClass = "border-amber-500 border-dashed";
                      textClass = "text-amber-700 dark:text-amber-300 font-bold";
                    } else if (preview?.isValid) {
                      bgClass = "bg-emerald-500/14";
                      borderClass = "border-emerald-500/75 border-dashed";
                      textClass = "text-emerald-700 dark:text-emerald-300 font-bold";
                    } else {
                      bgClass = "bg-amber-500/10";
                      borderClass = "border-amber-500/60 border-dashed";
                      textClass = "text-amber-700 dark:text-amber-300 font-bold";
                    }
                  } else if (cellValue) {
                    if (gameMode === "battle" && owner === 1) {
                      bgClass = "bg-cell-bg-p1";
                      borderClass = "border-cell-border-p1";
                      textClass = "text-cell-text-p1 font-bold";
                    } else if (gameMode === "battle" && owner === 2) {
                      bgClass = "bg-cell-bg-p2";
                      borderClass = "border-cell-border-p2";
                      textClass = "text-cell-text-p2 font-bold";
                    } else {
                      bgClass = "bg-cell-bg-filled";
                      borderClass = "border-cell-border-filled";
                      textClass = "text-cell-text-filled font-bold";
                    }
                  } else if (isAttackZone) {
                    bgClass = "bg-rose-500/8";
                    borderClass = "border-rose-500/45 border-dashed";
                  }

                  if (pCell?.overlap) {
                    ringClass = "ring-2 ring-emerald-500 z-10";
                  } else if (pCell?.clash && cellValue) {
                    ringClass = "ring-2 ring-red-500 z-10";
                  } else if (isBomb) {
                    ringClass = "ring-2 ring-red-500 z-10";
                  } else if (isSelected) {
                    ringClass = "ring-2 ring-accent-primary z-10";
                  } else if (isPythonTarget) {
                    ringClass = "ring-2 ring-red-500/85 z-10";
                  }

                  const displayChar = isInk
                    ? "墨"
                    : cellValue || (pCell ? pCell.char : "");

                  const animClass = isLastPlaced && cellValue ? " place-success" : "";
                  const previewAnim = pCell && !cellValue ? " preview-cell-enter" : "";

                  const slotNum =
                    pCell && !cellValue && !pCell.clash ? pCell.slotIndex + 1 : null;

                  return (
                    <button
                      key={cIdx}
                      type="button"
                      disabled={gameState !== "playing"}
                      onClick={() => onCellClick(rIdx, cIdx)}
                      aria-label={`${COL_LABELS[cIdx]}${rIdx + 1}${cellValue ? ` ${cellValue}` : ""}`}
                      className={`board-cell aspect-square w-full rounded-[5px] sm:rounded-md border flex items-center justify-center relative transition-colors duration-100 select-none ${cellTextClass} ${bgClass} ${borderClass} ${textClass} ${ringClass}${animClass}${previewAnim} ${
                        isRock || isInk || isBoss
                          ? "cursor-not-allowed"
                          : "cursor-pointer hover:border-accent-primary/70"
                      }`}
                    >
                      <span className="leading-none">{displayChar}</span>

                      {isSelected && !pCell && (
                        <span className="absolute -top-1 -left-1 text-[8px] sm:text-[9px] leading-none px-1 py-0.5 rounded bg-accent-primary text-white font-bold shadow-xs">
                          {DIRECTION_META[direction].arrow}
                        </span>
                      )}

                      {slotNum !== null && (
                        <span className="absolute bottom-0 right-0.5 text-[7px] sm:text-[8px] font-mono font-bold opacity-75 leading-none">
                          {slotNum}
                        </span>
                      )}

                      {isInk && (
                        <span className="absolute bottom-0 right-0.5 text-[8px] font-mono font-bold text-zinc-400 leading-none">
                          {inkTurns}
                        </span>
                      )}

                      {isBomb && activeBomb && (
                        <span className="absolute -bottom-1.5 -right-1 text-[8px] sm:text-[9px] font-mono tabular-nums font-bold px-1 rounded bg-red-600 text-white leading-tight z-20">
                          {activeBomb.timeLeft}s
                        </span>
                      )}

                      {isPythonTarget && !pCell && (
                        <span className="absolute -top-1 -right-1 text-[9px] leading-none z-20">
                          🎯
                        </span>
                      )}

                      {!displayChar && cellNutrient && (
                        <span
                          className={`text-[9px] sm:text-xs leading-none ${
                            cellNutrient.type === "points"
                              ? "text-emerald-500 font-bold"
                              : cellNutrient.type === "heal"
                              ? "text-rose-500"
                              : "text-amber-500"
                          }`}
                          title={
                            cellNutrient.type === "points"
                              ? "積分養分 (+100分)"
                              : cellNutrient.type === "heal"
                              ? "生命露珠 (+1 HP)"
                              : "時間養分 (+10s)"
                          }
                        >
                          {cellNutrient.type === "points"
                            ? "♦"
                            : cellNutrient.type === "heal"
                            ? "♥"
                            : "⏰"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile Compact Relics Strip (only when player owns relics in Dungeon) */}
      {gameMode === "dungeon" && relics.length > 0 && (
        <div className="sm:hidden w-full max-w-[580px] mt-2 flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
          {Array.from(relicCounts.entries()).map(([rId, count]) => {
            const def = RELIC_CATALOG[rId];
            return (
              <button
                key={rId}
                type="button"
                onClick={() => onSelectRelic(def)}
                className="compact-chip shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-panel-bg border border-panel-border text-[11px] font-semibold text-text-primary cursor-pointer"
              >
                <span aria-hidden="true">{def.icon}</span>
                <span>{def.title}</span>
                {count > 1 && <span className="font-mono text-accent-primary">×{count}</span>}
              </button>
            );
          })}
        </div>
      )}

      {/* Desktop Contextual Legend */}
      <div className="hidden sm:flex w-full max-w-[580px] mt-3 flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-text-secondary">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs border-2 border-accent-primary inline-block" />
          選中／對齊
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="text-emerald-500 font-bold">♦</span> +100分
        </span>
        {gameMode === "challenge" && (
          <span className="inline-flex items-center gap-1">⏰ +10秒</span>
        )}
        {gameMode === "battle" && (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-cell-bg-p1 border border-cell-border-p1 inline-block" />
              P1 藍領地
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-cell-bg-p2 border border-cell-border-p2 inline-block" />
              P2 粉領地
            </span>
          </>
        )}
        {gameMode === "dungeon" && rockCells.size > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-stone-700 inline-block" />
            贅字／岩石
          </span>
        )}
        {gameMode === "dungeon" && bossActive && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-rose-500/12 border border-dashed border-rose-500/50 inline-block" />
            BOSS 攻擊區
          </span>
        )}
      </div>
    </section>
  );
}

"use client";

import React from "react";
import { DIRECTION_META } from "@/lib/gameConfig";
import { findIdiomDetail, formatCoordLabel } from "@/lib/gameEngine";
import type { IdiomDetail, LogEntry, PlacedIdiom } from "@/types/game";

interface InspectorContentProps {
  activeTab: "details" | "history" | "logs";
  onTabChange: (tab: "details" | "history" | "logs") => void;
  selectedCellIdioms: PlacedIdiom[];
  history: PlacedIdiom[];
  logs: LogEntry[];
  idiomsDetails: Record<string, IdiomDetail>;
  onSelectHistoryIdiom: (item: PlacedIdiom) => void;
  maxBodyHeightClass?: string;
}

function normalizeExamples(examples?: string | string[]): string[] {
  if (!examples) return [];
  if (Array.isArray(examples)) {
    return examples.map((x) => x.trim()).filter(Boolean);
  }
  const trimmed = examples.trim();
  return trimmed ? [trimmed] : [];
}

export function InspectorContent({
  activeTab,
  onTabChange,
  selectedCellIdioms,
  history,
  logs,
  idiomsDetails,
  onSelectHistoryIdiom,
  maxBodyHeightClass = "max-h-[290px]",
}: InspectorContentProps) {
  return (
    <div className="flex flex-col gap-3">
      <div
        role="tablist"
        aria-label="遊戲資訊檢視"
        className="grid grid-cols-3 gap-1 bg-surface-subtle p-1 rounded-xl border border-panel-border"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "details"}
          onClick={() => onTabChange("details")}
          className={`compact-chip py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            activeTab === "details"
              ? "bg-panel-bg text-text-primary shadow-xs"
              : "text-text-secondary hover:text-text-primary"
          }`}
        >
          釋義{selectedCellIdioms.length > 0 ? ` (${selectedCellIdioms.length})` : ""}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "history"}
          onClick={() => onTabChange("history")}
          className={`compact-chip py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            activeTab === "history"
              ? "bg-panel-bg text-text-primary shadow-xs"
              : "text-text-secondary hover:text-text-primary"
          }`}
        >
          已接 ({history.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "logs"}
          onClick={() => onTabChange("logs")}
          className={`compact-chip py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            activeTab === "logs"
              ? "bg-panel-bg text-text-primary shadow-xs"
              : "text-text-secondary hover:text-text-primary"
          }`}
        >
          戰況 ({logs.length})
        </button>
      </div>

      <div className={`${maxBodyHeightClass} overflow-y-auto pr-1 custom-scrollbar`}>
        {activeTab === "details" && (
          <>
            {selectedCellIdioms.length === 0 ? (
              <div className="py-8 text-center text-xs text-text-muted leading-relaxed">
                點擊盤面上已擺放的漢字，即可查閱該成語的注音、釋義、典故與例句。
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {selectedCellIdioms.map((item) => {
                  const details = findIdiomDetail(item.word, idiomsDetails);
                  const examples = normalizeExamples(details?.examples);

                  return (
                    <div
                      key={item.id}
                      className="pb-3.5 border-b border-panel-border last:border-0 last:pb-0 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-lg font-bold text-accent-primary tracking-wide">
                          {item.word}
                        </h3>
                        <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums">
                          {details?.source && (
                            <span className="px-1.5 py-0.5 rounded bg-surface-subtle border border-panel-border text-text-secondary">
                              {details.source}
                            </span>
                          )}
                          <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-accent-primary font-semibold">
                            +{item.score}
                          </span>
                        </div>
                      </div>

                      {details?.pinyin && (
                        <div className="text-[11px] font-mono text-text-secondary bg-surface-subtle px-2.5 py-1 rounded-lg border border-panel-border">
                          {details.pinyin}
                        </div>
                      )}

                      <p className="text-xs text-text-primary leading-relaxed">
                        {details?.explanation || "詞典釋義載入中或暫無收錄。"}
                      </p>

                      {details?.derivation && details.derivation !== "無" && (
                        <div className="text-[11px] text-text-secondary bg-surface-subtle/70 p-2.5 rounded-lg border border-panel-border">
                          <span className="font-semibold text-text-primary">典故：</span>
                          {details.derivation}
                        </div>
                      )}

                      {(details?.synonyms || details?.antonyms) && (
                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          {details.synonyms && (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                              近義：{details.synonyms}
                            </span>
                          )}
                          {details.antonyms && (
                            <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-700 dark:text-rose-300">
                              反義：{details.antonyms}
                            </span>
                          )}
                        </div>
                      )}

                      {examples.length > 0 && (
                        <ul className="text-[11px] text-text-secondary list-disc list-inside space-y-0.5">
                          {examples.map((ex, i) => (
                            <li key={i}>{ex}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {activeTab === "history" && (
          <div className="flex flex-col gap-1.5">
            {history.length === 0 ? (
              <div className="py-8 text-center text-xs text-text-muted">尚無放置紀錄</div>
            ) : (
              history.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectHistoryIdiom(item)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-surface-subtle/70 hover:bg-surface-subtle border border-panel-border text-xs transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums text-[11px] text-text-muted w-6">
                      #{history.length - idx}
                    </span>
                    <span className="font-bold text-sm text-text-primary">{item.word}</span>
                    {item.combo > 1 && (
                      <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-indigo-500/12 text-accent-primary">
                        ×{item.combo}
                      </span>
                    )}
                  </div>
                  <span className="font-mono tabular-nums text-[11px] text-text-secondary">
                    {formatCoordLabel(item.row, item.col)} {DIRECTION_META[item.direction].arrow} · +{item.score}
                  </span>
                </button>
              ))
            )}
          </div>
        )}

        {activeTab === "logs" && (
          <div className="flex flex-col gap-1.5 text-xs">
            {logs.length === 0 ? (
              <div className="py-8 text-center text-xs text-text-muted">尚無戰況紀錄</div>
            ) : (
              logs.map((log) => {
                const toneClass =
                  log.type === "error"
                    ? "text-red-600 dark:text-red-400"
                    : log.type === "success" || log.type === "system"
                    ? "text-emerald-700 dark:text-emerald-400"
                    : log.type === "p1"
                    ? "text-cyan-700 dark:text-cyan-300"
                    : log.type === "p2"
                    ? "text-pink-700 dark:text-pink-300"
                    : "text-text-secondary";

                return (
                  <div
                    key={log.id}
                    className={`flex items-start gap-2 px-2.5 py-1.5 rounded-lg bg-surface-subtle/60 leading-snug ${toneClass}`}
                  >
                    <span className="font-mono tabular-nums text-[10px] text-text-muted shrink-0 pt-0.5">
                      {log.time}
                    </span>
                    <span className="flex-1">{log.text}</span>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import React from "react";
import {
  IconClose,
  IconHelp,
  IconRefresh,
  IconVolumeOff,
  IconVolumeOn,
} from "@/components/Icons";
import { InspectorContent } from "@/components/InspectorContent";
import { NativeDialog } from "@/components/NativeDialog";
import { ThemeToggle } from "@/components/ThemeToggle";
import { RELIC_CATALOG } from "@/lib/gameConfig";
import type {
  ChapterConfig,
  ConfirmDialogState,
  GameMode,
  IdiomDetail,
  LogEntry,
  PlacedIdiom,
  RelicDef,
  RelicId,
} from "@/types/game";

interface GameModalsProps {
  gameMode: GameMode;
  showRulesModal: boolean;
  onCloseRules: () => void;
  showBossTutorial: boolean;
  onCloseBossTutorial: () => void;
  chapterConfig: ChapterConfig;
  relicChoices: RelicId[] | null;
  onSelectRelicChoice: (id: RelicId) => void;
  selectedRelicInfo: RelicDef | null;
  onCloseRelicInfo: () => void;
  confirmState: ConfirmDialogState | null;
  onCloseConfirm: () => void;
  showChapterClearModal: boolean;
  clearedChapter: number;
  onContinueNextChapter: () => void;
  onEnterEndlessMode: () => void;
  onReturnMenuFromVictory: () => void;
  showGameOverModal: boolean;
  scores: { p1: number; p2: number };
  lives: { p1: number; p2: number };
  hp: number;
  winnerOverride: 1 | 2 | null;
  historyCount: number;
  isNewHighScore: boolean;
  onRestartMode: () => void;
  onReturnMenu: () => void;
  // Mobile Drawer & Menu
  showMobileInspector: boolean;
  onCloseMobileInspector: () => void;
  showMobileMenu: boolean;
  onCloseMobileMenu: () => void;
  relics: RelicId[];
  selectedCellIdioms: PlacedIdiom[];
  history: PlacedIdiom[];
  logs: LogEntry[];
  idiomsDetails: Record<string, IdiomDetail>;
  activeInspectorTab: "details" | "history" | "logs";
  onInspectorTabChange: (tab: "details" | "history" | "logs") => void;
  onSelectHistoryIdiom: (item: PlacedIdiom) => void;
  onSelectRelic: (def: RelicDef) => void;
  muted: boolean;
  onToggleMute: () => void;
  onOpenRulesFromMenu: () => void;
  onPassTurnFromMenu: () => void;
  onGiveUpFromMenu: () => void;
  onRestartFromMenu: () => void;
}

export function GameModals({
  gameMode,
  showRulesModal,
  onCloseRules,
  showBossTutorial,
  onCloseBossTutorial,
  chapterConfig,
  relicChoices,
  onSelectRelicChoice,
  selectedRelicInfo,
  onCloseRelicInfo,
  confirmState,
  onCloseConfirm,
  showChapterClearModal,
  clearedChapter,
  onContinueNextChapter,
  onEnterEndlessMode,
  onReturnMenuFromVictory,
  showGameOverModal,
  scores,
  lives,
  hp,
  winnerOverride,
  historyCount,
  isNewHighScore,
  onRestartMode,
  onReturnMenu,
  showMobileInspector,
  onCloseMobileInspector,
  showMobileMenu,
  onCloseMobileMenu,
  relics,
  selectedCellIdioms,
  history,
  logs,
  idiomsDetails,
  activeInspectorTab,
  onInspectorTabChange,
  onSelectHistoryIdiom,
  onSelectRelic,
  muted,
  onToggleMute,
  onOpenRulesFromMenu,
  onPassTurnFromMenu,
  onGiveUpFromMenu,
  onRestartFromMenu,
}: GameModalsProps) {
  const getBattleOutcome = () => {
    if (lives.p1 <= 0) return "粉色 P2 獲勝（對手生命歸零）";
    if (lives.p2 <= 0) return "藍色 P1 獲勝（對手生命歸零）";
    if (winnerOverride === 1) return "藍色 P1 獲勝（對手認輸）";
    if (winnerOverride === 2) return "粉色 P2 獲勝（對手認輸）";
    if (scores.p1 > scores.p2) return "藍色 P1 獲勝！";
    if (scores.p2 > scores.p1) return "粉色 P2 獲勝！";
    return "雙方平手！";
  };

  const relicCounts = new Map<RelicId, number>();
  for (const rId of relics) {
    relicCounts.set(rId, (relicCounts.get(rId) ?? 0) + 1);
  }

  return (
    <>
      {/* Mobile Inspector Drawer */}
      <NativeDialog
        open={showMobileInspector}
        onClose={onCloseMobileInspector}
        titleId="mobile-inspector-title"
        maxWidthClass="max-w-md"
      >
        <div className="p-4 sm:p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between border-b border-panel-border pb-2.5">
            <h1 id="mobile-inspector-title" className="text-base font-bold text-text-primary">
              成語釋義與戰況
            </h1>
            <button
              type="button"
              onClick={onCloseMobileInspector}
              aria-label="關閉面板"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-surface-subtle cursor-pointer"
            >
              <IconClose className="w-4 h-4" />
            </button>
          </div>

          {gameMode === "dungeon" && relics.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {Array.from(relicCounts.entries()).map(([rId, count]) => {
                const def = RELIC_CATALOG[rId];
                return (
                  <button
                    key={rId}
                    type="button"
                    onClick={() => {
                      onCloseMobileInspector();
                      onSelectRelic(def);
                    }}
                    className="compact-chip inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-subtle border border-panel-border text-xs font-semibold text-text-primary cursor-pointer"
                  >
                    <span aria-hidden="true">{def.icon}</span>
                    <span>{def.title}</span>
                    {count > 1 && <span className="font-mono text-accent-primary">×{count}</span>}
                  </button>
                );
              })}
            </div>
          )}

          <InspectorContent
            activeTab={activeInspectorTab}
            onTabChange={onInspectorTabChange}
            selectedCellIdioms={selectedCellIdioms}
            history={history}
            logs={logs}
            idiomsDetails={idiomsDetails}
            onSelectHistoryIdiom={(item) => {
              onSelectHistoryIdiom(item);
            }}
            maxBodyHeightClass="max-h-[55dvh]"
          />
        </div>
      </NativeDialog>

      {/* Mobile More Menu */}
      <NativeDialog
        open={showMobileMenu}
        onClose={onCloseMobileMenu}
        titleId="mobile-menu-title"
        maxWidthClass="max-w-xs"
      >
        <div className="p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between pb-2 border-b border-panel-border">
            <h1 id="mobile-menu-title" className="text-sm font-bold text-text-primary">
              遊戲選項
            </h1>
            <button
              type="button"
              onClick={onCloseMobileMenu}
              aria-label="關閉選單"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-text-secondary hover:bg-surface-subtle cursor-pointer"
            >
              <IconClose className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onCloseMobileMenu();
              onOpenRulesFromMenu();
            }}
            className="w-full h-11 px-3 rounded-xl hover:bg-surface-subtle flex items-center gap-3 text-sm font-semibold text-text-primary cursor-pointer text-left"
          >
            <IconHelp className="w-4 h-4 text-text-secondary" />
            <span>玩法規則說明</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="w-full h-11 px-3 rounded-xl hover:bg-surface-subtle flex items-center justify-between text-sm font-semibold text-text-primary cursor-pointer text-left"
          >
            <span className="flex items-center gap-3">
              {muted ? (
                <IconVolumeOff className="w-4 h-4 text-text-muted" />
              ) : (
                <IconVolumeOn className="w-4 h-4 text-text-secondary" />
              )}
              <span>遊戲音效</span>
            </span>
            <span className="text-xs text-text-secondary">{muted ? "靜音" : "開啟"}</span>
          </button>

          <div className="w-full h-11 px-3 rounded-xl flex items-center justify-between text-sm font-semibold text-text-primary">
            <span>外觀主題</span>
            <ThemeToggle />
          </div>

          {gameMode === "battle" && (
            <button
              type="button"
              onClick={() => {
                onCloseMobileMenu();
                onPassTurnFromMenu();
              }}
              className="w-full h-11 px-3 rounded-xl hover:bg-surface-subtle flex items-center gap-3 text-sm font-semibold text-amber-600 dark:text-amber-400 cursor-pointer text-left"
            >
              <span>棄權換人（扣除 1 命）</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onCloseMobileMenu();
              onGiveUpFromMenu();
            }}
            className="w-full h-11 px-3 rounded-xl hover:bg-surface-subtle flex items-center gap-3 text-sm font-semibold text-text-primary cursor-pointer text-left"
          >
            <span>{gameMode === "battle" ? "認輸結束" : "結束並結算本局"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onCloseMobileMenu();
              onRestartFromMenu();
            }}
            className="w-full h-11 px-3 rounded-xl hover:bg-red-500/10 flex items-center gap-3 text-sm font-semibold text-red-600 dark:text-red-400 cursor-pointer text-left"
          >
            <IconRefresh className="w-4 h-4" />
            <span>重新開始本局</span>
          </button>
        </div>
      </NativeDialog>

      {/* 1. Rules Modal */}
      <NativeDialog
        open={showRulesModal}
        onClose={onCloseRules}
        titleId="rules-modal-title"
        maxWidthClass="max-w-lg"
      >
        <div className="p-5 sm:p-6 overflow-y-auto custom-scrollbar space-y-4">
          <div className="flex items-center justify-between border-b border-panel-border pb-3">
            <h1 id="rules-modal-title" className="text-lg font-black text-text-primary">
              玩法規則說明
            </h1>
            <button
              type="button"
              onClick={onCloseRules}
              aria-label="關閉規則"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-surface-subtle cursor-pointer"
            >
              <IconClose className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3 text-xs sm:text-sm text-text-secondary leading-relaxed">
            <div>
              <h2 className="font-bold text-text-primary mb-1">1. 智慧對齊與四方向放置</h2>
              <p>
                支援 <strong>→ 向右、↓ 向下、← 向左、↑ 向上</strong> 四個輸入方向。點擊盤面既有字元（如「天」）後輸入「海闊天空」，系統會自動將「天」字對齊至選中格。再次點擊同一格或按{" "}
                <kbd className="px-1 border rounded bg-surface-subtle">Space</kbd> 可循環切換方向。
              </p>
            </div>

            <div>
              <h2 className="font-bold text-text-primary mb-1">2. 台灣成語接龍與不重複原則</h2>
              <p>
                除首詞外，每個 4–5 字成語皆須與盤面既有漢字至少共用 1 字（採台灣常用成語題庫，支援簡繁轉換與常見異體字）。同一盤面（地牢模式為同一章節）每個成語限用 1 次。
              </p>
            </div>

            <div>
              <h2 className="font-bold text-text-primary mb-1">3. 統一計分公式</h2>
              <p>
                4 字基礎 <strong>60 分</strong>、5 字基礎 <strong>90 分</strong>，同時重疊{" "}
                <code className="font-mono">k</code> 字則為 <code className="font-mono">×k</code> 倍 Combo（最高 ×4）。吃掉{" "}
                <code className="font-mono">♦</code> 額外 +100 分。
              </p>
            </div>

            {gameMode === "dungeon" && (
              <div className="p-3 rounded-xl bg-surface-subtle border border-panel-border space-y-1.5">
                <h2 className="font-bold text-accent-primary">地牢冒險機制</h2>
                <p>• 一般輸入錯誤僅於即時提示攔截，不扣血；僅炸彈引爆或被巨蟒吞噬會扣 1 HP。</p>
                <p>• 第 1 章《贅字史萊姆》（300 分）：相鄰攻擊，多格接觸傷害 +25%。</p>
                <p>• 第 2 章《沙漏文曲星》（400 分）：穿過時空炸彈拆彈可造成 2× 傷害。</p>
                <p>• 第 3 章《竹簡巨蟒》（500 分）：落字在 🎯 攔截可使其暈眩並造成 2× 傷害。</p>
              </div>
            )}

            {gameMode === "challenge" && (
              <div className="p-3 rounded-xl bg-surface-subtle border border-panel-border space-y-1">
                <h2 className="font-bold text-amber-600 dark:text-amber-300">積分挑戰規則</h2>
                <p>初始 90 秒，每次放置 +15 秒（最高 120 秒），覆蓋 ⏰ +10 秒，使用提示扣 50 分。</p>
              </div>
            )}

            {gameMode === "battle" && (
              <div className="p-3 rounded-xl bg-surface-subtle border border-panel-border space-y-1">
                <h2 className="font-bold text-rose-600 dark:text-rose-300">雙人對決規則</h2>
                <p>P1（藍）與 P2（粉）每人 3 命、每回合 45 秒。重疊對手色塊每格掠奪 +80 分；超時、棄權或使用提示扣 1 命。</p>
              </div>
            )}
          </div>

          <div className="pt-1 flex justify-end">
            <button
              type="button"
              onClick={onCloseRules}
              className="px-5 py-2.5 rounded-xl bg-accent-primary hover:bg-accent-primary-hover text-white font-semibold text-xs cursor-pointer"
            >
              我知道了
            </button>
          </div>
        </div>
      </NativeDialog>

      {/* 2. Boss Encounter Tutorial Dialog */}
      <NativeDialog
        open={showBossTutorial}
        onClose={onCloseBossTutorial}
        titleId="boss-tutorial-title"
        maxWidthClass="max-w-md"
      >
        <div className="p-5 sm:p-6 space-y-4">
          <div className="text-center">
            <div className="text-3xl mb-1" aria-hidden="true">
              {chapterConfig.bossIcon}
            </div>
            <h1 id="boss-tutorial-title" className="text-lg font-black text-red-600 dark:text-red-400">
              {chapterConfig.bossName} 降臨
            </h1>
            <p className="text-xs text-text-secondary mt-1">
              盤面已清理並保留安全成語 · 首領生命 {chapterConfig.bossMaxHp} HP
            </p>
          </div>

          <div className="space-y-2.5 text-xs leading-relaxed text-text-secondary">
            {chapterConfig.bossType === "slime" && (
              <>
                <div className="p-3 rounded-xl bg-surface-subtle border border-panel-border">
                  <strong className="text-text-primary block mb-0.5">進攻方式</strong>
                  在中央 3×3 核心<strong>相鄰的紅紫虛線格</strong>放詞即可攻擊，同時接觸多格每多 1 格傷害 +25%。
                </div>
                <div className="p-3 rounded-xl bg-surface-subtle border border-panel-border">
                  <strong className="text-text-primary block mb-0.5">史萊姆技能</strong>
                  每回合在空地噴灑 1 個贅字封鎖格。
                </div>
              </>
            )}

            {chapterConfig.bossType === "hourglass" && (
              <>
                <div className="p-3 rounded-xl bg-surface-subtle border border-panel-border">
                  <strong className="text-text-primary block mb-0.5">拆彈與輸出</strong>
                  在核心相鄰格放詞造成 1× 傷害；每 2 回合投擲 25 秒時空炸彈，用成語<strong>交叉穿過炸彈格</strong>拆彈並造成 <strong>2× 傷害</strong>。
                </div>
                <div className="p-3 rounded-xl bg-surface-subtle border border-panel-border">
                  <strong className="text-text-primary block mb-0.5">逾時懲罰</strong>
                  25 秒內未拆彈將引爆周圍 3×3 字元並扣 1 HP（開啟彈窗時倒數暫停）。
                </div>
              </>
            )}

            {chapterConfig.bossType === "python" && (
              <>
                <div className="p-3 rounded-xl bg-surface-subtle border border-panel-border">
                  <strong className="text-text-primary block mb-0.5">攔截暈眩與夾擊</strong>
                  搶先在紅框 <strong>🎯 預期前進格</strong>放詞可將巨蟒擊暈 1 回合並造成 <strong>2× 傷害</strong>；相鄰身體亦能造成 1× 穩定傷害。
                </div>
                <div className="p-3 rounded-xl bg-surface-subtle border border-panel-border">
                  <strong className="text-text-primary block mb-0.5">吞噬與墨跡</strong>
                  若未擊暈且 🎯 上已有您的字，巨蟒將吞噬該格變長並扣 1 HP；移動後尾部殘留 2 回合墨跡。
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onCloseBossTutorial}
            autoFocus
            className="w-full h-11 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm cursor-pointer"
          >
            開始迎戰
          </button>
        </div>
      </NativeDialog>

      {/* 3. Relic Selection Dialog */}
      <NativeDialog
        open={Boolean(relicChoices)}
        dismissible={false}
        titleId="relic-select-title"
        maxWidthClass="max-w-xl"
      >
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto custom-scrollbar">
          <div className="text-center">
            <h1 id="relic-select-title" className="text-lg sm:text-xl font-black text-text-primary">
              選擇一項突變遺物
            </h1>
            <p className="text-xs text-text-secondary mt-1">
              強化你的成語阿米巴能力，打造專屬流派
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(relicChoices || []).map((id) => {
              const info = RELIC_CATALOG[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectRelicChoice(id)}
                  className="flex md:flex-col items-center text-left md:text-center gap-3 md:gap-1.5 p-3.5 sm:p-4 rounded-2xl bg-surface-subtle border border-panel-border hover:border-accent-primary hover:bg-indigo-500/8 transition-all cursor-pointer active:scale-98"
                >
                  <span className="text-3xl shrink-0" aria-hidden="true">
                    {info.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-text-primary">{info.title}</div>
                    <div className="text-[11px] font-mono font-semibold text-accent-primary mt-0.5">
                      {info.shortTag}
                    </div>
                    <p className="text-xs text-text-secondary leading-relaxed mt-1">
                      {info.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </NativeDialog>

      {/* 4. Relic Detail Dialog */}
      <NativeDialog
        open={Boolean(selectedRelicInfo)}
        onClose={onCloseRelicInfo}
        titleId="relic-detail-title"
        maxWidthClass="max-w-xs"
      >
        {selectedRelicInfo && (
          <div className="p-6 text-center space-y-3">
            <div className="text-4xl" aria-hidden="true">
              {selectedRelicInfo.icon}
            </div>
            <h1 id="relic-detail-title" className="text-lg font-black text-text-primary">
              {selectedRelicInfo.title}
            </h1>
            <p className="text-xs text-text-secondary leading-relaxed">
              {selectedRelicInfo.desc}
            </p>
            <button
              type="button"
              onClick={onCloseRelicInfo}
              autoFocus
              className="w-full h-10 rounded-xl bg-accent-primary text-white font-semibold text-xs cursor-pointer mt-2"
            >
              確定
            </button>
          </div>
        )}
      </NativeDialog>

      {/* 5. Confirm Dialog */}
      <NativeDialog
        open={Boolean(confirmState)}
        onClose={onCloseConfirm}
        titleId="confirm-dialog-title"
        maxWidthClass="max-w-sm"
      >
        {confirmState && (
          <div className="p-5 sm:p-6 space-y-4">
            <h1 id="confirm-dialog-title" className="text-base sm:text-lg font-bold text-text-primary">
              {confirmState.title}
            </h1>
            <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
              {confirmState.message}
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                autoFocus
                onClick={onCloseConfirm}
                className="px-4 h-10 rounded-xl bg-surface-subtle border border-panel-border text-xs font-semibold text-text-primary cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  const action = confirmState.onConfirm;
                  onCloseConfirm();
                  action();
                }}
                className={`px-4 h-10 rounded-xl text-xs font-semibold text-white cursor-pointer ${
                  confirmState.danger
                    ? "bg-red-600 hover:bg-red-500"
                    : "bg-accent-primary hover:bg-accent-primary-hover"
                }`}
              >
                {confirmState.confirmLabel}
              </button>
            </div>
          </div>
        )}
      </NativeDialog>

      {/* 6. Chapter Clear Dialog */}
      <NativeDialog
        open={showChapterClearModal}
        dismissible={false}
        titleId="chapter-clear-title"
        maxWidthClass="max-w-md"
      >
        <div className="p-6 text-center space-y-4">
          <div className="text-4xl" aria-hidden="true">
            {clearedChapter === 3 ? "👑" : "🏆"}
          </div>
          <h1 id="chapter-clear-title" className="text-xl font-black text-text-primary">
            {clearedChapter === 3
              ? "全章主線通關！"
              : `第 ${clearedChapter} 章・首領擊破`}
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
            {clearedChapter === 3
              ? `恭喜擊敗三大首領！累積 ${scores.p1} 分（共接龍 ${historyCount} 詞），可繼續挑戰無盡試煉！`
              : "血量與提示次數即將補滿，並可選擇一項戰後遺物獎勵。"}
          </p>

          {clearedChapter === 3 ? (
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={onEnterEndlessMode}
                className="w-full h-11 rounded-xl bg-accent-primary hover:bg-accent-primary-hover text-white font-bold text-sm cursor-pointer"
              >
                繼續挑戰無盡試煉（第 4 章）
              </button>
              <button
                type="button"
                onClick={onReturnMenuFromVictory}
                className="w-full h-10 rounded-xl bg-surface-subtle border border-panel-border text-text-primary font-semibold text-xs cursor-pointer"
              >
                返回主選單
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onContinueNextChapter}
              autoFocus
              className="w-full h-11 rounded-xl bg-accent-primary hover:bg-accent-primary-hover text-white font-bold text-sm cursor-pointer"
            >
              前往第 {clearedChapter + 1} 章 →
            </button>
          )}
        </div>
      </NativeDialog>

      {/* 7. Game Over / Settlement Dialog */}
      <NativeDialog
        open={showGameOverModal}
        dismissible={false}
        titleId="gameover-dialog-title"
        maxWidthClass="max-w-md"
      >
        <div className="p-6 text-center space-y-4">
          <h1 id="gameover-dialog-title" className="text-xl font-black text-text-primary">
            {gameMode === "dungeon" && hp <= 0
              ? "地牢冒險失敗"
              : gameMode === "challenge"
              ? "時間到・挑戰結算"
              : gameMode === "battle"
              ? "雙人對決結算"
              : "本局結算"}
          </h1>

          {isNewHighScore && (
            <div className="inline-block px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-700 dark:text-amber-300 text-xs font-bold">
              刷新個人最高紀錄
            </div>
          )}

          {gameMode === "battle" ? (
            <div className="space-y-3">
              <p className="text-sm font-bold text-text-primary">{getBattleOutcome()}</p>
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-surface-subtle border border-panel-border">
                <div>
                  <div className="text-xs font-bold text-cell-text-p1">P1 藍色</div>
                  <div className="text-2xl font-mono tabular-nums font-black text-text-primary mt-0.5">
                    {scores.p1}
                  </div>
                  <div className="text-[11px] text-text-secondary">
                    剩餘生命：{lives.p1}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-bold text-cell-text-p2">P2 粉色</div>
                  <div className="text-2xl font-mono tabular-nums font-black text-text-primary mt-0.5">
                    {scores.p2}
                  </div>
                  <div className="text-[11px] text-text-secondary">
                    剩餘生命：{lives.p2}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-surface-subtle border border-panel-border space-y-1">
              <div className="text-xs text-text-secondary">最終總積分</div>
              <div className="text-4xl font-mono tabular-nums font-black text-accent-primary">
                {scores.p1}
              </div>
              <div className="text-xs text-text-secondary pt-1">
                {gameMode === "dungeon"
                  ? `止步於 ${chapterConfig.title} · 共接龍 ${historyCount} 詞`
                  : `共接龍 ${historyCount} 組成語`}
              </div>
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onRestartMode}
              autoFocus
              className="flex-1 h-11 rounded-xl bg-accent-primary hover:bg-accent-primary-hover text-white font-bold text-sm cursor-pointer"
            >
              再來一局
            </button>
            <button
              type="button"
              onClick={onReturnMenu}
              className="flex-1 h-11 rounded-xl bg-surface-subtle border border-panel-border text-text-primary font-semibold text-sm cursor-pointer"
            >
              返回選單
            </button>
          </div>
        </div>
      </NativeDialog>
    </>
  );
}

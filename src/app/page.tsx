"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ControlDock } from "@/components/ControlDock";
import { GameBoard } from "@/components/GameBoard";
import { GameHeader } from "@/components/GameHeader";
import { GameModals } from "@/components/GameModals";
import { MobileBottomBar } from "@/components/MobileBottomBar";
import { ModeSelectScreen } from "@/components/ModeSelectScreen";
import {
  ALL_RELIC_IDS,
  BATTLE_INITIAL_LIVES,
  BATTLE_TURN_TIME,
  BOMB_COUNTDOWN_SECONDS,
  BOMB_SPAWN_INTERVAL_TURNS,
  CHALLENGE_HINT_COST,
  CHALLENGE_INITIAL_TIME,
  CHALLENGE_PLACE_BONUS_TIME,
  CHALLENGE_TIME_CAP,
  DEFAULT_GRID_SIZE,
  DEFAULT_HIGHSCORES,
  DIRECTION_META,
  DUNGEON_INITIAL_HINTS,
  DUNGEON_INITIAL_HP,
  DUNGEON_MAX_CAP_HP,
  HIGHSCORES_STORAGE_KEY,
  NUTRIENT_TARGET_COUNT,
  PYTHON_BODY_CHARS,
  RELIC_CATALOG,
  SLIME_PARTICLES,
  STARTING_IDIOMS,
  getChapterConfig,
} from "@/lib/gameConfig";
import {
  buildPlayableIdiomIndex,
  cleanBoardForBoss,
  computePythonNextMove,
  coordKey,
  createEmptyGrid,
  cycleDirection,
  doesIdiomCoverCell,
  evaluatePlacement,
  findSmartHint,
  formatCoordLabel,
  getBossAttackZone,
  getBossCells,
  getCoordinatesForWord,
  inferPreferredDirection,
  spawnNutrients,
} from "@/lib/gameEngine";
import {
  playBossHitSound,
  playDamageSound,
  playPlaceSound,
  playVictorySound,
  setSoundMuted,
} from "@/lib/sound";
import type {
  ActiveBomb,
  ConfirmDialogState,
  Direction,
  GameMode,
  GameState,
  GridCoord,
  HighScores,
  IdiomDetail,
  LogEntry,
  Nutrient,
  PlacedIdiom,
  RelicDef,
  RelicId,
  SelectedCell,
  ToastMessage,
} from "@/types/game";

let cachedRawScores: string | null = null;
let cachedParsedScores: HighScores = DEFAULT_HIGHSCORES;

function readHighScoresSnapshot(): HighScores {
  if (typeof window === "undefined") return DEFAULT_HIGHSCORES;
  try {
    const raw = localStorage.getItem(HIGHSCORES_STORAGE_KEY);
    if (raw === cachedRawScores) {
      return cachedParsedScores;
    }
    cachedRawScores = raw;
    if (!raw) {
      cachedParsedScores = DEFAULT_HIGHSCORES;
      return cachedParsedScores;
    }
    const parsed = JSON.parse(raw) as Partial<HighScores>;
    cachedParsedScores = {
      dungeon: {
        score: parsed.dungeon?.score ?? 0,
        chapter: parsed.dungeon?.chapter ?? 0,
      },
      challenge: parsed.challenge ?? 0,
      free: parsed.free ?? 0,
      battle: parsed.battle ?? 0,
    };
    return cachedParsedScores;
  } catch {
    return DEFAULT_HIGHSCORES;
  }
}

function subscribeHighScores(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === HIGHSCORES_STORAGE_KEY || e.key === null) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener("highscores-updated", callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("highscores-updated", callback);
  };
}

function saveHighScores(next: HighScores) {
  try {
    const serialized = JSON.stringify(next);
    localStorage.setItem(HIGHSCORES_STORAGE_KEY, serialized);
    cachedRawScores = serialized;
    cachedParsedScores = next;
    window.dispatchEvent(new Event("highscores-updated"));
  } catch {
    // Ignore storage quota errors
  }
}

export default function Home() {
  // --- Core Navigation & Mode ---
  const [gameMode, setGameMode] = useState<GameMode>("dungeon");
  const [gameState, setGameState] = useState<GameState>("idle");
  const [muted, setMuted] = useState<boolean>(false);

  // --- Dictionary & Index ---
  const [idiomsWords, setIdiomsWords] = useState<Set<string>>(() => new Set());
  const [preferredWords, setPreferredWords] = useState<Set<string>>(() => new Set());
  const [charIndex, setCharIndex] = useState<Map<string, string[]>>(() => new Map());
  const [idiomsDetails, setIdiomsDetails] = useState<Record<string, IdiomDetail>>({});
  const [charMap, setCharMap] = useState<Record<string, string>>({});
  const [loadingDict, setLoadingDict] = useState<boolean>(true);

  // --- Board & Input ---
  const [grid, setGrid] = useState<string[][]>(() => createEmptyGrid(DEFAULT_GRID_SIZE));
  const [selectedCell, setSelectedCell] = useState<SelectedCell | null>(null);
  const [direction, setDirection] = useState<Direction>("H");
  const [inputWord, setInputWord] = useState<string>("");
  const [cellOwners, setCellOwners] = useState<Record<string, 1 | 2>>({});
  const [lastPlacedCells, setLastPlacedCells] = useState<Set<string>>(() => new Set());
  const [nutrients, setNutrients] = useState<Nutrient[]>([]);
  const [history, setHistory] = useState<PlacedIdiom[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  // --- Scores & Battle / Challenge ---
  const [scores, setScores] = useState<{ p1: number; p2: number }>({ p1: 0, p2: 0 });
  const [lives, setLives] = useState<{ p1: number; p2: number }>({
    p1: BATTLE_INITIAL_LIVES,
    p2: BATTLE_INITIAL_LIVES,
  });
  const [currentPlayer, setCurrentPlayer] = useState<1 | 2>(1);
  const [winnerOverride, setWinnerOverride] = useState<1 | 2 | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(CHALLENGE_INITIAL_TIME);
  const [lastTimeBonus, setLastTimeBonus] = useState<number>(0);
  const [timerBonusTrigger, setTimerBonusTrigger] = useState<number>(0);
  const [isNewHighScore, setIsNewHighScore] = useState<boolean>(false);

  // --- Dungeon & Boss States ---
  const [chapter, setChapter] = useState<number>(1);
  const [hp, setHp] = useState<number>(DUNGEON_INITIAL_HP);
  const [maxHp, setMaxHp] = useState<number>(DUNGEON_INITIAL_HP);
  const [hintsCount, setHintsCount] = useState<number>(DUNGEON_INITIAL_HINTS);
  const [maxHints, setMaxHints] = useState<number>(DUNGEON_INITIAL_HINTS);
  const [chapterScore, setChapterScore] = useState<number>(0);
  const [relics, setRelics] = useState<RelicId[]>([]);
  const [relicChoices, setRelicChoices] = useState<RelicId[] | null>(null);
  const [relicMilestoneTriggered, setRelicMilestoneTriggered] = useState<boolean>(false);
  const [selectedRelicInfo, setSelectedRelicInfo] = useState<RelicDef | null>(null);

  const [bossActive, setBossActive] = useState<boolean>(false);
  const [bossHp, setBossHp] = useState<number>(0);
  const [bossMaxHp, setBossMaxHp] = useState<number>(300);
  const [rockCells, setRockCells] = useState<Set<string>>(() => new Set());
  const [activeBomb, setActiveBomb] = useState<ActiveBomb | null>(null);
  const [bombTurnCounter, setBombTurnCounter] = useState<number>(0);
  const [pythonBody, setPythonBody] = useState<GridCoord[]>([]);
  const [pythonNextMove, setPythonNextMove] = useState<GridCoord | null>(null);
  const [pythonStunned, setPythonStunned] = useState<boolean>(false);
  const [inkCells, setInkCells] = useState<Record<string, number>>({});

  // --- Modals & UI Helpers ---
  const [showRulesModal, setShowRulesModal] = useState<boolean>(false);
  const [showBossTutorial, setShowBossTutorial] = useState<boolean>(false);
  const [showChapterClearModal, setShowChapterClearModal] = useState<boolean>(false);
  const [clearedChapter, setClearedChapter] = useState<number>(1);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);
  const [showMobileInspector, setShowMobileInspector] = useState<boolean>(false);
  const [showMobileMenu, setShowMobileMenu] = useState<boolean>(false);
  const [activeInspectorTab, setActiveInspectorTab] = useState<"details" | "history" | "logs">(
    "details"
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [boardShake, setBoardShake] = useState<boolean>(false);

  // --- Refs for safe timers & DOM focus ---
  const desktopInputRef = useRef<HTMLInputElement | null>(null);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);
  const timeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const timeLeftRef = useRef<number>(CHALLENGE_INITIAL_TIME);
  const bombSecondsRef = useRef<number>(0);

  const highScores = useSyncExternalStore(
    subscribeHighScores,
    readHighScoresSnapshot,
    () => DEFAULT_HIGHSCORES
  );

  const chapterConfig = useMemo(() => getChapterConfig(chapter), [chapter]);

  const bossCells = useMemo(
    () =>
      bossActive
        ? getBossCells(chapterConfig.bossType, grid.length, pythonBody)
        : [],
    [bossActive, chapterConfig.bossType, grid.length, pythonBody]
  );

  const bossAttackZone = useMemo(
    () =>
      bossActive
        ? getBossAttackZone(
            bossCells,
            grid.length,
            pythonNextMove,
            chapterConfig.bossType
          )
        : new Set<string>(),
    [bossActive, bossCells, grid.length, pythonNextMove, chapterConfig.bossType]
  );

  const isAnyModalOpen =
    showRulesModal ||
    showBossTutorial ||
    showMobileInspector ||
    showMobileMenu ||
    Boolean(relicChoices) ||
    Boolean(selectedRelicInfo) ||
    Boolean(confirmState) ||
    showChapterClearModal ||
    gameState === "gameover";

  const registerTimeout = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timeoutsRef.current.delete(id);
      fn();
    }, ms);
    timeoutsRef.current.add(id);
    return id;
  }, []);

  const clearAllTimeouts = useCallback(() => {
    timeoutsRef.current.forEach((id) => clearTimeout(id));
    timeoutsRef.current.clear();
  }, []);

  useEffect(() => {
    return () => {
      clearAllTimeouts();
    };
  }, [clearAllTimeouts]);

  const showToast = useCallback(
    (text: string, tone: ToastMessage["tone"] = "info") => {
      const id = `${Date.now()}-${Math.random()}`;
      setToast({ id, text, tone });
      registerTimeout(() => {
        setToast((cur) => (cur?.id === id ? null : cur));
      }, 2600);
    },
    [registerTimeout]
  );

  const triggerBoardShake = useCallback(() => {
    setBoardShake(true);
    registerTimeout(() => setBoardShake(false), 380);
  }, [registerTimeout]);

  const addLog = useCallback(
    (text: string, type: LogEntry["type"] = "info") => {
      const time = new Date().toLocaleTimeString("zh-TW", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      setLogs((prev) =>
        [{ id: `${Date.now()}-${Math.random()}`, text, type, time }, ...prev].slice(0, 60)
      );
    },
    []
  );

  const recordHighScoreIfNeeded = useCallback(
    (mode: GameMode, p1Score: number, p2Score: number, reachedChapter: number) => {
      const current = readHighScoresSnapshot();
      let updated = false;
      const next: HighScores = {
        ...current,
        dungeon: { ...current.dungeon },
      };

      if (mode === "dungeon") {
        if (
          p1Score > current.dungeon.score ||
          reachedChapter > current.dungeon.chapter
        ) {
          next.dungeon = {
            score: Math.max(current.dungeon.score, p1Score),
            chapter: Math.max(current.dungeon.chapter, reachedChapter),
          };
          updated = true;
        }
      } else if (mode === "challenge") {
        if (p1Score > current.challenge) {
          next.challenge = p1Score;
          updated = true;
        }
      } else if (mode === "free") {
        if (p1Score > current.free) {
          next.free = p1Score;
          updated = true;
        }
      } else if (mode === "battle") {
        const bestBattle = Math.max(p1Score, p2Score);
        if (bestBattle > current.battle) {
          next.battle = bestBattle;
          updated = true;
        }
      }

      if (updated) {
        saveHighScores(next);
        setIsNewHighScore(true);
      }
    },
    []
  );

  // --- Dictionary Load on Mount ---
  useEffect(() => {
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
    const version = "2.1";

    Promise.all([
      fetch(`${basePath}/idioms_words.json?v=${version}`).then((r) => {
        if (!r.ok) throw new Error("words fetch failed");
        return r.json() as Promise<string[]>;
      }),
      fetch(`${basePath}/simplified_to_traditional.json?v=${version}`).then((r) => {
        if (!r.ok) throw new Error("charmap fetch failed");
        return r.json() as Promise<Record<string, string>>;
      }),
    ])
      .then(([wordsList, map]) => {
        const built = buildPlayableIdiomIndex(wordsList);
        setIdiomsWords(built.playableSet);
        setCharIndex(built.charIndex);
        setCharMap(map);
        setLoadingDict(false);
      })
      .catch(() => {
        setLoadingDict(false);
        showToast("成語詞庫載入失敗，請重新整理頁面", "error");
      });

    fetch(`${basePath}/idioms.json?v=${version}`)
      .then((r) => (r.ok ? (r.json() as Promise<IdiomDetail[]>) : []))
      .then((detailsList) => {
        const map: Record<string, IdiomDetail> = {};
        const preferred = new Set<string>();
        for (const item of detailsList) {
          map[item.word] = item;
          if (
            item.source === "教育部《成語典》" ||
            item.source === "台灣常用成語"
          ) {
            preferred.add(item.word);
          }
        }
        setIdiomsDetails(map);
        setPreferredWords(preferred);
      })
      .catch(() => {});
  }, [showToast]);

  // --- Initialize a Dungeon Chapter Board ---
  const setupChapterBoard = useCallback(
    (
      targetChapter: number,
      currentHp: number,
      currentMaxHp: number,
      currentHints: number,
      currentMaxHints: number,
      preserveHistory: PlacedIdiom[]
    ) => {
      const cfg = getChapterConfig(targetChapter);
      const size = cfg.gridSize;
      const newGrid = createEmptyGrid(size);
      const newOwners: Record<string, 1 | 2> = {};

      const starter =
        STARTING_IDIOMS[Math.floor(Math.random() * STARTING_IDIOMS.length)];
      const centerRow = Math.floor(size / 2);
      const centerCol = Math.floor(size / 2) - 2;

      const starterCoords = new Set<string>();
      for (let i = 0; i < starter.length; i++) {
        newGrid[centerRow][centerCol + i] = starter[i];
        newOwners[coordKey(centerRow, centerCol + i)] = 1;
        starterCoords.add(coordKey(centerRow, centerCol + i));
      }

      const centerIdx = Math.floor(size / 2);
      const reservedBossZone = new Set<string>();
      for (let r = centerIdx - 1; r <= centerIdx + 1; r++) {
        for (let c = centerIdx - 1; c <= centerIdx + 1; c++) {
          reservedBossZone.add(coordKey(r, c));
        }
      }

      const rocks = new Set<string>();
      let guard = 0;
      while (rocks.size < cfg.initialRocks && guard < 300) {
        guard++;
        const r = Math.floor(Math.random() * size);
        const c = Math.floor(Math.random() * size);
        const k = coordKey(r, c);
        if (!starterCoords.has(k) && !reservedBossZone.has(k)) {
          rocks.add(k);
        }
      }

      const initialNutrients = spawnNutrients(
        NUTRIENT_TARGET_COUNT,
        newGrid,
        [],
        rocks,
        {},
        new Set(),
        { isChallenge: false, allowHeal: currentHp < currentMaxHp }
      );

      setChapter(targetChapter);
      setGrid(newGrid);
      setCellOwners(newOwners);
      setRockCells(rocks);
      setNutrients(initialNutrients);
      setSelectedCell({ row: centerRow, col: centerCol });
      setDirection("V");
      setInputWord("");
      setChapterScore(0);
      setRelicMilestoneTriggered(false);
      setBossActive(false);
      setBossHp(0);
      setBossMaxHp(cfg.bossMaxHp);
      setActiveBomb(null);
      bombSecondsRef.current = 0;
      setBombTurnCounter(0);
      setPythonBody([]);
      setPythonNextMove(null);
      setPythonStunned(false);
      setInkCells({});

      if (targetChapter > 1) {
        setHp(currentMaxHp);
        setHintsCount(currentMaxHints);
      } else {
        setHp(currentHp);
        setHintsCount(currentHints);
      }

      const starterEntry: PlacedIdiom = {
        id: `starter-${targetChapter}-${Date.now()}`,
        word: starter,
        row: centerRow,
        col: centerCol,
        direction: "H",
        player: 1,
        score: 0,
        combo: 0,
        chapter: targetChapter,
      };
      setHistory([starterEntry, ...preserveHistory]);
      addLog(`${cfg.title}開始！首詞「${starter}」已就位。`, "system");
    },
    [addLog]
  );

  // --- Start / Restart Game ---
  const handleStartGame = useCallback(
    (mode: GameMode) => {
      clearAllTimeouts();
      setGameMode(mode);
      setGameState("playing");
      setWinnerOverride(null);
      setIsNewHighScore(false);
      setLogs([]);
      setShowRulesModal(false);
      setShowBossTutorial(false);
      setShowChapterClearModal(false);
      setShowMobileInspector(false);
      setShowMobileMenu(false);
      setRelicChoices(null);
      setSelectedRelicInfo(null);
      setConfirmState(null);
      setLastPlacedCells(new Set());
      setActiveInspectorTab("details");
      setLastTimeBonus(0);
      setTimerBonusTrigger(0);

      if (mode === "dungeon") {
        setScores({ p1: 0, p2: 0 });
        setMaxHp(DUNGEON_INITIAL_HP);
        setMaxHints(DUNGEON_INITIAL_HINTS);
        setRelics([]);
        setupChapterBoard(
          1,
          DUNGEON_INITIAL_HP,
          DUNGEON_INITIAL_HP,
          DUNGEON_INITIAL_HINTS,
          DUNGEON_INITIAL_HINTS,
          []
        );
        return;
      }

      const size = DEFAULT_GRID_SIZE;
      const newGrid = createEmptyGrid(size);
      const newOwners: Record<string, 1 | 2> = {};
      const starter =
        STARTING_IDIOMS[Math.floor(Math.random() * STARTING_IDIOMS.length)];
      const centerRow = Math.floor(size / 2);
      const centerCol = Math.floor(size / 2) - 2;

      for (let i = 0; i < starter.length; i++) {
        newGrid[centerRow][centerCol + i] = starter[i];
        newOwners[coordKey(centerRow, centerCol + i)] = 1;
      }

      const initNutrients = spawnNutrients(
        NUTRIENT_TARGET_COUNT,
        newGrid,
        [],
        new Set(),
        {},
        new Set(),
        { isChallenge: mode === "challenge", allowHeal: false }
      );

      setGrid(newGrid);
      setCellOwners(newOwners);
      setRockCells(new Set());
      setInkCells({});
      setBossActive(false);
      setActiveBomb(null);
      setPythonBody([]);
      setPythonNextMove(null);
      setNutrients(initNutrients);
      setSelectedCell({ row: centerRow, col: centerCol });
      setDirection("V");
      setInputWord("");
      setCurrentPlayer(1);
      setLives({ p1: BATTLE_INITIAL_LIVES, p2: BATTLE_INITIAL_LIVES });
      setScores({ p1: 0, p2: 0 });

      const initTime = mode === "challenge" ? CHALLENGE_INITIAL_TIME : BATTLE_TURN_TIME;
      timeLeftRef.current = initTime;
      setTimeLeft(initTime);

      setHistory([
        {
          id: `starter-${Date.now()}`,
          word: starter,
          row: centerRow,
          col: centerCol,
          direction: "H",
          player: 1,
          score: 0,
          combo: 0,
        },
      ]);

      addLog(
        mode === "challenge"
          ? `積分挑戰開始！限時 ${CHALLENGE_INITIAL_TIME} 秒，首詞為「${starter}」。`
          : mode === "battle"
          ? `雙人對決開始！首詞「${starter}」為藍色 P1 起始領地，目前輪到藍色 P1。`
          : `自由練習開始！首詞為「${starter}」，盡情探索成語接龍。`,
        "system"
      );
    },
    [addLog, clearAllTimeouts, setupChapterBoard]
  );

  // --- Bomb Explosion Handler (called from timer callback) ---
  const handleBombExplosion = useCallback(() => {
    setActiveBomb((bomb) => {
      if (!bomb) return null;
      const centerIdx = Math.floor(grid.length / 2);

      setGrid((prevGrid) => {
        const next = prevGrid.map((r) => [...r]);
        for (
          let r = Math.max(0, bomb.r - 1);
          r <= Math.min(next.length - 1, bomb.r + 1);
          r++
        ) {
          for (
            let c = Math.max(0, bomb.c - 1);
            c <= Math.min(next[0].length - 1, bomb.c + 1);
            c++
          ) {
            const isBoss =
              (r === centerIdx - 1 && c === centerIdx) ||
              (r === centerIdx && Math.abs(c - centerIdx) <= 1) ||
              (r === centerIdx + 1 && c === centerIdx);
            if (!isBoss && !rockCells.has(coordKey(r, c))) {
              next[r][c] = "";
            }
          }
        }
        return next;
      });

      setCellOwners((prev) => {
        const next = { ...prev };
        for (let r = bomb.r - 1; r <= bomb.r + 1; r++) {
          for (let c = bomb.c - 1; c <= bomb.c + 1; c++) {
            delete next[coordKey(r, c)];
          }
        }
        return next;
      });

      addLog(
        `💥 時空炸彈於 ${formatCoordLabel(bomb.r, bomb.c)} 引爆！周圍 3×3 蒸發，生命 -1！`,
        "error"
      );
      return null;
    });

    bombSecondsRef.current = 0;
    playDamageSound();
    triggerBoardShake();

    setHp((prev) => {
      const next = Math.max(0, prev - 1);
      if (next <= 0) {
        recordHighScoreIfNeeded("dungeon", scores.p1, scores.p2, chapter);
        setGameState("gameover");
        addLog("💀 生命值歸零，地牢冒險結束！", "error");
      } else {
        showToast("💥 時空炸彈引爆！HP -1", "error");
      }
      return next;
    });
  }, [
    addLog,
    chapter,
    grid.length,
    recordHighScoreIfNeeded,
    rockCells,
    scores.p1,
    scores.p2,
    showToast,
    triggerBoardShake,
  ]);

  // --- Challenge / Battle Timer Effect ---
  useEffect(() => {
    if (gameState !== "playing") return;
    if (gameMode !== "challenge" && gameMode !== "battle") return;
    if (isAnyModalOpen) return;

    const interval = setInterval(() => {
      const next = timeLeftRef.current - 1;
      timeLeftRef.current = next;

      if (next <= 0) {
        if (gameMode === "challenge") {
          setTimeLeft(0);
          recordHighScoreIfNeeded("challenge", scores.p1, scores.p2, chapter);
          setGameState("gameover");
          addLog("⏱️ 時間到！積分挑戰結束。", "system");
        } else {
          // Battle turn timeout
          playDamageSound();
          triggerBoardShake();
          const timedOutPlayer = currentPlayer;
          const nextPlayer: 1 | 2 = timedOutPlayer === 1 ? 2 : 1;
          const updatedLives = {
            p1: timedOutPlayer === 1 ? lives.p1 - 1 : lives.p1,
            p2: timedOutPlayer === 2 ? lives.p2 - 1 : lives.p2,
          };
          setLives(updatedLives);
          addLog(
            `⏱️ ${timedOutPlayer === 1 ? "🔵 P1" : "🩷 P2"} 回合逾時，扣除 1 點生命並換人！`,
            "error"
          );

          if (updatedLives.p1 <= 0 || updatedLives.p2 <= 0) {
            setTimeLeft(0);
            recordHighScoreIfNeeded("battle", scores.p1, scores.p2, chapter);
            setGameState("gameover");
          } else {
            showToast(
              `${timedOutPlayer === 1 ? "🔵 P1" : "🩷 P2"} 超時 -1 命，輪到 ${
                nextPlayer === 1 ? "🔵 P1" : "🩷 P2"
              }`,
              "warning"
            );
            setCurrentPlayer(nextPlayer);
            timeLeftRef.current = BATTLE_TURN_TIME;
            setTimeLeft(BATTLE_TURN_TIME);
          }
        }
      } else {
        setTimeLeft(next);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [
    addLog,
    chapter,
    currentPlayer,
    gameMode,
    gameState,
    isAnyModalOpen,
    lives.p1,
    lives.p2,
    recordHighScoreIfNeeded,
    scores.p1,
    scores.p2,
    showToast,
    triggerBoardShake,
  ]);

  // --- Dungeon Hourglass Bomb Timer Effect ---
  const hasActiveBomb = Boolean(activeBomb);
  useEffect(() => {
    if (gameState !== "playing" || gameMode !== "dungeon" || !bossActive || !hasActiveBomb) {
      return;
    }
    if (isAnyModalOpen) return;

    const interval = setInterval(() => {
      const next = bombSecondsRef.current - 1;
      bombSecondsRef.current = next;

      if (next <= 0) {
        handleBombExplosion();
      } else {
        setActiveBomb((prev) => (prev ? { ...prev, timeLeft: next } : null));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [bossActive, gameMode, gameState, handleBombExplosion, hasActiveBomb, isAnyModalOpen]);

  // --- Used words Set for duplicate prevention ---
  const usedWords = useMemo(() => {
    const set = new Set<string>();
    const items =
      gameMode === "dungeon"
        ? history.filter((h) => h.chapter === chapter)
        : history;
    for (const h of items) {
      set.add(h.word);
      if (h.dictKey) set.add(h.dictKey);
    }
    return set;
  }, [chapter, gameMode, history]);

  // --- Real-time Preview Calculation ---
  const preview = useMemo(() => {
    if (!selectedCell || !inputWord.trim() || gameState !== "playing") return null;
    return evaluatePlacement({
      selectedCell,
      rawWord: inputWord,
      direction,
      grid,
      charMap,
      idiomsWords,
      loadingDict,
      usedWords,
      gameMode,
      currentPlayer,
      cellOwners,
      nutrients,
      rockCells,
      inkCells,
      bossActive,
      bossType: chapterConfig.bossType,
      bossCells,
      activeBomb,
      pythonNextMove,
      relics,
      hp,
      maxHp,
    });
  }, [
    activeBomb,
    bossActive,
    bossCells,
    cellOwners,
    chapterConfig.bossType,
    charMap,
    currentPlayer,
    direction,
    gameMode,
    gameState,
    grid,
    hp,
    idiomsWords,
    inkCells,
    inputWord,
    loadingDict,
    maxHp,
    nutrients,
    pythonNextMove,
    relics,
    rockCells,
    selectedCell,
    usedWords,
  ]);

  // --- Selected Cell Info ---
  const selectedCellChar = useMemo(() => {
    if (!selectedCell) return "";
    const k = coordKey(selectedCell.row, selectedCell.col);
    if (
      rockCells.has(k) ||
      (inkCells[k] ?? 0) > 0 ||
      bossCells.some((b) => b.r === selectedCell.row && b.c === selectedCell.col)
    ) {
      return "";
    }
    return grid[selectedCell.row]?.[selectedCell.col] ?? "";
  }, [bossCells, grid, inkCells, rockCells, selectedCell]);

  const charIdiomCount = useMemo(() => {
    if (!selectedCellChar) return 0;
    return charIndex.get(selectedCellChar)?.length ?? 0;
  }, [charIndex, selectedCellChar]);

  const selectedCellIdioms = useMemo(() => {
    if (!selectedCell) return [];
    const { row, col } = selectedCell;
    return history.filter((item) => doesIdiomCoverCell(item, row, col));
  }, [history, selectedCell]);

  // --- Helper: Pick 3 Available Relics ---
  const offerRelicSelection = useCallback((ownedRelics: RelicId[]) => {
    const counts = new Map<RelicId, number>();
    for (const r of ownedRelics) {
      counts.set(r, (counts.get(r) ?? 0) + 1);
    }

    const available = ALL_RELIC_IDS.filter((id) => {
      const def = RELIC_CATALOG[id];
      const count = counts.get(id) ?? 0;
      if (!def.stackable) return count === 0;
      return count < (def.maxStacks ?? 99);
    });

    if (available.length === 0) return false;
    const shuffled = [...available].sort(() => Math.random() - 0.5);
    setRelicChoices(shuffled.slice(0, 3));
    return true;
  }, []);

  // --- Select Relic Effect ---
  const handleSelectRelicChoice = (relicId: RelicId) => {
    const def = RELIC_CATALOG[relicId];
    const nextRelics = [...relics, relicId];
    setRelics(nextRelics);
    setRelicChoices(null);

    if (relicId === "membrane") {
      const nextMax = Math.min(DUNGEON_MAX_CAP_HP, maxHp + 1);
      setMaxHp(nextMax);
      setHp((prev) => Math.min(nextMax, prev + 2));
    } else if (relicId === "radar") {
      const nextMaxH = maxHints + 2;
      setMaxHints(nextMaxH);
      setHintsCount((prev) => prev + 2);
    }

    addLog(`🧬 獲得遺物【${def.title}】：${def.desc}`, "success");
    showToast(`🧬 獲得遺物：${def.title}`, "success");
  };

  // --- Spawn Hourglass Bomb Helper ---
  const trySpawnTimeBomb = useCallback(
    (currentGrid: string[][], currentBossCells: GridCoord[]) => {
      const size = currentGrid.length;
      const bossKeySet = new Set(currentBossCells.map((b) => coordKey(b.r, b.c)));
      const candidates: Array<{ r: number; c: number; char: string }> = [];

      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const ch = currentGrid[r][c];
          const k = coordKey(r, c);
          if (ch !== "" && !bossKeySet.has(k) && !rockCells.has(k)) {
            candidates.push({ r, c, char: ch });
          }
        }
      }

      if (candidates.length === 0) return;

      const shuffled = [...candidates].sort(() => Math.random() - 0.5);
      const chosen =
        shuffled.find((cell) => (charIndex.get(cell.char)?.length ?? 0) >= 5) ||
        shuffled[0];

      bombSecondsRef.current = BOMB_COUNTDOWN_SECONDS;
      setActiveBomb({
        r: chosen.r,
        c: chosen.c,
        timeLeft: BOMB_COUNTDOWN_SECONDS,
        char: chosen.char,
      });
      addLog(
        `⏳ 【沙漏文曲星】在 ${formatCoordLabel(chosen.r, chosen.c)}「${chosen.char}」放置時空炸彈！請於 ${BOMB_COUNTDOWN_SECONDS} 秒內以成語穿過拆彈！`,
        "error"
      );
      showToast(
        `⏳ 炸彈鎖定 ${formatCoordLabel(chosen.r, chosen.c)}「${chosen.char}」！`,
        "warning"
      );
    },
    [addLog, charIndex, rockCells, showToast]
  );

  // --- Place Idiom Action ---
  const handlePlaceIdiom = () => {
    if (gameState !== "playing" || !selectedCell || !preview || !preview.isValid) {
      return;
    }

    const {
      alignedStart,
      normalizedWord,
      matchedDictKey,
      estimatedScore,
      comboMultiplier,
    } = preview;
    const coords = getCoordinatesForWord(
      alignedStart.row,
      alignedStart.col,
      normalizedWord.length,
      direction
    );

    const newGrid = grid.map((r) => [...r]);
    const newOwners = { ...cellOwners };
    const newRocks = new Set(rockCells);
    const newInk: Record<string, number> = {};

    // Age existing ink by 1 turn before new python tail ink is added
    for (const [k, turns] of Object.entries(inkCells)) {
      if (turns > 1) newInk[k] = turns - 1;
    }

    coords.forEach((co, idx) => {
      newGrid[co.r][co.c] = normalizedWord[idx];
      newOwners[coordKey(co.r, co.c)] = currentPlayer;
    });

    // Consume nutrients covered by this placement
    const coordKeySet = new Set(coords.map((co) => coordKey(co.r, co.c)));
    const remainingNutrients = nutrients.filter(
      (n) => !coordKeySet.has(coordKey(n.r, n.c))
    );

    // Relic: Autophagy clears 1 obstacle when combo >= 2
    if (gameMode === "dungeon" && comboMultiplier >= 2 && relics.includes("autophagy")) {
      const rockKeys = Array.from(newRocks);
      const inkKeys = Object.keys(newInk);
      if (rockKeys.length > 0) {
        const targetK = rockKeys[Math.floor(Math.random() * rockKeys.length)];
        newRocks.delete(targetK);
        const [rr, cc] = targetK.split(",").map(Number);
        newGrid[rr][cc] = "";
        addLog(
          `🦠 【細胞自噬】淨化了 ${formatCoordLabel(rr, cc)} 的阻擋格（+60 分）！`,
          "success"
        );
      } else if (inkKeys.length > 0) {
        const targetK = inkKeys[Math.floor(Math.random() * inkKeys.length)];
        delete newInk[targetK];
        const [ir, ic] = targetK.split(",").map(Number);
        addLog(
          `🦠 【細胞自噬】淨化了 ${formatCoordLabel(ir, ic)} 的墨跡（+60 分）！`,
          "success"
        );
      }
    }

    // Apply HP healing in dungeon
    let updatedHp = hp;
    if (gameMode === "dungeon" && preview.healBonus > 0) {
      updatedHp = Math.min(maxHp, hp + preview.healBonus);
      if (updatedHp > hp) {
        setHp(updatedHp);
      }
    }

    // Create history record (include current chapter for dungeon)
    const newEntry: PlacedIdiom = {
      id: `${Date.now()}-${Math.random()}`,
      word: normalizedWord,
      dictKey: matchedDictKey,
      row: alignedStart.row,
      col: alignedStart.col,
      direction,
      player: currentPlayer,
      score: estimatedScore,
      combo: comboMultiplier,
      chapter: gameMode === "dungeon" ? chapter : undefined,
    };
    const nextHistory = [newEntry, ...history];
    setHistory(nextHistory);

    // Update Scores
    const nextP1Score =
      gameMode === "battle" && currentPlayer === 2
        ? scores.p1
        : scores.p1 + estimatedScore;
    const nextP2Score =
      gameMode === "battle" && currentPlayer === 2
        ? scores.p2 + estimatedScore
        : scores.p2;
    setScores({ p1: nextP1Score, p2: nextP2Score });

    // Placement flash effect
    setLastPlacedCells(coordKeySet);
    registerTimeout(() => setLastPlacedCells(new Set()), 450);

    // Sound & Log
    if (bossActive && preview.willHitBoss) {
      playBossHitSound(preview.willDefuseBomb || preview.willInterceptPython);
    } else {
      playPlaceSound(comboMultiplier);
    }

    const playerName =
      gameMode === "battle" ? (currentPlayer === 1 ? "🔵 P1" : "🩷 P2") : "玩家";
    addLog(
      `${playerName}放置「${normalizedWord}」於 ${formatCoordLabel(
        alignedStart.row,
        alignedStart.col
      )}（${DIRECTION_META[direction].arrow}）${
        comboMultiplier > 1 ? ` Combo ×${comboMultiplier}` : ""
      } +${estimatedScore} 分`,
      currentPlayer === 1 ? "p1" : "p2"
    );

    // Challenge Time Bonus (capped cleanly)
    if (gameMode === "challenge") {
      const totalAdd = CHALLENGE_PLACE_BONUS_TIME + preview.timeBonus;
      const nextTime = Math.min(CHALLENGE_TIME_CAP, timeLeftRef.current + totalAdd);
      timeLeftRef.current = nextTime;
      setTimeLeft(nextTime);
      setLastTimeBonus(totalAdd);
      setTimerBonusTrigger((n) => n + 1);
    }

    // Battle Turn Switch
    if (gameMode === "battle") {
      const nextP: 1 | 2 = currentPlayer === 1 ? 2 : 1;
      setCurrentPlayer(nextP);
      timeLeftRef.current = BATTLE_TURN_TIME;
      setTimeLeft(BATTLE_TURN_TIME);
    }

    // Clear input and select end or keep selection uncluttered
    setInputWord("");
    setSelectedCell(null);

    // --- Non-Dungeon Finish ---
    if (gameMode !== "dungeon") {
      const nextNutrients = spawnNutrients(
        NUTRIENT_TARGET_COUNT,
        newGrid,
        remainingNutrients,
        newRocks,
        newInk,
        new Set(),
        { isChallenge: gameMode === "challenge", allowHeal: false }
      );
      setGrid(newGrid);
      setCellOwners(newOwners);
      setRockCells(newRocks);
      setInkCells(newInk);
      setNutrients(nextNutrients);
      if (comboMultiplier >= 2) {
        showToast(`🔥 Combo ×${comboMultiplier}！+${estimatedScore} 分`, "success");
      }
      return;
    }

    // --- Dungeon Boss Active Logic ---
    if (bossActive) {
      let currentBossCells = [...bossCells];

      if (preview.willDefuseBomb) {
        setActiveBomb(null);
        bombSecondsRef.current = 0;
        showToast(`⏳ 拆彈爆擊！BOSS -${preview.estimatedBossDamage} HP`, "success");
      }

      const nextBossHp = Math.max(0, bossHp - preview.estimatedBossDamage);
      if (preview.estimatedBossDamage > 0) {
        setBossHp(nextBossHp);
        triggerBoardShake();
        addLog(
          `⚔️ 對【${chapterConfig.bossName}】造成 ${preview.estimatedBossDamage} 點傷害！（剩餘 ${nextBossHp} HP）`,
          "success"
        );
      }

      if (nextBossHp <= 0) {
        // Boss Defeated!
        playVictorySound();
        setBossActive(false);
        setActiveBomb(null);
        bombSecondsRef.current = 0;
        setPythonNextMove(null);
        setPythonStunned(false);
        setGrid(newGrid);
        setCellOwners(newOwners);
        setRockCells(newRocks);
        setInkCells(newInk);
        setNutrients(
          spawnNutrients(
            NUTRIENT_TARGET_COUNT,
            newGrid,
            remainingNutrients,
            newRocks,
            newInk,
            new Set(),
            { isChallenge: false, allowHeal: updatedHp < maxHp }
          )
        );
        recordHighScoreIfNeeded("dungeon", nextP1Score, nextP2Score, chapter);
        setClearedChapter(chapter);
        setShowChapterClearModal(true);
        addLog(`🏆 成功擊敗 ${chapterConfig.bossName}！`, "success");
        return;
      }

      // Boss Counter-Attack (Boss survived)
      if (chapterConfig.bossType === "slime") {
        const bossKeySet = new Set(currentBossCells.map((b) => coordKey(b.r, b.c)));
        const emptySpots: GridCoord[] = [];
        for (let r = 0; r < newGrid.length; r++) {
          for (let c = 0; c < newGrid[0].length; c++) {
            const k = coordKey(r, c);
            if (newGrid[r][c] === "" && !bossKeySet.has(k) && !newRocks.has(k)) {
              emptySpots.push({ r, c });
            }
          }
        }
        if (emptySpots.length > 0) {
          const spot = emptySpots[Math.floor(Math.random() * emptySpots.length)];
          const particle =
            SLIME_PARTICLES[Math.floor(Math.random() * SLIME_PARTICLES.length)];
          newGrid[spot.r][spot.c] = particle;
          newRocks.add(coordKey(spot.r, spot.c));
          addLog(
            `👾 【贅字史萊姆】在 ${formatCoordLabel(spot.r, spot.c)} 噴灑了贅字「${particle}」！`,
            "error"
          );
        }
      } else if (chapterConfig.bossType === "hourglass") {
        if (!activeBomb && !preview.willDefuseBomb) {
          const nextCounter = bombTurnCounter + 1;
          if (nextCounter >= BOMB_SPAWN_INTERVAL_TURNS) {
            setBombTurnCounter(0);
            trySpawnTimeBomb(newGrid, currentBossCells);
          } else {
            setBombTurnCounter(nextCounter);
          }
        }
      } else if (chapterConfig.bossType === "python") {
        if (preview.willInterceptPython) {
          setPythonStunned(true);
          showToast("🎯 攔截成功！巨蟒暈眩 1 回合！", "success");
          addLog("🎯 成功攔截【竹簡巨蟒】，使其暈眩停頓 1 回合！", "success");
          setPythonNextMove(
            computePythonNextMove(pythonBody, newGrid, newRocks, newInk)
          );
        } else if (pythonStunned) {
          setPythonStunned(false);
          addLog("💫 【竹簡巨蟒】從暈眩中恢復，下回合將繼續移動。", "info");
        } else if (pythonNextMove) {
          const newHead = pythonNextMove;
          const devouredPlayerCell = newGrid[newHead.r][newHead.c] !== "";
          const nextBody = devouredPlayerCell
            ? [newHead, ...pythonBody]
            : [newHead, ...pythonBody.slice(0, -1)];

          if (!devouredPlayerCell) {
            const oldTail = pythonBody[pythonBody.length - 1];
            if (oldTail) {
              newGrid[oldTail.r][oldTail.c] = "";
              newInk[coordKey(oldTail.r, oldTail.c)] = 2;
            }
          }

          nextBody.forEach((seg, idx) => {
            newGrid[seg.r][seg.c] = PYTHON_BODY_CHARS[idx] || "贅";
            delete newOwners[coordKey(seg.r, seg.c)];
          });

          currentBossCells = nextBody;
          setPythonBody(nextBody);
          setPythonNextMove(
            computePythonNextMove(nextBody, newGrid, newRocks, newInk)
          );

          if (devouredPlayerCell) {
            playDamageSound();
            triggerBoardShake();
            const afterHp = Math.max(0, updatedHp - 1);
            updatedHp = afterHp;
            setHp(afterHp);
            addLog(
              `🐍 【竹簡巨蟒】吞噬了 ${formatCoordLabel(
                newHead.r,
                newHead.c
              )} 的漢字並變長！生命 -1`,
              "error"
            );
            if (afterHp <= 0) {
              setGrid(newGrid);
              setCellOwners(newOwners);
              setRockCells(newRocks);
              setInkCells(newInk);
              recordHighScoreIfNeeded("dungeon", nextP1Score, nextP2Score, chapter);
              setGameState("gameover");
              addLog("💀 生命值歸零，地牢冒險失敗！", "error");
              return;
            }
            showToast("🐍 被巨蟒吞噬文字！HP -1", "error");
          } else {
            addLog("🐍 【竹簡巨蟒】向前游動並在尾部留下 2 回合墨跡。", "info");
          }
        }
      }

      const finalBossKeySet = new Set(currentBossCells.map((b) => coordKey(b.r, b.c)));
      const nextNutrients = spawnNutrients(
        NUTRIENT_TARGET_COUNT,
        newGrid,
        remainingNutrients,
        newRocks,
        newInk,
        finalBossKeySet,
        { isChallenge: false, allowHeal: updatedHp < maxHp }
      );
      setGrid(newGrid);
      setCellOwners(newOwners);
      setRockCells(newRocks);
      setInkCells(newInk);
      setNutrients(nextNutrients);
      return;
    }

    // --- Dungeon Exploration Phase (not yet Boss) ---
    const nextChapterScore = chapterScore + estimatedScore;
    setChapterScore(nextChapterScore);

    if (nextChapterScore >= chapterConfig.targetScore) {
      // Spawn Chapter Boss!
      const currentChapterHistory = nextHistory.filter((h) => h.chapter === chapter);
      const cleaned = cleanBoardForBoss(
        currentChapterHistory,
        chapterConfig.bossType,
        chapterConfig.gridSize,
        newRocks,
        chapter
      );
      const otherChaptersHistory = nextHistory.filter((h) => h.chapter !== chapter);
      setHistory([...cleaned.keptHistory, ...otherChaptersHistory]);

      setGrid(cleaned.grid);
      setCellOwners(cleaned.cellOwners);
      setRockCells(cleaned.cleanedRocks);
      setInkCells({});
      setPythonBody(cleaned.pythonBody);
      setPythonStunned(false);
      setBombTurnCounter(0);
      setActiveBomb(null);
      bombSecondsRef.current = 0;

      if (chapterConfig.bossType === "python") {
        setPythonNextMove(
          computePythonNextMove(
            cleaned.pythonBody,
            cleaned.grid,
            cleaned.cleanedRocks,
            {}
          )
        );
      } else {
        setPythonNextMove(null);
      }

      const bossKeySet = new Set(cleaned.bossCells.map((b) => coordKey(b.r, b.c)));
      setNutrients(
        spawnNutrients(
          NUTRIENT_TARGET_COUNT,
          cleaned.grid,
          [],
          cleaned.cleanedRocks,
          {},
          bossKeySet,
          { isChallenge: false, allowHeal: updatedHp < maxHp }
        )
      );

      setBossActive(true);
      setBossHp(chapterConfig.bossMaxHp);
      setBossMaxHp(chapterConfig.bossMaxHp);
      setShowBossTutorial(true);
      addLog(
        `⚠️ ${chapterConfig.bossIcon} 【${chapterConfig.bossName}】降臨！已清理盤面並保留安全成語。`,
        "error"
      );
      return;
    }

    // Normal exploration board update
    setGrid(newGrid);
    setCellOwners(newOwners);
    setRockCells(newRocks);
    setInkCells(newInk);
    setNutrients(
      spawnNutrients(
        NUTRIENT_TARGET_COUNT,
        newGrid,
        remainingNutrients,
        newRocks,
        newInk,
        new Set(),
        { isChallenge: false, allowHeal: updatedHp < maxHp }
      )
    );

    if (
      !relicMilestoneTriggered &&
      nextChapterScore >= chapterConfig.relicCheckpointScore
    ) {
      setRelicMilestoneTriggered(true);
      offerRelicSelection(relics);
    } else if (comboMultiplier >= 2) {
      showToast(`🔥 Combo ×${comboMultiplier}！+${estimatedScore} 分`, "success");
    }
  };

  // --- Smart Hint Handler ---
  const handleGetHint = () => {
    if (gameState !== "playing" || loadingDict) return;

    if (gameMode === "dungeon" && hintsCount <= 0) {
      showToast("提示次數已用盡", "warning");
      return;
    }
    if (gameMode === "challenge" && scores.p1 < CHALLENGE_HINT_COST) {
      showToast(`積分不足 ${CHALLENGE_HINT_COST} 分`, "warning");
      return;
    }

    const executeHint = () => {
      const suggestion = findSmartHint({
        grid,
        charIndex,
        preferredWords,
        usedWords,
        rockCells,
        inkCells,
        bossActive,
        bossType: chapterConfig.bossType,
        bossCells,
        activeBomb,
        pythonNextMove,
        selectedCell,
      });

      if (!suggestion) {
        showToast("目前盤面暫無可用的接龍路徑", "error");
        return;
      }

      if (gameMode === "dungeon") {
        setHintsCount((prev) => prev - 1);
      } else if (gameMode === "challenge") {
        setScores((prev) => ({
          ...prev,
          p1: Math.max(0, prev.p1 - CHALLENGE_HINT_COST),
        }));
      } else if (gameMode === "battle") {
        playDamageSound();
        triggerBoardShake();
        const nextLives = {
          p1: currentPlayer === 1 ? lives.p1 - 1 : lives.p1,
          p2: currentPlayer === 2 ? lives.p2 - 1 : lives.p2,
        };
        setLives(nextLives);
        if (nextLives.p1 <= 0 || nextLives.p2 <= 0) {
          recordHighScoreIfNeeded("battle", scores.p1, scores.p2, chapter);
          setGameState("gameover");
          return;
        }
      }

      setSelectedCell(suggestion.start);
      setDirection(suggestion.direction);
      setInputWord(suggestion.word);
      showToast(`💡 ${suggestion.reason}：「${suggestion.word}」`, "info");
      addLog(
        `💡 智慧提示（${suggestion.reason}）：${formatCoordLabel(
          suggestion.start.row,
          suggestion.start.col
        )}（${DIRECTION_META[suggestion.direction].arrow}）「${suggestion.word}」`,
        "system"
      );
      if (desktopInputRef.current?.offsetParent !== null) {
        desktopInputRef.current?.focus();
      }
    };

    if (gameMode === "battle") {
      setConfirmState({
        title: "使用提示確認",
        message: "雙人對決中使用提示將扣除 1 點生命值，確定要使用嗎？",
        confirmLabel: "扣除 1 命並提示",
        danger: true,
        onConfirm: executeHint,
      });
      return;
    }

    executeHint();
  };

  // --- Board Cell Click Handler ---
  const handleCellClick = (row: number, col: number) => {
    if (gameState !== "playing") return;
    const k = coordKey(row, col);
    if (
      rockCells.has(k) ||
      (gameMode === "dungeon" && (inkCells[k] ?? 0) > 0) ||
      (bossActive && bossCells.some((b) => b.r === row && b.c === col))
    ) {
      return;
    }

    if (selectedCell && selectedCell.row === row && selectedCell.col === col) {
      setDirection((prev) => cycleDirection(prev));
    } else {
      setSelectedCell({ row, col });
      if (grid[row][col] !== "") {
        const preferred = inferPreferredDirection(row, col, history, direction);
        setDirection(preferred);
        if (!inputWord.trim()) {
          setActiveInspectorTab("details");
        }
      }
    }

    if (desktopInputRef.current?.offsetParent !== null) {
      desktopInputRef.current?.focus();
    }
  };

  // --- Pass / Give Up / Restart / Menu ---
  const handlePassTurn = () => {
    if (gameMode !== "battle" || gameState !== "playing") return;
    setConfirmState({
      title: "棄權換人",
      message: "棄權將扣除 1 點生命值並輪到對手行動，確定棄權嗎？",
      confirmLabel: "確定棄權",
      danger: true,
      onConfirm: () => {
        playDamageSound();
        triggerBoardShake();
        const nextLives = {
          p1: currentPlayer === 1 ? lives.p1 - 1 : lives.p1,
          p2: currentPlayer === 2 ? lives.p2 - 1 : lives.p2,
        };
        setLives(nextLives);
        addLog(
          `⏭️ ${currentPlayer === 1 ? "🔵 P1" : "🩷 P2"} 選擇棄權，扣除 1 命並換人。`,
          "error"
        );
        if (nextLives.p1 <= 0 || nextLives.p2 <= 0) {
          recordHighScoreIfNeeded("battle", scores.p1, scores.p2, chapter);
          setGameState("gameover");
        } else {
          setCurrentPlayer(currentPlayer === 1 ? 2 : 1);
          timeLeftRef.current = BATTLE_TURN_TIME;
          setTimeLeft(BATTLE_TURN_TIME);
        }
      },
    });
  };

  const handleGiveUp = () => {
    setConfirmState({
      title: gameMode === "battle" ? "確定認輸？" : "結束並結算本局？",
      message:
        gameMode === "battle"
          ? "認輸後將直接判定對手獲勝。"
          : "結束後將結算目前積分並保存紀錄。",
      confirmLabel: gameMode === "battle" ? "確定認輸" : "結束結算",
      danger: true,
      onConfirm: () => {
        if (gameMode === "battle") {
          setWinnerOverride(currentPlayer === 1 ? 2 : 1);
        }
        recordHighScoreIfNeeded(gameMode, scores.p1, scores.p2, chapter);
        setGameState("gameover");
      },
    });
  };

  const handleRestartConfirm = () => {
    setConfirmState({
      title: "重新開始本局？",
      message: "將清除目前棋盤與進度並重新開局。",
      confirmLabel: "重新開始",
      danger: true,
      onConfirm: () => handleStartGame(gameMode),
    });
  };

  const handleReturnMenuConfirm = () => {
    if (gameState === "playing" && history.length > 1) {
      setConfirmState({
        title: "返回模式選單？",
        message: "返回選單將離開目前的對局進度。",
        confirmLabel: "返回選單",
        onConfirm: () => {
          clearAllTimeouts();
          setGameState("idle");
        },
      });
      return;
    }
    clearAllTimeouts();
    setGameState("idle");
  };

  const handleAdvanceChapter = (targetChapter: number) => {
    setShowChapterClearModal(false);
    setupChapterBoard(
      targetChapter,
      maxHp,
      maxHp,
      maxHints,
      maxHints,
      history
    );
    offerRelicSelection(relics);
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  return (
    <div className="flex-1 w-full min-h-dvh flex flex-col">
      {gameState === "idle" ? (
        <ModeSelectScreen highScores={highScores} onStartMode={handleStartGame} />
      ) : (
        <>
          <GameHeader
            gameMode={gameMode}
            chapterConfig={chapterConfig}
            chapterScore={chapterScore}
            bossActive={bossActive}
            bossHp={bossHp}
            bossMaxHp={bossMaxHp}
            hp={hp}
            maxHp={maxHp}
            hintsCount={hintsCount}
            scores={scores}
            lives={lives}
            currentPlayer={currentPlayer}
            timeLeft={timeLeft}
            lastTimeBonus={lastTimeBonus}
            timerBonusTrigger={timerBonusTrigger}
            historyCount={history.length}
            hasSelectedIdiomDetails={selectedCellIdioms.length > 0}
            muted={muted}
            onToggleMute={handleToggleMute}
            onReturnMenu={handleReturnMenuConfirm}
            onOpenRules={() => setShowRulesModal(true)}
            onRestart={handleRestartConfirm}
            onOpenMobileInspector={() => setShowMobileInspector(true)}
            onOpenMobileMenu={() => setShowMobileMenu(true)}
          />

          <main className="w-full max-w-6xl mx-auto px-1 sm:px-6 pt-2 sm:pt-5 pb-32 lg:pb-8 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7">
              <GameBoard
                grid={grid}
                gameMode={gameMode}
                gameState={gameState}
                selectedCell={selectedCell}
                direction={direction}
                preview={preview}
                cellOwners={cellOwners}
                lastPlacedCells={lastPlacedCells}
                nutrients={nutrients}
                rockCells={rockCells}
                inkCells={inkCells}
                bossActive={bossActive}
                chapterConfig={chapterConfig}
                bossHp={bossHp}
                bossMaxHp={bossMaxHp}
                bossCells={bossCells}
                bossAttackZone={bossAttackZone}
                activeBomb={activeBomb}
                pythonNextMove={pythonNextMove}
                pythonStunned={pythonStunned}
                relics={relics}
                toast={toast}
                boardShake={boardShake}
                onCellClick={handleCellClick}
                onOpenBossGuide={() => setShowBossTutorial(true)}
                onSelectRelic={(def) => setSelectedRelicInfo(def)}
              />
            </div>

            <div className="lg:col-span-5">
              <ControlDock
                gameMode={gameMode}
                gameState={gameState}
                selectedCell={selectedCell}
                direction={direction}
                selectedCellChar={selectedCellChar}
                charIdiomCount={charIdiomCount}
                inputWord={inputWord}
                preview={preview}
                loadingDict={loadingDict}
                hintsCount={hintsCount}
                scores={scores}
                lives={lives}
                currentPlayer={currentPlayer}
                relics={relics}
                selectedCellIdioms={selectedCellIdioms}
                history={history}
                logs={logs}
                idiomsDetails={idiomsDetails}
                activeInspectorTab={activeInspectorTab}
                inputRef={desktopInputRef}
                onInputChange={setInputWord}
                onDirectionChange={setDirection}
                onPlaceIdiom={handlePlaceIdiom}
                onGetHint={handleGetHint}
                onPassTurn={handlePassTurn}
                onGiveUp={handleGiveUp}
                onSelectRelic={(def) => setSelectedRelicInfo(def)}
                onSelectHistoryIdiom={(item) => {
                  setSelectedCell({ row: item.row, col: item.col });
                  setActiveInspectorTab("details");
                }}
                onTabChange={setActiveInspectorTab}
              />
            </div>
          </main>

          <MobileBottomBar
            gameMode={gameMode}
            gameState={gameState}
            selectedCell={selectedCell}
            direction={direction}
            selectedCellChar={selectedCellChar}
            charIdiomCount={charIdiomCount}
            selectedCellIdioms={selectedCellIdioms}
            inputWord={inputWord}
            preview={preview}
            loadingDict={loadingDict}
            hintsCount={hintsCount}
            scores={scores}
            lives={lives}
            currentPlayer={currentPlayer}
            inputRef={mobileInputRef}
            onInputChange={setInputWord}
            onDirectionChange={setDirection}
            onPlaceIdiom={handlePlaceIdiom}
            onGetHint={handleGetHint}
            onOpenMobileInspector={() => {
              setActiveInspectorTab("details");
              setShowMobileInspector(true);
            }}
          />
        </>
      )}

      <GameModals
        gameMode={gameMode}
        showRulesModal={showRulesModal}
        onCloseRules={() => setShowRulesModal(false)}
        showBossTutorial={showBossTutorial}
        onCloseBossTutorial={() => setShowBossTutorial(false)}
        chapterConfig={chapterConfig}
        relicChoices={relicChoices}
        onSelectRelicChoice={handleSelectRelicChoice}
        selectedRelicInfo={selectedRelicInfo}
        onCloseRelicInfo={() => setSelectedRelicInfo(null)}
        confirmState={confirmState}
        onCloseConfirm={() => setConfirmState(null)}
        showChapterClearModal={showChapterClearModal}
        clearedChapter={clearedChapter}
        onContinueNextChapter={() => handleAdvanceChapter(clearedChapter + 1)}
        onEnterEndlessMode={() => handleAdvanceChapter(4)}
        onReturnMenuFromVictory={() => {
          setShowChapterClearModal(false);
          clearAllTimeouts();
          setGameState("idle");
        }}
        showGameOverModal={gameState === "gameover"}
        scores={scores}
        lives={lives}
        hp={hp}
        winnerOverride={winnerOverride}
        historyCount={history.length}
        isNewHighScore={isNewHighScore}
        onRestartMode={() => handleStartGame(gameMode)}
        onReturnMenu={() => {
          clearAllTimeouts();
          setGameState("idle");
        }}
        showMobileInspector={showMobileInspector}
        onCloseMobileInspector={() => setShowMobileInspector(false)}
        showMobileMenu={showMobileMenu}
        onCloseMobileMenu={() => setShowMobileMenu(false)}
        relics={relics}
        selectedCellIdioms={selectedCellIdioms}
        history={history}
        logs={logs}
        idiomsDetails={idiomsDetails}
        activeInspectorTab={activeInspectorTab}
        onInspectorTabChange={setActiveInspectorTab}
        onSelectHistoryIdiom={(item) => {
          setSelectedCell({ row: item.row, col: item.col });
          setActiveInspectorTab("details");
        }}
        onSelectRelic={(def) => setSelectedRelicInfo(def)}
        muted={muted}
        onToggleMute={handleToggleMute}
        onOpenRulesFromMenu={() => setShowRulesModal(true)}
        onPassTurnFromMenu={handlePassTurn}
        onGiveUpFromMenu={handleGiveUp}
        onRestartFromMenu={handleRestartConfirm}
      />
    </div>
  );
}

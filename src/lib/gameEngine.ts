import {
  COL_LABELS,
  COLOR_CHARS,
  PYTHON_BODY_CHARS,
  STARTING_IDIOMS,
} from "@/lib/gameConfig";
import type {
  ActiveBomb,
  BossType,
  Direction,
  GameMode,
  GridCoord,
  Nutrient,
  PlacedIdiom,
  PreviewCell,
  PreviewResult,
  RelicId,
  SelectedCell,
} from "@/types/game";

export function coordKey(r: number, c: number): string {
  return `${r},${c}`;
}

export function formatCoordLabel(r: number, c: number): string {
  const colLabel = COL_LABELS[c] ?? `?`;
  return `${colLabel}${r + 1}`;
}

export function convertToTraditional(
  str: string,
  charMap: Record<string, string>
): string {
  if (!str) return "";
  let out = "";
  for (const ch of str) {
    out += charMap[ch] || ch;
  }
  return out;
}

export function createEmptyGrid(size: number): string[][] {
  return Array.from({ length: size }, () => Array(size).fill(""));
}

export function isGridEmpty(grid: string[][]): boolean {
  return grid.every((row) => row.every((cell) => cell === ""));
}

export function getCoordinatesForWord(
  row: number,
  col: number,
  wordLength: number,
  dir: Direction
): GridCoord[] {
  const coords: GridCoord[] = [];
  for (let i = 0; i < wordLength; i++) {
    coords.push({
      r: dir === "H" ? row : row + i,
      c: dir === "H" ? col + i : col,
    });
  }
  return coords;
}

/**
 * Builds an index mapping each Hanzi character to all playable (4 or 5 char) idioms containing it.
 */
export function buildPlayableIdiomIndex(
  words: string[]
): { playableSet: Set<string>; playableList: string[]; charIndex: Map<string, string[]> } {
  const playableSet = new Set<string>();
  const playableList: string[] = [];
  const charIndex = new Map<string, string[]>();

  for (const word of words) {
    if (word.length !== 4 && word.length !== 5) continue;
    if (/[^\u4e00-\u9fa5]/.test(word)) continue;
    if (playableSet.has(word)) continue;

    playableSet.add(word);
    playableList.push(word);

    const seenChars = new Set<string>();
    for (const ch of word) {
      if (seenChars.has(ch)) continue;
      seenChars.add(ch);
      const bucket = charIndex.get(ch);
      if (bucket) {
        bucket.push(word);
      } else {
        charIndex.set(ch, [word]);
      }
    }
  }

  return { playableSet, playableList, charIndex };
}

export function getBossStamp(
  bossType: BossType,
  gridSize: number
): { cells: Array<{ r: number; c: number; char: string }>; pythonBody: GridCoord[] } {
  const centerIdx = Math.floor(gridSize / 2);

  if (bossType === "slime") {
    const layout = [
      ["贅", "字", "史"],
      ["萊", "姆", "👾"],
      ["阿", "米", "巴"],
    ];
    const cells: Array<{ r: number; c: number; char: string }> = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        cells.push({
          r: centerIdx + dr,
          c: centerIdx + dc,
          char: layout[dr + 1][dc + 1],
        });
      }
    }
    return { cells, pythonBody: [] };
  }

  if (bossType === "hourglass") {
    // Symmetrical 5-cell '+' cross
    const cells = [
      { r: centerIdx - 1, c: centerIdx, char: "沙" },
      { r: centerIdx, c: centerIdx - 1, char: "漏" },
      { r: centerIdx, c: centerIdx, char: "⏳" },
      { r: centerIdx, c: centerIdx + 1, char: "文" },
      { r: centerIdx + 1, c: centerIdx, char: "星" },
    ];
    return { cells, pythonBody: [] };
  }

  // python: length 5 ("竹簡巨蟒尾")
  const pythonBody: GridCoord[] = [];
  const cells: Array<{ r: number; c: number; char: string }> = [];
  for (let i = 0; i < 5; i++) {
    const pos = { r: centerIdx, c: centerIdx - i };
    pythonBody.push(pos);
    cells.push({
      ...pos,
      char: PYTHON_BODY_CHARS[i] || "贅",
    });
  }
  return { cells, pythonBody };
}

export function getBossCells(
  bossType: BossType,
  gridSize: number,
  pythonBody: GridCoord[]
): GridCoord[] {
  if (bossType === "python" && pythonBody.length > 0) {
    return pythonBody;
  }
  return getBossStamp(bossType, gridSize).cells.map(({ r, c }) => ({ r, c }));
}

export function getBossAttackZone(
  bossCells: GridCoord[],
  gridSize: number,
  pythonNextMove: GridCoord | null,
  bossType: BossType
): Set<string> {
  const bossSet = new Set(bossCells.map((b) => coordKey(b.r, b.c)));
  const zone = new Set<string>();

  for (const bc of bossCells) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = bc.r + dr;
        const nc = bc.c + dc;
        if (nr < 0 || nr >= gridSize || nc < 0 || nc >= gridSize) continue;
        const key = coordKey(nr, nc);
        if (!bossSet.has(key)) {
          zone.add(key);
        }
      }
    }
  }

  if (bossType === "python" && pythonNextMove) {
    zone.add(coordKey(pythonNextMove.r, pythonNextMove.c));
  }

  return zone;
}

/**
 * When clicking an existing Hanzi cell on the board, automatically prefer the
 * direction perpendicular to the idiom already occupying that cell.
 */
export function inferPreferredDirection(
  row: number,
  col: number,
  history: PlacedIdiom[],
  currentDir: Direction
): Direction {
  let hasH = false;
  let hasV = false;

  for (const item of history) {
    const len = item.word.length;
    if (item.direction === "H") {
      if (item.row === row && col >= item.col && col < item.col + len) {
        hasH = true;
      }
    } else {
      if (item.col === col && row >= item.row && row < item.row + len) {
        hasV = true;
      }
    }
  }

  if (hasH && !hasV) return "V";
  if (hasV && !hasH) return "H";
  return currentDir;
}

/**
 * Smart Auto-Alignment:
 * If the selected cell already contains a Chinese character present in `word`,
 * automatically align that character's index in `word` to the selected cell.
 * Prefers the first valid (in-bounds, clash-free) alignment.
 */
export function resolveAlignedStart(
  selectedCell: SelectedCell,
  word: string,
  dir: Direction,
  grid: string[][],
  rockCells: Set<string>,
  inkCells: Record<string, number>,
  bossCellKeys: Set<string>
): { start: SelectedCell; alignedIndex: number } {
  const existingChar = grid[selectedCell.row]?.[selectedCell.col] ?? "";
  const selectedKey = coordKey(selectedCell.row, selectedCell.col);
  if (!existingChar || bossCellKeys.has(selectedKey) || rockCells.has(selectedKey)) {
    return { start: selectedCell, alignedIndex: 0 };
  }

  const candidateIndices: number[] = [];
  for (let i = 0; i < word.length; i++) {
    if (word[i] === existingChar) {
      candidateIndices.push(i);
    }
  }

  if (candidateIndices.length === 0) {
    return { start: selectedCell, alignedIndex: 0 };
  }

  const size = grid.length;
  const colSize = grid[0]?.length || size;

  let firstInBounds: { start: SelectedCell; alignedIndex: number } | null = null;

  for (const idx of candidateIndices) {
    const startR = dir === "H" ? selectedCell.row : selectedCell.row - idx;
    const startC = dir === "H" ? selectedCell.col - idx : selectedCell.col;
    const coords = getCoordinatesForWord(startR, startC, word.length, dir);

    const inBounds = coords.every(
      (co) => co.r >= 0 && co.r < size && co.c >= 0 && co.c < colSize
    );
    if (!inBounds) continue;

    if (!firstInBounds) {
      firstInBounds = { start: { row: startR, col: startC }, alignedIndex: idx };
    }

    const hasClash = coords.some((co, j) => {
      const k = coordKey(co.r, co.c);
      if (rockCells.has(k) || (inkCells[k] ?? 0) > 0 || bossCellKeys.has(k)) {
        return true;
      }
      const cell = grid[co.r][co.c];
      return cell !== "" && cell !== word[j];
    });

    if (!hasClash) {
      return { start: { row: startR, col: startC }, alignedIndex: idx };
    }
  }

  if (firstInBounds) return firstInBounds;

  const fallbackIdx = candidateIndices[0];
  return {
    start: {
      row: dir === "H" ? selectedCell.row : selectedCell.row - fallbackIdx,
      col: dir === "H" ? selectedCell.col - fallbackIdx : selectedCell.col,
    },
    alignedIndex: fallbackIdx,
  };
}

export interface EvaluatePlacementParams {
  selectedCell: SelectedCell;
  rawWord: string;
  direction: Direction;
  grid: string[][];
  charMap: Record<string, string>;
  idiomsWords: Set<string>;
  loadingDict: boolean;
  usedWords: Set<string>;
  gameMode: GameMode;
  currentPlayer: 1 | 2;
  cellOwners: Record<string, 1 | 2>;
  nutrients: Nutrient[];
  rockCells: Set<string>;
  inkCells: Record<string, number>;
  bossActive: boolean;
  bossType: BossType;
  bossCells: GridCoord[];
  activeBomb: ActiveBomb | null;
  pythonNextMove: GridCoord | null;
  relics: RelicId[];
  hp: number;
  maxHp: number;
}

export function evaluatePlacement(params: EvaluatePlacementParams): PreviewResult | null {
  const {
    selectedCell,
    rawWord,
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
    bossType,
    bossCells,
    activeBomb,
    pythonNextMove,
    relics,
    hp,
    maxHp,
  } = params;

  const trimmedRaw = rawWord.trim();
  if (!trimmedRaw) return null;

  const normalizedWord = convertToTraditional(trimmedRaw, charMap);
  const hasNonChinese = /[^\u4e00-\u9fa5]/.test(normalizedWord);

  const bossCellKeys = new Set(
    bossActive ? bossCells.map((b) => coordKey(b.r, b.c)) : []
  );

  const { start: alignedStart, alignedIndex } = resolveAlignedStart(
    selectedCell,
    normalizedWord,
    direction,
    grid,
    rockCells,
    inkCells,
    bossCellKeys
  );

  const sizeR = grid.length;
  const sizeC = grid[0]?.length || sizeR;
  const coords = getCoordinatesForWord(
    alignedStart.row,
    alignedStart.col,
    normalizedWord.length,
    direction
  );

  let inBounds = true;
  let hasClash = false;
  let overlapsCount = 0;
  let stolenCount = 0;
  let clashDesc: string | null = null;

  const nutrientMap = new Map<string, Nutrient>();
  for (const n of nutrients) {
    nutrientMap.set(coordKey(n.r, n.c), n);
  }

  const cells: PreviewCell[] = coords.map((coord, index) => {
    const ch = normalizedWord[index] || "";
    const isWordInBounds =
      coord.r >= 0 && coord.r < sizeR && coord.c >= 0 && coord.c < sizeC;

    if (!isWordInBounds) {
      inBounds = false;
      return {
        ...coord,
        char: ch,
        inBounds: false,
        clash: true,
        overlap: false,
        slotIndex: index,
        isNutrient: false,
        isBombDefuse: false,
        isPythonIntercept: false,
      };
    }

    const k = coordKey(coord.r, coord.c);
    const isRock = rockCells.has(k);
    const isInk = gameMode === "dungeon" && (inkCells[k] ?? 0) > 0;
    const isBoss = bossCellKeys.has(k);
    const existingChar = grid[coord.r][coord.c];

    let clash = false;
    let overlap = false;

    if (isRock || isInk || isBoss) {
      clash = true;
      if (!clashDesc) {
        const blocker = isBoss ? "BOSS 核心" : isInk ? "墨跡封鎖" : "障礙格";
        clashDesc = `${formatCoordLabel(coord.r, coord.c)} 被${blocker}阻擋`;
      }
    } else if (existingChar !== "") {
      if (existingChar !== ch) {
        clash = true;
        if (!clashDesc) {
          clashDesc = `${formatCoordLabel(coord.r, coord.c)} 與既有字「${existingChar}」衝突`;
        }
      } else {
        overlap = true;
        overlapsCount++;
        if (gameMode === "battle") {
          const owner = cellOwners[k];
          if (owner && owner !== currentPlayer) {
            stolenCount++;
          }
        }
      }
    }

    if (clash) hasClash = true;

    const isBombDefuse = Boolean(
      bossActive && activeBomb && activeBomb.r === coord.r && activeBomb.c === coord.c
    );
    const isPythonIntercept = Boolean(
      bossActive &&
        bossType === "python" &&
        pythonNextMove &&
        pythonNextMove.r === coord.r &&
        pythonNextMove.c === coord.c
    );

    return {
      ...coord,
      char: ch,
      inBounds: true,
      clash,
      overlap,
      slotIndex: index,
      isNutrient: nutrientMap.has(k) && !clash,
      isBombDefuse,
      isPythonIntercept,
    };
  });

  // Check if board has any playable non-boss, non-rock player letter
  let boardHasPlayerLetters = false;
  for (let r = 0; r < sizeR && !boardHasPlayerLetters; r++) {
    for (let c = 0; c < sizeC; c++) {
      const k = coordKey(r, c);
      if (grid[r][c] !== "" && !rockCells.has(k) && !bossCellKeys.has(k)) {
        boardHasPlayerLetters = true;
        break;
      }
    }
  }

  const gridEmpty = !boardHasPlayerLetters;
  const hasOverlap = overlapsCount > 0;
  const validLength = normalizedWord.length === 4 || normalizedWord.length === 5;
  const isDictValid = loadingDict || idiomsWords.has(normalizedWord);
  const isDuplicate = usedWords.has(normalizedWord);

  let errorReason: string | null = null;
  if (hasNonChinese) {
    errorReason = "請輸入純中文漢字";
  } else if (!validLength) {
    errorReason = `成語須為 4 或 5 字（目前 ${normalizedWord.length} 字）`;
  } else if (!loadingDict && !isDictValid) {
    errorReason = `「${normalizedWord}」未收錄於成語詞庫`;
  } else if (isDuplicate) {
    errorReason =
      gameMode === "dungeon"
        ? `「${normalizedWord}」在本章已使用過`
        : `「${normalizedWord}」在本局已使用過`;
  } else if (!inBounds) {
    errorReason = "部分字元超出棋盤邊界（可嘗試切換方向）";
  } else if (hasClash) {
    errorReason = clashDesc || "與盤面障礙或既有字元衝突";
  } else if (!gridEmpty && !hasOverlap) {
    errorReason = "須至少與盤面一個既有字重疊接龍";
  }

  const isValid =
    !hasNonChinese &&
    validLength &&
    !loadingDict &&
    isDictValid &&
    !isDuplicate &&
    inBounds &&
    !hasClash &&
    (gridEmpty || hasOverlap);

  // Scoring estimation (aligned with unified formula)
  const baseWordScore = normalizedWord.length === 5 ? 90 : 60;
  const comboMultiplier = Math.min(4, Math.max(1, overlapsCount));
  let estimatedScore = baseWordScore * comboMultiplier;

  let pointNutrientCount = 0;
  let timeBonus = 0;
  let healBonus = 0;

  for (const coord of coords) {
    const n = nutrientMap.get(coordKey(coord.r, coord.c));
    if (!n) continue;
    if (n.type === "points") {
      pointNutrientCount++;
      estimatedScore += 100;
    } else if (n.type === "time") {
      timeBonus += 10;
    } else if (n.type === "heal") {
      healBonus += 1;
    }
  }

  if (gameMode === "battle") {
    estimatedScore += stolenCount * 80;
  }

  let hasColorBonus = false;
  let hasSniperBonus = false;
  let hasResonanceBonus = false;

  if (gameMode === "dungeon") {
    if (relics.includes("color")) {
      const hasColorChar = normalizedWord
        .split("")
        .some((ch) => COLOR_CHARS.has(ch));
      if (hasColorChar) {
        hasColorBonus = true;
        estimatedScore *= 2;
        if (hp < maxHp) {
          healBonus += 1;
        }
      }
    }

    if (relics.includes("sniper") && comboMultiplier >= 2) {
      hasSniperBonus = true;
      estimatedScore = Math.round(estimatedScore * 1.5);
    }

    if (relics.includes("autophagy") && comboMultiplier >= 2) {
      estimatedScore += 60;
    }

    if (
      relics.includes("resonance") &&
      (normalizedWord.length === 5 || pointNutrientCount > 0 || timeBonus > 0 || healBonus > 0)
    ) {
      hasResonanceBonus = true;
      if (!bossActive) {
        estimatedScore += 80;
      }
    }
  }

  // Boss damage estimation
  let willDefuseBomb = false;
  let willInterceptPython = false;
  let willHitBoss = false;
  let estimatedBossDamage = 0;

  if (gameMode === "dungeon" && bossActive) {
    if (activeBomb && coords.some((c) => c.r === activeBomb.r && c.c === activeBomb.c)) {
      willDefuseBomb = true;
    }

    if (
      bossType === "python" &&
      pythonNextMove &&
      coords.some((c) => c.r === pythonNextMove.r && c.c === pythonNextMove.c)
    ) {
      willInterceptPython = true;
    }

    const adjacentContactCount = coords.filter((coord) =>
      bossCells.some(
        (bc) => Math.abs(coord.r - bc.r) <= 1 && Math.abs(coord.c - bc.c) <= 1
      )
    ).length;

    if (willDefuseBomb) {
      willHitBoss = true;
      estimatedBossDamage = Math.max(120, estimatedScore * 2);
    } else if (willInterceptPython) {
      willHitBoss = true;
      estimatedBossDamage = Math.max(150, estimatedScore * 2);
    } else if (adjacentContactCount > 0) {
      willHitBoss = true;
      if (bossType === "slime") {
        const mult = 1 + (adjacentContactCount - 1) * 0.25;
        estimatedBossDamage = Math.round(estimatedScore * mult);
      } else {
        estimatedBossDamage = estimatedScore;
      }
    }

    if (hasResonanceBonus) {
      willHitBoss = true;
      estimatedBossDamage += 80;
    }
  }

  return {
    alignedStart,
    alignedIndex,
    normalizedWord,
    cells,
    isValid,
    errorReason,
    inBounds,
    hasClash,
    hasOverlap,
    hasNonChinese,
    isDuplicate,
    isGridEmpty: gridEmpty,
    isDictValid,
    overlapsCount,
    comboMultiplier,
    estimatedScore,
    estimatedBossDamage,
    willDefuseBomb,
    willInterceptPython,
    willHitBoss,
    stolenCount,
    pointNutrientCount,
    timeBonus,
    healBonus,
    hasColorBonus,
    hasSniperBonus,
    hasResonanceBonus,
  };
}

/**
 * Python Boss pathfinding: moves orthogonally toward nearest player-placed cell,
 * avoiding rocks, ink, and its own body.
 */
export function computePythonNextMove(
  body: GridCoord[],
  currentGrid: string[][],
  rockCells: Set<string>,
  inkCells: Record<string, number>
): GridCoord | null {
  if (body.length === 0) return null;
  const head = body[0];
  const size = currentGrid.length;
  const bodyKeys = new Set(body.map((b) => coordKey(b.r, b.c)));

  const candidates = [
    { r: head.r - 1, c: head.c },
    { r: head.r + 1, c: head.c },
    { r: head.r, c: head.c - 1 },
    { r: head.r, c: head.c + 1 },
  ].filter((cand) => {
    if (cand.r < 0 || cand.r >= size || cand.c < 0 || cand.c >= size) return false;
    const k = coordKey(cand.r, cand.c);
    if (rockCells.has(k) || (inkCells[k] ?? 0) > 0) return false;
    if (bodyKeys.has(k)) return false;
    return true;
  });

  if (candidates.length === 0) return null;

  const playerCells: GridCoord[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const k = coordKey(r, c);
      if (currentGrid[r][c] !== "" && !bodyKeys.has(k) && !rockCells.has(k)) {
        playerCells.push({ r, c });
      }
    }
  }

  if (playerCells.length === 0) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  let best = candidates[0];
  let bestDist = Infinity;

  for (const cand of candidates) {
    let minDistToAnyPlayerCell = Infinity;
    for (const p of playerCells) {
      const d = Math.abs(cand.r - p.r) + Math.abs(cand.c - p.c);
      if (d < minDistToAnyPlayerCell) {
        minDistToAnyPlayerCell = d;
      }
    }
    if (minDistToAnyPlayerCell < bestDist) {
      bestDist = minDistToAnyPlayerCell;
      best = cand;
    }
  }

  return best;
}

export function spawnNutrients(
  targetCount: number,
  currentGrid: string[][],
  existingNutrients: Nutrient[],
  rockCells: Set<string>,
  inkCells: Record<string, number>,
  bossCellKeys: Set<string>,
  options: { isChallenge: boolean; allowHeal: boolean }
): Nutrient[] {
  const list = existingNutrients.filter((n) => {
    const k = coordKey(n.r, n.c);
    return (
      currentGrid[n.r]?.[n.c] === "" &&
      !rockCells.has(k) &&
      !(inkCells[k] > 0) &&
      !bossCellKeys.has(k)
    );
  });

  const existingKeys = new Set(list.map((n) => coordKey(n.r, n.c)));
  const emptyCells: GridCoord[] = [];
  const sizeR = currentGrid.length;
  const sizeC = currentGrid[0]?.length || 0;

  for (let r = 0; r < sizeR; r++) {
    for (let c = 0; c < sizeC; c++) {
      const k = coordKey(r, c);
      if (
        currentGrid[r][c] === "" &&
        !existingKeys.has(k) &&
        !rockCells.has(k) &&
        !(inkCells[k] > 0) &&
        !bossCellKeys.has(k)
      ) {
        emptyCells.push({ r, c });
      }
    }
  }

  let hasHeal = list.some((n) => n.type === "heal");

  while (list.length < targetCount && emptyCells.length > 0) {
    const idx = Math.floor(Math.random() * emptyCells.length);
    const cell = emptyCells.splice(idx, 1)[0];

    let type: Nutrient["type"] = "points";
    if (options.allowHeal && !hasHeal && Math.random() < 0.25) {
      type = "heal";
      hasHeal = true;
    } else if (options.isChallenge && Math.random() < 0.3) {
      type = "time";
    }
    list.push({ r: cell.r, c: cell.c, type });
  }

  return list;
}

/**
 * Safely clears the chapter board when a Boss spawns, retaining up to 3 chapter
 * idioms that do NOT collide with the Boss spawn zone or rocks.
 * Guarantees at least 1 valid starter anchor exists on the board.
 */
export function cleanBoardForBoss(
  chapterHistory: PlacedIdiom[],
  bossType: BossType,
  gridSize: number,
  existingRocks: Set<string>,
  chapter: number
): {
  grid: string[][];
  cellOwners: Record<string, 1 | 2>;
  keptHistory: PlacedIdiom[];
  cleanedRocks: Set<string>;
  pythonBody: GridCoord[];
  bossCells: GridCoord[];
} {
  const newGrid = createEmptyGrid(gridSize);
  const newCellOwners: Record<string, 1 | 2> = {};

  const stamp = getBossStamp(bossType, gridSize);
  const bossKeySet = new Set(stamp.cells.map((c) => coordKey(c.r, c.c)));

  const cleanedRocks = new Set<string>();
  for (const rk of existingRocks) {
    if (!bossKeySet.has(rk)) {
      cleanedRocks.add(rk);
    }
  }

  const safeIdioms = chapterHistory.filter((item) => {
    const coords = getCoordinatesForWord(item.row, item.col, item.word.length, item.direction);
    return coords.every((co) => {
      if (co.r < 0 || co.r >= gridSize || co.c < 0 || co.c >= gridSize) return false;
      const k = coordKey(co.r, co.c);
      return !bossKeySet.has(k) && !cleanedRocks.has(k);
    });
  });

  // Always retain the most recent safe idiom first, plus up to 2 others
  const keptHistory: PlacedIdiom[] = [];
  if (safeIdioms.length > 0) {
    keptHistory.push(safeIdioms[0]);
    const rest = [...safeIdioms.slice(1)].sort(() => Math.random() - 0.5);
    keptHistory.push(...rest.slice(0, 2));
  }

  // Fallback: if no chapter idiom survived outside the boss zone, place an anchor near top-left/bottom
  if (keptHistory.length === 0) {
    const fallbackWord =
      STARTING_IDIOMS[Math.floor(Math.random() * STARTING_IDIOMS.length)];
    const candidateRows = [1, gridSize - 2, 2, gridSize - 3];
    let placedFallback = false;

    for (const r of candidateRows) {
      for (let c = 1; c <= gridSize - fallbackWord.length - 1; c++) {
        const coords = getCoordinatesForWord(r, c, fallbackWord.length, "H");
        const ok = coords.every((co) => {
          const k = coordKey(co.r, co.c);
          return !bossKeySet.has(k) && !cleanedRocks.has(k);
        });
        if (ok) {
          keptHistory.push({
            id: `anchor-${Date.now()}`,
            word: fallbackWord,
            row: r,
            col: c,
            direction: "H",
            player: 1,
            score: 0,
            combo: 0,
            chapter,
          });
          placedFallback = true;
          break;
        }
      }
      if (placedFallback) break;
    }
  }

  for (const item of keptHistory) {
    const coords = getCoordinatesForWord(item.row, item.col, item.word.length, item.direction);
    coords.forEach((co, idx) => {
      newGrid[co.r][co.c] = item.word[idx];
      newCellOwners[coordKey(co.r, co.c)] = item.player;
    });
  }

  // Stamp boss cells onto the grid
  for (const bc of stamp.cells) {
    newGrid[bc.r][bc.c] = bc.char;
    delete newCellOwners[coordKey(bc.r, bc.c)];
  }

  return {
    grid: newGrid,
    cellOwners: newCellOwners,
    keptHistory,
    cleanedRocks,
    pythonBody: stamp.pythonBody,
    bossCells: stamp.cells.map(({ r, c }) => ({ r, c })),
  };
}

export interface HintSuggestion {
  word: string;
  start: SelectedCell;
  direction: Direction;
  reason: string;
}

export function findSmartHint(params: {
  grid: string[][];
  charIndex: Map<string, string[]>;
  usedWords: Set<string>;
  rockCells: Set<string>;
  inkCells: Record<string, number>;
  bossActive: boolean;
  bossType: BossType;
  bossCells: GridCoord[];
  activeBomb: ActiveBomb | null;
  pythonNextMove: GridCoord | null;
  selectedCell: SelectedCell | null;
}): HintSuggestion | null {
  const {
    grid,
    charIndex,
    usedWords,
    rockCells,
    inkCells,
    bossActive,
    bossType,
    bossCells,
    activeBomb,
    pythonNextMove,
    selectedCell,
  } = params;

  const sizeR = grid.length;
  const sizeC = grid[0]?.length || sizeR;
  const bossCellKeys = new Set(
    bossActive ? bossCells.map((b) => coordKey(b.r, b.c)) : []
  );

  // Collect valid anchor cells (never Boss, Rock, or Ink)
  const playerCells: Array<{ r: number; c: number; char: string }> = [];
  for (let r = 0; r < sizeR; r++) {
    for (let c = 0; c < sizeC; c++) {
      const k = coordKey(r, c);
      const ch = grid[r][c];
      if (ch !== "" && !bossCellKeys.has(k) && !rockCells.has(k) && !(inkCells[k] > 0)) {
        playerCells.push({ r, c, char: ch });
      }
    }
  }

  if (playerCells.length === 0) return null;

  const bossZone = bossActive
    ? getBossAttackZone(bossCells, sizeR, pythonNextMove, bossType)
    : new Set<string>();

  return findHintInTiers(
    playerCells,
    grid,
    charIndex,
    usedWords,
    rockCells,
    inkCells,
    bossCellKeys,
    bossActive,
    bossType,
    bossZone,
    activeBomb,
    pythonNextMove,
    selectedCell
  );
}

function findHintInTiers(
  playerCells: Array<{ r: number; c: number; char: string }>,
  grid: string[][],
  charIndex: Map<string, string[]>,
  usedWords: Set<string>,
  rockCells: Set<string>,
  inkCells: Record<string, number>,
  bossCellKeys: Set<string>,
  bossActive: boolean,
  bossType: BossType,
  bossZone: Set<string>,
  activeBomb: ActiveBomb | null,
  pythonNextMove: GridCoord | null,
  selectedCell: SelectedCell | null
): HintSuggestion | null {
  const sizeR = grid.length;
  const sizeC = grid[0]?.length || sizeR;

  const search = (
    cells: Array<{ r: number; c: number; char: string }>,
    predicate: (coords: GridCoord[]) => boolean,
    reason: string,
    exhaustive = false
  ): HintSuggestion | null => {
    const ordered = [...cells].sort(() => Math.random() - 0.5);
    for (const cell of ordered) {
      const candidates = charIndex.get(cell.char);
      if (!candidates || candidates.length === 0) continue;
      const offset = Math.floor(Math.random() * candidates.length);
      const limit = exhaustive ? candidates.length : Math.min(candidates.length, 450);

      for (let s = 0; s < limit; s++) {
        const word = candidates[(offset + s) % candidates.length];
        if (usedWords.has(word)) continue;

        const dirs: Direction[] = Math.random() < 0.5 ? ["H", "V"] : ["V", "H"];
        for (let idx = 0; idx < word.length; idx++) {
          if (word[idx] !== cell.char) continue;
          for (const dir of dirs) {
            const startR = dir === "H" ? cell.r : cell.r - idx;
            const startC = dir === "H" ? cell.c - idx : cell.c;
            const coords = getCoordinatesForWord(startR, startC, word.length, dir);

            const ok = coords.every((co, j) => {
              if (co.r < 0 || co.r >= sizeR || co.c < 0 || co.c >= sizeC) return false;
              const k = coordKey(co.r, co.c);
              if (rockCells.has(k) || (inkCells[k] ?? 0) > 0 || bossCellKeys.has(k)) {
                return false;
              }
              const existing = grid[co.r][co.c];
              return existing === "" || existing === word[j];
            });

            if (!ok || !predicate(coords)) continue;

            return {
              word,
              start: { row: startR, col: startC },
              direction: dir,
              reason,
            };
          }
        }
      }
    }
    return null;
  };

  // Tier 1: Defuse Active Bomb
  if (bossActive && activeBomb) {
    const bombAnchor = playerCells.filter(
      (p) => Math.abs(p.r - activeBomb.r) <= 4 && Math.abs(p.c - activeBomb.c) <= 4
    );
    const hit = search(
      bombAnchor,
      (coords) => coords.some((co) => co.r === activeBomb.r && co.c === activeBomb.c),
      "拆除時空炸彈並造成雙倍傷害",
      true
    );
    if (hit) return hit;
  }

  // Tier 2: Intercept Python Boss
  if (bossActive && bossType === "python" && pythonNextMove) {
    const nearPython = playerCells.filter(
      (p) =>
        Math.abs(p.r - pythonNextMove.r) <= 4 && Math.abs(p.c - pythonNextMove.c) <= 4
    );
    const hit = search(
      nearPython,
      (coords) =>
        coords.some((co) => co.r === pythonNextMove.r && co.c === pythonNextMove.c),
      "攔截竹簡巨蟒並使其暈眩",
      true
    );
    if (hit) return hit;
  }

  // Tier 3: Attack Boss Adjacent Zone
  if (bossActive && bossZone.size > 0) {
    const hit = search(
      playerCells,
      (coords) => coords.some((co) => bossZone.has(coordKey(co.r, co.c))),
      "命中 BOSS 攻擊區",
      false
    );
    if (hit) return hit;
  }

  // Tier 4: Selected cell if it contains a playable character
  if (selectedCell) {
    const matched = playerCells.find(
      (p) => p.r === selectedCell.row && p.c === selectedCell.col
    );
    if (matched) {
      const hit = search(
        [matched],
        () => true,
        `以選中字「${matched.char}」對齊接龍`,
        true
      );
      if (hit) return hit;
    }
  }

  // Tier 5: Any valid placement
  return search(playerCells, () => true, "可行成語接龍", true);
}

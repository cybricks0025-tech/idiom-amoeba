export type GameMode = "dungeon" | "free" | "challenge" | "battle";

export type GameState = "idle" | "playing" | "gameover";

export type Direction = "H" | "V" | "HR" | "VR";

export type BossType = "slime" | "hourglass" | "python";

export interface GridCoord {
  r: number;
  c: number;
}

export interface SelectedCell {
  row: number;
  col: number;
}

export interface PlacedIdiom {
  id: string;
  word: string;
  dictKey?: string;
  row: number;
  col: number;
  direction: Direction;
  player: 1 | 2;
  score: number;
  combo: number;
  chapter?: number;
}

export type NutrientType = "points" | "time" | "heal";

export interface Nutrient {
  r: number;
  c: number;
  type: NutrientType;
}

export type RelicId =
  | "membrane"
  | "radar"
  | "sniper"
  | "color"
  | "autophagy"
  | "resonance";

export interface RelicDef {
  id: RelicId;
  title: string;
  shortTag: string;
  desc: string;
  icon: string;
  stackable: boolean;
  maxStacks?: number;
}

export interface IdiomDetail {
  word: string;
  pinyin?: string;
  explanation?: string;
  derivation?: string;
  examples?: string | string[];
  synonyms?: string;
  antonyms?: string;
  source?: string;
}

export interface LogEntry {
  id: string;
  text: string;
  type: "success" | "error" | "info" | "p1" | "p2" | "system";
  time: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: "success" | "warning" | "error" | "info";
}

export interface ActiveBomb {
  r: number;
  c: number;
  timeLeft: number;
  char: string;
}

export interface PreviewCell {
  r: number;
  c: number;
  char: string;
  inBounds: boolean;
  clash: boolean;
  overlap: boolean;
  slotIndex: number;
  isNutrient: boolean;
  isBombDefuse: boolean;
  isPythonIntercept: boolean;
}

export interface PreviewResult {
  alignedStart: SelectedCell;
  alignedIndex: number;
  normalizedWord: string;
  matchedDictKey: string;
  suggestedDirection: Direction | null;
  cells: PreviewCell[];
  isValid: boolean;
  errorReason: string | null;
  inBounds: boolean;
  hasClash: boolean;
  hasOverlap: boolean;
  hasNonChinese: boolean;
  isDuplicate: boolean;
  isGridEmpty: boolean;
  isDictValid: boolean;
  overlapsCount: number;
  comboMultiplier: number;
  estimatedScore: number;
  estimatedBossDamage: number;
  willDefuseBomb: boolean;
  willInterceptPython: boolean;
  willHitBoss: boolean;
  stolenCount: number;
  pointNutrientCount: number;
  timeBonus: number;
  healBonus: number;
  hasColorBonus: boolean;
  hasSniperBonus: boolean;
  hasResonanceBonus: boolean;
}

export interface ChapterConfig {
  chapter: number;
  title: string;
  gridSize: number;
  targetScore: number;
  relicCheckpointScore: number;
  initialRocks: number;
  bossType: BossType;
  bossName: string;
  bossIcon: string;
  bossMaxHp: number;
  isEndless: boolean;
}

export interface HighScores {
  dungeon: {
    score: number;
    chapter: number;
  };
  challenge: number;
  free: number;
  battle: number;
}

export interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
}

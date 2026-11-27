import type { BossType, ChapterConfig, Direction, GameMode, HighScores, RelicDef, RelicId } from "@/types/game";

export const DIRECTION_ORDER: Direction[] = ["H", "V", "HR", "VR"];

export const DIRECTION_META: Record<
  Direction,
  { arrow: string; label: string; shortLabel: string; desc: string }
> = {
  H: { arrow: "→", label: "向右", shortLabel: "右", desc: "左 → 右" },
  V: { arrow: "↓", label: "向下", shortLabel: "下", desc: "上 → 下" },
  HR: { arrow: "←", label: "向左", shortLabel: "左", desc: "右 → 左" },
  VR: { arrow: "↑", label: "向上", shortLabel: "上", desc: "下 → 上" },
};

export const TAIWAN_VARIANT_PAIRS: Array<[string, string]> = [
  ["台", "臺"],
  ["秘", "祕"],
  ["污", "汙"],
  ["濕", "溼"],
  ["飢", "饑"],
  ["跡", "蹟"],
  ["裡", "裏"],
  ["為", "爲"],
  ["唇", "脣"],
  ["著", "着"],
  ["啟", "啓"],
  ["峰", "峯"],
  ["群", "羣"],
  ["床", "牀"],
  ["嘆", "歎"],
  ["閒", "閑"],
  ["鑑", "鑒"],
  ["吃", "喫"],
  ["樑", "梁"],
  ["豔", "艷"],
  ["綵", "彩"],
  ["採", "采"],
  ["岳", "嶽"],
  ["衛", "衞"],
  ["線", "綫"],
  ["眾", "衆"],
  ["匯", "彙"],
  ["雕", "鵰"],
  ["沉", "沈"],
  ["衝", "沖"],
  ["號", "嚎"],
];

export const COL_LABELS = [
  "A", "B", "C", "D", "E", "F", "G", "H", "I", "J",
  "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T",
];

export const STARTING_IDIOMS = [
  "開天闢地",
  "一馬當先",
  "眾志成城",
  "名列前茅",
  "風調雨順",
  "國泰民安",
  "萬事如意",
  "蒸蒸日上",
  "前程似錦",
  "馬到成功",
  "畫龍點睛",
  "海闊天空",
];

export const COLOR_CHARS = new Set([
  "紅", "白", "藍", "黃", "黑", "青", "綠", "紫", "金", "銀", "赤", "橙",
]);

export const SLIME_PARTICLES = ["的", "了", "麼", "啊", "呢", "嗎"];

export const PYTHON_BODY_CHARS = ["竹", "簡", "巨", "蟒", "尾"];

export const DEFAULT_GRID_SIZE = 15;
export const NUTRIENT_TARGET_COUNT = 6;
export const CHALLENGE_INITIAL_TIME = 90;
export const CHALLENGE_TIME_CAP = 120;
export const CHALLENGE_PLACE_BONUS_TIME = 15;
export const CHALLENGE_HINT_COST = 50;
export const BATTLE_TURN_TIME = 45;
export const BATTLE_INITIAL_LIVES = 3;
export const DUNGEON_INITIAL_HP = 3;
export const DUNGEON_INITIAL_HINTS = 3;
export const DUNGEON_MAX_CAP_HP = 6;
export const BOMB_COUNTDOWN_SECONDS = 25;
export const BOMB_SPAWN_INTERVAL_TURNS = 2;

export const HIGHSCORES_STORAGE_KEY = "idiom-amoeba-highscores-v2";

export const DEFAULT_HIGHSCORES: HighScores = {
  dungeon: { score: 0, chapter: 0 },
  challenge: 0,
  free: 0,
  battle: 0,
};

export const RELIC_CATALOG: Record<RelicId, RelicDef> = {
  membrane: {
    id: "membrane",
    title: "再生細胞膜",
    shortTag: "上限+1 回復+2",
    desc: "最大生命值 +1（上限 6），並立即回復 2 點生命值。",
    icon: "🧬",
    stackable: true,
    maxStacks: 3,
  },
  radar: {
    id: "radar",
    title: "突觸雷達",
    shortTag: "提示+2 全滿",
    desc: "提示上限 +2、立即獲得 2 次提示，且每章開始補滿全部提示。",
    icon: "📡",
    stackable: true,
    maxStacks: 2,
  },
  sniper: {
    id: "sniper",
    title: "狙擊準星",
    shortTag: "連擊+50%",
    desc: "達成 2× 以上 Combo 時，該次得分與對 BOSS 傷害額外提升 50%。",
    icon: "🎯",
    stackable: false,
  },
  color: {
    id: "color",
    title: "色彩斑斕",
    shortTag: "含色字 ×2+HP",
    desc: "放置含顏色字（紅白藍黃黑青綠紫金銀等）的成語，得分 ×2 且回復 1 HP。",
    icon: "🎨",
    stackable: false,
  },
  autophagy: {
    id: "autophagy",
    title: "細胞自噬",
    shortTag: "連擊清障+60",
    desc: "達成 2× 以上 Combo 時，隨機淨化 1 個贅字／岩石／墨跡，並額外 +60 分。",
    icon: "🦠",
    stackable: false,
  },
  resonance: {
    id: "resonance",
    title: "連環共鳴",
    shortTag: "五字/養分+80傷",
    desc: "放置 5 字成語或吸收任意養分點時，額外造成 80 點 BOSS 穿甲傷害（探索時 +80 分）。",
    icon: "⚡",
    stackable: false,
  },
};

export const ALL_RELIC_IDS: RelicId[] = Object.keys(RELIC_CATALOG) as RelicId[];

export interface ModeMeta {
  id: GameMode;
  icon: string;
  badge: string;
  title: string;
  subtitle: string;
  accentClass: string;
  bullets: string[];
  cta: string;
}

export const MODE_METADATA: ModeMeta[] = [
  {
    id: "dungeon",
    icon: "👾",
    badge: "ROGUE DUNGEON",
    title: "地牢冒險",
    subtitle: "遺物構築 × 三大首領激戰",
    accentClass: "purple",
    bullets: [
      "3 章主線＋無盡試煉：字林初探、沙漏秘境、墨海藏經。",
      "每章達標觸發遺物三選一，6 種遺物打造專屬連擊流派。",
      "僅在炸彈引爆與巨蟒吞噬等真實危機失血，不誤扣無辜 HP。",
    ],
    cta: "進入地牢冒險",
  },
  {
    id: "challenge",
    icon: "⚡",
    badge: "TIME ATTACK",
    title: "積分挑戰",
    subtitle: "90 秒極限連擊衝分",
    accentClass: "amber",
    bullets: [
      "初始 90 秒倒數，每次成功接龍 +15 秒（最高累積 120 秒）。",
      "覆蓋 ⏰ 時間養分額外 +10 秒，♦ 養分 +100 分。",
      "多重疊字觸發 Combo 倍率，使用提示扣除 50 分。",
    ],
    cta: "挑戰高分紀錄",
  },
  {
    id: "battle",
    icon: "⚔️",
    badge: "LOCAL 1v1",
    title: "雙人對決",
    subtitle: "同屏藍粉領地搶奪戰",
    accentClass: "pink",
    bullets: [
      "藍色 P1 與粉色 P2 輪流作戰，每人 3 條生命、每回合 45 秒。",
      "棋盤明確顯示雙方顏色領地，重疊對手字元立即掠奪並 +80 分。",
      "超時、棄權或使用提示皆扣除 1 點生命值，先歸零者落敗。",
    ],
    cta: "開啟雙人對決",
  },
  {
    id: "free",
    icon: "🍀",
    badge: "ZEN SANDBOX",
    title: "自由練習",
    subtitle: "無壓力探索詞庫與典故",
    accentClass: "emerald",
    bullets: [
      "15×15 完整棋盤，無時間與生命限制，隨時構思完美交叉。",
      "免費無限次使用智慧提示，卡關時即時給出最佳落點。",
      "點擊盤面成語隨時查閱注音、釋義、出處典故與近反義詞。",
    ],
    cta: "開始自由練習",
  },
];

const CHAPTER_BASE_TITLES: Record<number, { title: string; gridSize: number; targetScore: number; initialRocks: number; bossType: BossType; bossName: string; bossIcon: string; bossMaxHp: number }> = {
  1: {
    title: "第一章・字林初探",
    gridSize: 11,
    targetScore: 300,
    initialRocks: 0,
    bossType: "slime",
    bossName: "贅字史萊姆",
    bossIcon: "👾",
    bossMaxHp: 300,
  },
  2: {
    title: "第二章・沙漏秘境",
    gridSize: 13,
    targetScore: 400,
    initialRocks: 4,
    bossType: "hourglass",
    bossName: "沙漏文曲星",
    bossIcon: "⏳",
    bossMaxHp: 400,
  },
  3: {
    title: "第三章・墨海藏經",
    gridSize: 15,
    targetScore: 500,
    initialRocks: 6,
    bossType: "python",
    bossName: "竹簡巨蟒",
    bossIcon: "🐍",
    bossMaxHp: 500,
  },
};

const ENDLESS_BOSS_ROTATION: Array<{
  bossType: BossType;
  bossName: string;
  bossIcon: string;
}> = [
  { bossType: "slime", bossName: "強化・贅字史萊姆", bossIcon: "👾" },
  { bossType: "hourglass", bossName: "強化・沙漏文曲星", bossIcon: "⏳" },
  { bossType: "python", bossName: "強化・竹簡巨蟒", bossIcon: "🐍" },
];

export function getChapterConfig(chapter: number): ChapterConfig {
  if (chapter <= 3) {
    const base = CHAPTER_BASE_TITLES[chapter] || CHAPTER_BASE_TITLES[1];
    return {
      chapter,
      title: base.title,
      gridSize: base.gridSize,
      targetScore: base.targetScore,
      relicCheckpointScore: Math.floor(base.targetScore * 0.5),
      initialRocks: base.initialRocks,
      bossType: base.bossType,
      bossName: base.bossName,
      bossIcon: base.bossIcon,
      bossMaxHp: base.bossMaxHp,
      isEndless: false,
    };
  }

  const endlessOffset = chapter - 4;
  const rotation = ENDLESS_BOSS_ROTATION[endlessOffset % ENDLESS_BOSS_ROTATION.length];
  const targetScore = 550 + endlessOffset * 75;
  const bossMaxHp = 550 + endlessOffset * 100;

  return {
    chapter,
    title: `無盡試煉・第 ${chapter} 層`,
    gridSize: 15,
    targetScore,
    relicCheckpointScore: Math.floor(targetScore * 0.5),
    initialRocks: Math.min(10, 6 + endlessOffset),
    bossType: rotation.bossType,
    bossName: rotation.bossName,
    bossIcon: rotation.bossIcon,
    bossMaxHp,
    isEndless: true,
  };
}

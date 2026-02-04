import { BaseGameState } from '../../engine/types';

// ===== 미스터리 이벤트 =====

export type MysteryEventType = 'casino' | 'dungeon' | 'blessing' | 'curse';

export const MYSTERY_WEIGHTS: { type: MysteryEventType; weight: number }[] = [
  { type: 'casino', weight: 2 },
  { type: 'dungeon', weight: 1 },
  { type: 'blessing', weight: 1 },
  { type: 'curse', weight: 1 },
];

export const MYSTERY_EVENT_NAMES: Record<MysteryEventType, string> = {
  casino: '도박장',
  dungeon: '던전',
  blessing: '선택의 순간',
  curse: '차악 고르기',
};

// ===== 던전 결과 팝업 =====

export interface DungeonPopup {
  isWipe: boolean;
  pollutionGain: number;
  scrapGain: number;
  isJackpot: boolean;
  isJackpotDungeon: boolean;
  revealedDanger: number;
  upgradeDestroyed: string | null;
}

// ===== 룰렛 =====

export const ROULETTE_OUTCOMES: { multiplier: number; label: string }[] = [
  { multiplier: 0, label: '꽝' },
  { multiplier: 1, label: '환급' },
  { multiplier: 2, label: '2배' },
  { multiplier: 5, label: '5배' },
  { multiplier: 10, label: '10배' },
];

export interface RouletteResult {
  tier: 1 | 2 | 3;
  cost: number;
  payout: number;
  multiplier: number;
  label: string;
}

export interface RouletteTier {
  cost: number;
  outcomes: { multiplier: number; label: string; chance: number }[];
}

export const ROULETTE_TIERS: Record<number, RouletteTier> = {
  1: {
    cost: 5,
    outcomes: [
      { multiplier: 0, label: '꽝', chance: 0.40 },
      { multiplier: 1, label: '환급', chance: 0.42 },
      { multiplier: 2, label: '2배', chance: 0.14 },
      { multiplier: 5, label: '5배', chance: 0.03 },
      { multiplier: 10, label: '10배', chance: 0.01 },
    ],
  },
  2: {
    cost: 20,
    outcomes: [
      { multiplier: 0, label: '꽝', chance: 0.40 },
      { multiplier: 1, label: '환급', chance: 0.42 },
      { multiplier: 2, label: '2배', chance: 0.14 },
      { multiplier: 5, label: '5배', chance: 0.03 },
      { multiplier: 10, label: '10배', chance: 0.01 },
    ],
  },
  3: {
    cost: 100,
    outcomes: [
      { multiplier: 0, label: '꽝', chance: 0.40 },
      { multiplier: 1, label: '환급', chance: 0.42 },
      { multiplier: 2, label: '2배', chance: 0.14 },
      { multiplier: 5, label: '5배', chance: 0.03 },
      { multiplier: 10, label: '10배', chance: 0.01 },
    ],
  },
};

// ===== 지역 비용 =====

export function getAreaCost(area: number): number {
  return 100 + (area - 1) * 50;
}

// ===== 게임 상태 =====

export interface UltimateGameState extends BaseGameState {
  area: number;
  maxArea: number;
  startHighScore: number;

  // 던전 결과 팝업
  showDungeonResult: boolean;
  lastDungeonPopup: DungeonPopup | null;

  // 정비소 전환 연출
  showConversionInfo: boolean;
  conversionAmount: number;
  areaCost: number;

  // ??? 미스터리 노드
  showMysteryAnnounce: boolean;
  mysteryEventType: MysteryEventType | null;
  showCasinoScreen: boolean;
  isSpinning: boolean;
  showChoiceScreen: boolean;
  choiceEventType: 'blessing' | 'curse' | null;
  lastRouletteResult: RouletteResult | null;
  firstCasinoSpin: boolean;

  // 차악 고르기 - 정비소 봉쇄
  workshopBanTurns: number;
}

import { BaseGameState, UpgradeType } from '../../engine/types';

export type DungeonResult = 'success' | 'jackpot' | 'fail';

export interface ItemHunterState extends BaseGameState {
  inventory: Record<string, number>;   // 이모지 → 보유 수량
  discovered: string[];                 // 발견한 아이템 이모지 목록
  requiredItems: string[];              // 현재 지역 필수 수집 아이템 (3개)
  area: number;                         // 현재 지역 (= minDanger)
  maxArea: number;                      // 이번 판 최고 도달 지역
  startHighScore: number;               // 시작 시점 최고 기록
  gameCleared: boolean;                 // 컬렉션 30종 완성 시 true
  lastRequiredFound: string[];          // 직전 턴에 새로 확보한 필수 아이템 (연출용)
  lastDungeonResult: DungeonResult | null; // 직전 던전 결과 (토스트 연출용)
  lastItemCount: number;                   // 직전 던전 획득 아이템 수
  lastDungeonDanger: number;               // 직전 던전 위험도 (평균 계산용)
  workshopSubmitted: boolean;              // 정비소에서 납품 완료 여부
  showMiniGame: boolean;                   // 미니게임 팝업 표시 여부
  miniGameDanger: number;                  // 미니게임 위험도
}

export const ITEM_POOL: string[] = [
  '🗡️', '🛡️', '🔮', '💎', '🏺', '📿', '🗝️', '🎭', '🕯️', '📜',
  '🧪', '🔔', '🪙', '🏅', '🎲', '🧲', '🪶', '📦', '🎀', '🧿',
  '🪨', '🌿', '🍄', '🦴', '🕸️', '🪸', '💀', '🐚', '🪵', '🧱',
];

// 업그레이드별 필요 아이템 레시피
export const UPGRADE_RECIPES: Record<UpgradeType, string[]> = {
  flashlight: ['🕯️', '🪶'],
  pollution_capacity: ['🧪', '🌿'],
  lantern: ['🕯️', '🔮'],
  jackpot_chance: ['🎲', '🧿'],
  extra_choice: ['📜', '🗝️'],
  antidote: ['🧪', '🍄'],
};

export const REQUIRED_ITEM_COUNT = 3;

// 위험도별 아이템 드롭 테이블
export interface ItemDropRange {
  normalMin: number;
  normalMax: number;
  jackpotMin: number;
  jackpotMax: number;
}

export const ITEM_DROP_TABLE: Record<number, ItemDropRange> = {
  1: { normalMin: 2, normalMax: 6, jackpotMin: 5, jackpotMax: 10 },
  2: { normalMin: 3, normalMax: 8, jackpotMin: 6, jackpotMax: 12 },
  3: { normalMin: 4, normalMax: 9, jackpotMin: 7, jackpotMax: 14 },
  4: { normalMin: 5, normalMax: 10, jackpotMin: 8, jackpotMax: 15 },
  5: { normalMin: 6, normalMax: 12, jackpotMin: 9, jackpotMax: 18 },
};

export function getItemDropRange(danger: number): ItemDropRange {
  return ITEM_DROP_TABLE[danger] || ITEM_DROP_TABLE[5];
}

// 인벤토리 아이템 총 개수
export function getTotalItemCount(inventory: Record<string, number>): number {
  return Object.values(inventory).reduce((sum, n) => sum + n, 0);
}

// 지역별 정비소 입장에 필요한 인벤토리 총량
// = 해당 지역 최대 위험도 던전의 일반 최대 아이템 개수 × 4
export function getWorkshopItemThreshold(area: number): number {
  const maxDanger = Math.min(area + 1, 5);
  const drop = getItemDropRange(maxDanger);
  return drop.normalMax * 4;
}

// 랜덤 아이템 선택 (중복 허용하지 않음)
export function pickRandomItems(count: number, exclude: string[] = []): string[] {
  const available = ITEM_POOL.filter((item) => !exclude.includes(item));
  const result: string[] = [];

  for (let i = 0; i < count && available.length > 0; i++) {
    const idx = Math.floor(Math.random() * available.length);
    result.push(available[idx]);
    available.splice(idx, 1);
  }

  return result;
}

// 인벤토리에 필요한 아이템이 모두 있는지 확인
export function hasAllItems(inventory: Record<string, number>, items: string[]): boolean {
  // 같은 아이템이 여러 번 요구될 수 있으므로 필요 수량 집계
  const needed: Record<string, number> = {};
  for (const item of items) {
    needed[item] = (needed[item] || 0) + 1;
  }

  for (const [item, count] of Object.entries(needed)) {
    if ((inventory[item] || 0) < count) {
      return false;
    }
  }
  return true;
}

// 인벤토리에서 아이템 제거
export function removeItems(inventory: Record<string, number>, items: string[]): void {
  for (const item of items) {
    if (inventory[item]) {
      inventory[item]--;
      if (inventory[item] <= 0) {
        delete inventory[item];
      }
    }
  }
}

// 모든 업그레이드 레시피에 등장하는 아이템 집합
export function getRecipeItems(): Set<string> {
  const items = new Set<string>();
  for (const recipe of Object.values(UPGRADE_RECIPES)) {
    for (const item of recipe) {
      items.add(item);
    }
  }
  return items;
}

// 인벤토리에서 무작위 N개 선택 (레시피 아이템 우선 제외)
export function pickRandomFromInventory(
  inventory: Record<string, number>,
  count: number,
  protectedItems: Set<string>,
): string[] {
  // 인벤토리를 플랫 리스트로 변환
  const nonProtected: string[] = [];
  const protectedList: string[] = [];

  for (const [item, qty] of Object.entries(inventory)) {
    for (let i = 0; i < qty; i++) {
      if (protectedItems.has(item)) {
        protectedList.push(item);
      } else {
        nonProtected.push(item);
      }
    }
  }

  // 셔플
  const shuffle = (arr: string[]) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  };

  shuffle(nonProtected);
  shuffle(protectedList);

  // 비보호 아이템 우선, 부족하면 보호 아이템도 사용
  const result: string[] = [];
  for (const item of nonProtected) {
    if (result.length >= count) break;
    result.push(item);
  }
  for (const item of protectedList) {
    if (result.length >= count) break;
    result.push(item);
  }

  return result;
}

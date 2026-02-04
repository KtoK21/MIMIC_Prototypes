import { ItemHunterState } from '../item-hunter/types';

// item-hunter의 유틸리티 및 상수를 모두 재사용
export {
  ITEM_POOL,
  UPGRADE_RECIPES,
  REQUIRED_ITEM_COUNT,
  ITEM_DROP_TABLE,
  getItemDropRange,
  getTotalItemCount,
  getWorkshopItemThreshold,
  pickRandomItems,
  hasAllItems,
  removeItems,
  getRecipeItems,
  pickRandomFromInventory,
} from '../item-hunter/types';

export type { DungeonResult, ItemDropRange } from '../item-hunter/types';

// 상점 분리 버전: showShopScreen + 상점 미등장 연속 카운트
export interface ItemHunterShopState extends ItemHunterState {
  showShopScreen: boolean;
  shopMissStreak: number; // 상점 등장 가능했으나 미등장한 연속 턴 수
}

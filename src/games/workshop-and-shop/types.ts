import { BaseGameState, UpgradeType } from '../../engine/types';

export interface WorkshopShopState extends BaseGameState {
  workshopVisits: number; // 정비소 방문 횟수 (업그레이드 해금 기준)
}

// 정비소 방문 횟수별 해금 업그레이드
export const UPGRADE_UNLOCK_TIERS: Record<number, UpgradeType[]> = {
  1: ['flashlight', 'antidote'],
  2: ['pollution_capacity', 'jackpot_chance'],
  3: ['lantern', 'extra_choice'],
};

export function getRequiredVisits(upgradeId: UpgradeType): number {
  for (const [visits, ids] of Object.entries(UPGRADE_UNLOCK_TIERS)) {
    if (ids.includes(upgradeId)) return Number(visits);
  }
  return Infinity;
}

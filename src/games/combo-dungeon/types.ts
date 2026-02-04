import { BaseGameState } from '../../engine/types';

export interface ComboDungeonState extends BaseGameState {
  combo: number;         // 현재 연속 던전 클리어 수
  maxCombo: number;      // 이번 판 최대 콤보
  startHighScore: number; // 게임 시작 시점의 최고 기록 (1회 알림용)
}

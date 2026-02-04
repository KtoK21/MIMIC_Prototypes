import { BaseGameState } from '../../engine/types';

export interface AreaConquestState extends BaseGameState {
  maxArea: number;         // 이번 판 최고 도달 지역
  startHighScore: number;  // 게임 시작 시점의 최고 기록 (1회 알림용)
}

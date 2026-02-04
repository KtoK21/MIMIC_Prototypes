import { BaseGameState } from '../../engine/types';

// ===== 행동(Action) 타입 =====

export type ActionCategory = 'positive' | 'negative';

export interface ActionDef {
  id: string;
  name: string;
  category: ActionCategory;
  scoreMin: number;
  scoreMax: number;
  weight: number;
  resetsScore?: boolean;
  grantsScrap?: boolean;
  scrapMin?: number;
  scrapMax?: number;
}

export interface ActionResult {
  action: ActionDef;
  scoreChange: number;
  scrapChange: number;
  scoreReset: boolean;
}

export interface DungeonActionSummary {
  results: ActionResult[];
  totalScoreChange: number;
  totalScrapChange: number;
  scoreResetOccurred: boolean;
}

// ===== 크루 업그레이드 =====

export type CrewUpgradeType =
  | 'safety_net'
  | 'scrap_bonus'
  | 'score_bonus'
  | 'extra_action'
  | 'revival_protocol'
  | 'lucky_charm';

export interface CrewUpgrade {
  id: CrewUpgradeType;
  name: string;
  description: string;
  cost: number;
  purchased: boolean;
}

// ===== 게임 상태 =====

export interface CrewQuotaState extends BaseGameState {
  score: number;
  requiredScore: number;
  round: number;
  dungeonsVisited: number;
  maxDungeonsPerRound: number;
  showActionPopup: boolean;
  lastActionSummary: DungeonActionSummary | null;
  crewUpgrades: CrewUpgrade[];
  maxRound: number;
  showMiniGame: boolean;
  miniGameDanger: number;
}

// ===== 상수 =====

export const CREW_QUOTA_CONFIG = {
  INITIAL_REQUIRED_SCORE: 50,
  REQUIRED_SCORE_INCREMENT: 20,
  DUNGEONS_PER_ROUND: 3,
  MIN_ACTIONS_BASE: 2,
  MAX_ACTIONS_BASE: 2,
};

// ===== 기본 업그레이드 목록 =====

export const CREW_UPGRADES: CrewUpgrade[] = [
  {
    id: 'safety_net',
    name: '안전 장비',
    description: '몬스터 충돌 감점 30% 감소',
    cost: 80,
    purchased: false,
  },
  {
    id: 'scrap_bonus',
    name: '향상된 수집기',
    description: '스크랩 획득량 +50%',
    cost: 60,
    purchased: false,
  },
  {
    id: 'score_bonus',
    name: '실적 보너스',
    description: '긍정적 행동의 점수 +20%',
    cost: 100,
    purchased: false,
  },
  {
    id: 'extra_action',
    name: '추가 생명',
    description: '탐사 시 생명 +1 (총 4개)',
    cost: 120,
    purchased: false,
  },
  {
    id: 'revival_protocol',
    name: '부활 프로토콜',
    description: '"전원 사망" 시 점수 50% 보존',
    cost: 200,
    purchased: false,
  },
  {
    id: 'lucky_charm',
    name: '행운의 부적',
    description: '몬스터 이동 속도 25% 감소',
    cost: 150,
    purchased: false,
  },
];

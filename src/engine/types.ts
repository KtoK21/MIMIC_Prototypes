// ===== 노드 타입 =====

export type NodeType = 'dungeon' | 'workshop' | 'shop' | 'mystery';

export interface DungeonNode {
  type: 'dungeon';
  name: string;
  description: string;
  danger: number;
  reward: number;
  isJackpotDungeon?: boolean;
}

export interface WorkshopNode {
  type: 'workshop';
  name: string;
  description: string;
}

export interface ShopNode {
  type: 'shop';
  name: string;
  description: string;
}

export interface MysteryNode {
  type: 'mystery';
  name: string;
  description: string;
}

export type NodeInfo = DungeonNode | WorkshopNode | ShopNode | MysteryNode;

// ===== 업그레이드 =====

export type UpgradeType =
  | 'pollution_capacity'
  | 'jackpot_chance'
  | 'extra_choice'
  | 'flashlight'
  | 'lantern'
  | 'antidote';

export interface Upgrade {
  id: UpgradeType;
  name: string;
  description: string;
  cost: number;
  purchased: boolean;
}

// ===== 게임 상태 =====

export interface BaseGameState {
  // 자원
  money: number;
  pollution: number;
  maxPollution: number;
  scrapValue: number;

  // 턴/진행
  turn: number;
  highScore: number;
  isNewRecord: boolean;

  // 게임오버
  gameOver: boolean;
  gameOverReason?: string;

  // 선택지
  choiceCount: number;
  currentChoices: NodeInfo[];
  forceDungeonOnly: boolean;
  dungeonOnlyStreak: number;

  // 전투/탐험 관련
  jackpotChance: number;
  wipeChanceReduction: number;
  minDanger: number;

  // 아이템
  antidoteCount: number;

  // 업그레이드
  upgrades: Upgrade[];

  // UI 상태
  showUpgradeScreen: boolean;
}

// ===== 게임오버 판정 =====

export interface GameOverResult {
  isOver: boolean;
  reason?: string;
}

// ===== 콜백/인터페이스 =====

export type StateChangeCallback<S extends BaseGameState = BaseGameState> = (state: S) => void;

export interface IGame<S extends BaseGameState = BaseGameState> {
  getGameId(): string;
  start(): void;
  getState(): S;
  selectNode(index: number): void;
  purchaseUpgrade(upgradeId: UpgradeType): boolean;
  useAntidote(): boolean;
  leaveWorkshop(): void;
  submitRequired?(): void;
  submitThreshold?(): void;
  leaveShop?(): void;
  // ultimate 게임 전용
  closeDungeonPopup?(): void;
  confirmMysteryEvent?(): void;
  spinRoulette?(tier: number): void;
  finishSpin?(): void;
  leaveCasino?(): void;
  selectBlessing?(index: number): void;
  selectCurse?(index: number): void;
}

export interface IRenderer<S extends BaseGameState = BaseGameState> {
  renderStartScreen(container: HTMLElement, onStart: () => void): void;
  renderGameScreen(container: HTMLElement, state: S, game: IGame<S>): void;
  renderGameOverScreen(container: HTMLElement, state: S, onRestart: () => void, onBackToHub: () => void): void;
  cleanup?(): void;
}

// ===== 노드 설정 =====

export const NODE_CONFIG: Record<NodeType, { name: string; description: string }> = {
  dungeon: {
    name: '던전',
    description: '위험하지만 보상이 있다',
  },
  workshop: {
    name: '정비소',
    description: '오염을 정화하고 스크랩을 현금화한다',
  },
  shop: {
    name: '상점',
    description: '소지금으로 장비를 구매한다',
  },
  mystery: {
    name: '???',
    description: '???',
  },
};

export const NODE_WEIGHTS: Record<NodeType, number> = {
  dungeon: 10,
  workshop: 2,
  shop: 2,
  mystery: 2,
};

// ===== 기본 업그레이드 목록 =====

export const DEFAULT_UPGRADES: Upgrade[] = [
  {
    id: 'flashlight',
    name: '손전등',
    description: '던전 전멸 확률 -5%',
    cost: 50,
    purchased: false,
  },
  {
    id: 'pollution_capacity',
    name: '정화 필터',
    description: '오염도 최대치 +50',
    cost: 100,
    purchased: false,
  },
  {
    id: 'lantern',
    name: '랜턴',
    description: '던전 전멸 확률 -10%',
    cost: 150,
    purchased: false,
  },
  {
    id: 'jackpot_chance',
    name: '행운의 부적',
    description: '대박 확률 +10% (오염 면제 & 스크랩 x2)',
    cost: 150,
    purchased: false,
  },
  {
    id: 'extra_choice',
    name: '정찰 드론',
    description: '선택지가 3개로 증가',
    cost: 200,
    purchased: false,
  },
  {
    id: 'antidote',
    name: '해독 주스',
    description: '사용 시 오염도 20% 감소 (최대 1개 소지)',
    cost: 50,
    purchased: false,
  },
];

// ===== 게임 설정 상수 =====

export const GAME_CONFIG = {
  BASE_POLLUTION_MAX: 100,
  WIPE_CHANCE_PER_DANGER: 0.10,
  BASE_JACKPOT_CHANCE: 0.1,
  STARTING_DANGER_LEVEL: 1,
  MIN_DANGER: 1,
  MAX_DANGER: 5,
  POLLUTION_MIN_BASE: 5,
  POLLUTION_MIN_FLAT: 5,
  POLLUTION_MAX_BASE: 20,
  POLLUTION_MAX_SCALE: 5,
  SCRAP_MIN: 20,
  SCRAP_MAX_BASE: 0,
  SCRAP_MAX_SCALE: 60,
};

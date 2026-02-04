import {
  BaseGameState,
  GameOverResult,
  IGame,
  StateChangeCallback,
  NodeInfo,
  NodeType,
  DungeonNode,
  NODE_CONFIG,
  NODE_WEIGHTS,
  DEFAULT_UPGRADES,
  GAME_CONFIG,
  UpgradeType,
} from './types';
import { GameStorage } from '../platform/storage';

// 가중치 기반 랜덤 노드 타입 선택
export function getRandomNodeType(allowedTypes: NodeType[], weightOverrides?: Partial<Record<NodeType, number>>): NodeType {
  const weights = allowedTypes.map((t) => weightOverrides?.[t] ?? NODE_WEIGHTS[t]);
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  let random = Math.random() * totalWeight;

  for (let i = 0; i < allowedTypes.length; i++) {
    random -= weights[i];
    if (random <= 0) {
      return allowedTypes[i];
    }
  }
  return allowedTypes[0];
}

// 노드 정보 생성
export function createNode(type: NodeType, dangerLevel: number, excludedDangers: Set<number> = new Set()): NodeInfo {
  const config = NODE_CONFIG[type];

  if (type === 'dungeon') {
    const minDanger = Math.max(dangerLevel - 1, GAME_CONFIG.MIN_DANGER);
    const maxDanger = Math.min(dangerLevel + 1, GAME_CONFIG.MAX_DANGER);

    const possibleDangers: number[] = [];
    for (let d = minDanger; d <= maxDanger; d++) {
      if (!excludedDangers.has(d)) {
        possibleDangers.push(d);
      }
    }

    const danger = possibleDangers.length > 0
      ? possibleDangers[Math.floor(Math.random() * possibleDangers.length)]
      : Math.floor(Math.random() * (maxDanger - minDanger + 1)) + minDanger;

    return {
      type: 'dungeon',
      name: config.name,
      description: config.description,
      danger,
      reward: danger,
    } as DungeonNode;
  }

  return {
    type,
    name: config.name,
    description: config.description,
  } as NodeInfo;
}

export interface ChoiceOptions {
  count: number;
  dangerLevel: number;
  forceDungeonOnly: boolean;
  dungeonOnlyStreak: number;
  pollution: number;
  money: number;
  previousChoices?: NodeInfo[];
}

// 선택지 생성 (이전 턴 위험도 중복 규칙 제거됨)
export function generateChoices(options: ChoiceOptions): NodeInfo[] {
  const { count, dangerLevel, forceDungeonOnly, pollution, previousChoices } = options;
  const choices: NodeInfo[] = [];
  const usedDangers = new Set<number>(); // 같은 턴 내 위험도 중복 방지만

  // 이전 선택지에서 타입만 수집 (정비소 연속 등장 방지)
  const prevTypes = new Set<NodeType>();
  if (previousChoices) {
    for (const prev of previousChoices) {
      prevTypes.add(prev.type);
    }
  }

  // 정비소 방문 직후: 모든 선택지 던전
  if (forceDungeonOnly) {
    for (let i = 0; i < count; i++) {
      const node = createNode('dungeon', dangerLevel, usedDangers);
      if (node.type === 'dungeon') {
        usedDangers.add(node.danger);
      }
      choices.push(node);
    }
    return choices;
  }

  // 허용 노드 타입 결정
  const allowedTypes: NodeType[] = ['dungeon'];

  // 오염도 > 0 이고 이전 턴에 정비소 없었을 때만 정비소 등장
  if (pollution > 0 && !prevTypes.has('workshop')) {
    allowedTypes.push('workshop');
  }

  // 던전은 중복 허용, 비던전(정비소 등)은 같은 턴 내 1회만
  const usedNonDungeon = new Set<NodeType>();

  for (let i = 0; i < count; i++) {
    const currentAllowed = allowedTypes.filter((t) => t === 'dungeon' || !usedNonDungeon.has(t));
    const effectiveAllowed = currentAllowed.length > 0 ? currentAllowed : ['dungeon'] as NodeType[];

    const type = getRandomNodeType(effectiveAllowed);
    if (type !== 'dungeon') {
      usedNonDungeon.add(type);
    }

    const node = createNode(type, dangerLevel, usedDangers);
    if (node.type === 'dungeon') {
      usedDangers.add(node.danger);
    }
    choices.push(node);
  }

  return choices;
}

export abstract class BaseGame<S extends BaseGameState = BaseGameState> implements IGame<S> {
  protected state!: S;
  protected onStateChange: StateChangeCallback<S>;
  protected storage: GameStorage;

  constructor(onStateChange: StateChangeCallback<S>) {
    this.onStateChange = onStateChange;
    this.storage = new GameStorage(this.getGameId());
    this.state = this.createInitialState();
  }

  // --- 서브클래스 필수 구현 ---
  abstract getGameId(): string;

  // --- 오버라이드 가능한 훅 ---

  protected createInitialState(): S {
    const dangerLevel = GAME_CONFIG.STARTING_DANGER_LEVEL;
    const highScore = this.loadHighScore();
    return {
      money: 0,
      pollution: 0,
      maxPollution: GAME_CONFIG.BASE_POLLUTION_MAX,
      scrapValue: 0,
      turn: 1,
      highScore,
      isNewRecord: false,
      gameOver: false,
      choiceCount: 2,
      currentChoices: generateChoices({
        count: 2,
        dangerLevel,
        forceDungeonOnly: true,
        dungeonOnlyStreak: 0,
        pollution: 0,
        money: 0,
      }),
      forceDungeonOnly: true,
      dungeonOnlyStreak: 0,
      jackpotChance: 0,
      wipeChanceReduction: 0,
      minDanger: dangerLevel,
      antidoteCount: 0,
      upgrades: DEFAULT_UPGRADES.map((u) => ({ ...u })),
      showUpgradeScreen: false,
    } as S;
  }

  // 게임오버 판정: 전멸 OR 오염도 초과
  protected checkGameOver(): GameOverResult {
    if (this.state.gameOver) {
      return { isOver: true, reason: this.state.gameOverReason };
    }
    if (this.state.pollution >= this.state.maxPollution) {
      return { isOver: true, reason: '오염도가 한계치를 초과했습니다...' };
    }
    return { isOver: false };
  }

  // 업그레이드 효과 적용 (오버라이드 가능)
  protected applyUpgradeEffect(upgradeId: UpgradeType): void {
    switch (upgradeId) {
      case 'flashlight':
        this.state.wipeChanceReduction += 0.05;
        break;
      case 'lantern':
        this.state.wipeChanceReduction += 0.10;
        break;
      case 'pollution_capacity':
        this.state.maxPollution += 50;
        break;
      case 'jackpot_chance':
        this.state.jackpotChance = 0.1;
        break;
      case 'extra_choice':
        this.state.choiceCount = 3;
        break;
      case 'antidote':
        this.state.antidoteCount = 1;
        break;
    }
  }

  // --- 공통 로직 ---

  start(): void {
    this.state = this.createInitialState();
    this.state.highScore = this.loadHighScore();
    this.emitState();
  }

  getState(): S {
    return { ...this.state };
  }

  selectNode(index: number): void {
    if (this.state.gameOver) return;
    if (index < 0 || index >= this.state.currentChoices.length) return;

    const selected = this.state.currentChoices[index];

    switch (selected.type) {
      case 'dungeon':
        this.processDungeon(selected as DungeonNode);
        this.state.dungeonOnlyStreak++;
        this.state.forceDungeonOnly = false;
        break;
      case 'workshop':
        this.processWorkshop();
        this.state.dungeonOnlyStreak = 0;
        this.state.forceDungeonOnly = true;
        this.state.showUpgradeScreen = true;
        this.emitState();
        return; // 턴 진행은 leaveWorkshop에서
    }

    if (!this.state.gameOver) {
      this.advanceTurn();
    } else {
      this.emitState();
    }
  }

  protected processDungeon(node: DungeonNode): void {
    // 1. 전멸 판정
    const baseWipeChance = node.danger * GAME_CONFIG.WIPE_CHANCE_PER_DANGER;
    const wipeChance = Math.max(0, baseWipeChance - this.state.wipeChanceReduction);
    if (Math.random() < wipeChance) {
      this.state.gameOver = true;
      this.state.gameOverReason = '던전에서 전멸했습니다...';
      return;
    }

    // 2. 대박 판정 (기본 10% + 행운의 부적 보너스)
    const jackpotChance = GAME_CONFIG.BASE_JACKPOT_CHANCE + this.state.jackpotChance;
    const isJackpot = Math.random() < jackpotChance;

    // 3. 스크랩 획득 (대박 시 2배)
    const scrapMin = GAME_CONFIG.SCRAP_MIN;
    const scrapMax = GAME_CONFIG.SCRAP_MAX_BASE + node.reward * GAME_CONFIG.SCRAP_MAX_SCALE;
    let scrapGain = Math.floor(Math.random() * (scrapMax - scrapMin + 1)) + scrapMin;
    if (isJackpot) {
      scrapGain *= 2;
    }
    this.state.scrapValue += scrapGain;

    // 4. 오염도 (대박 시 면제)
    if (!isJackpot) {
      const pollutionMin = node.danger * GAME_CONFIG.POLLUTION_MIN_BASE;
      const pollutionMax = node.danger * GAME_CONFIG.POLLUTION_MAX_SCALE + GAME_CONFIG.POLLUTION_MAX_BASE;
      const pollutionGain = Math.floor(Math.random() * (pollutionMax - pollutionMin + 1)) + pollutionMin;
      this.state.pollution += pollutionGain;

      if (this.state.pollution > this.state.maxPollution) {
        this.state.pollution = this.state.maxPollution;
      }
    }
  }

  protected processWorkshop(): void {
    this.state.money += this.state.scrapValue;
    this.state.scrapValue = 0;
    this.state.pollution = 0;

    if (this.state.minDanger < GAME_CONFIG.MAX_DANGER) {
      this.state.minDanger++;
    }
  }

  purchaseUpgrade(upgradeId: UpgradeType): boolean {
    const upgrade = this.state.upgrades.find((u) => u.id === upgradeId);
    if (!upgrade || this.state.money < upgrade.cost) {
      return false;
    }

    if (upgradeId === 'antidote') {
      if (this.state.antidoteCount > 0) return false;
    } else if (upgrade.purchased) {
      return false;
    }

    this.state.money -= upgrade.cost;
    upgrade.purchased = true;
    this.applyUpgradeEffect(upgradeId);
    this.emitState();
    return true;
  }

  leaveWorkshop(): void {
    this.state.showUpgradeScreen = false;
    this.advanceTurn();
  }

  useAntidote(): boolean {
    if (this.state.antidoteCount <= 0 || this.state.gameOver) {
      return false;
    }

    this.state.antidoteCount--;
    const reduction = Math.floor(this.state.maxPollution * 0.2);
    this.state.pollution = Math.max(0, this.state.pollution - reduction);
    this.emitState();
    return true;
  }

  protected advanceTurn(): void {
    this.state.turn++;
    this.updateHighScore();

    const previousChoices = this.state.currentChoices;
    this.state.currentChoices = generateChoices({
      count: this.state.choiceCount,
      dangerLevel: this.state.minDanger,
      forceDungeonOnly: this.state.forceDungeonOnly,
      dungeonOnlyStreak: this.state.dungeonOnlyStreak,
      pollution: this.state.pollution,
      money: this.state.money,
      previousChoices,
    });

    const result = this.checkGameOver();
    if (result.isOver) {
      this.state.gameOver = true;
      this.state.gameOverReason = result.reason;
    }

    this.emitState();
  }

  protected emitState(): void {
    this.onStateChange(this.getState());
  }

  protected loadHighScore(): number {
    const saved = this.storage.get('high_score');
    return saved ? parseInt(saved, 10) : 0;
  }

  protected saveHighScore(score: number): void {
    this.storage.set('high_score', score.toString());
  }

  protected updateHighScore(): void {
    if (this.state.turn > this.state.highScore) {
      this.state.highScore = this.state.turn;
      this.state.isNewRecord = true;
      this.saveHighScore(this.state.turn);
    } else {
      this.state.isNewRecord = false;
    }
  }
}

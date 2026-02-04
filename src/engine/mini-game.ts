// 팩맨 스타일 30초 미니게임

import { TileType, MapDef } from './mini-game-maps';

// ===== 타입 =====

export type Direction = 'up' | 'down' | 'left' | 'right';

export type ItemTier = 'white' | 'blue' | 'yellow';

export interface MiniGameModifiers {
  safetyNet: boolean;
  scrapBonus: boolean;
  scoreBonus: boolean;
  extraLife: boolean;
  revivalProtocol: boolean;
  luckyCharm: boolean;
}

export interface MiniGameResult {
  totalScore: number;
  totalScrap: number;
  events: MiniGameEvent[];
  livesLost: number;
  allLivesLost: boolean;
  collectedItems: string[];
}

// collect 모드 설정 (item-hunter 용)
export interface CollectModeConfig {
  itemPool: CollectItemEntry[];
  requiredMissing: string[];
}

export interface CollectItemEntry {
  emoji: string;
  weight: number;
}

export interface MiniGameEvent {
  type: 'pickup' | 'deliver' | 'monster_hit' | 'survive_bonus' | 'total_wipe';
  description: string;
  scoreChange: number;
  scrapChange: number;
}

interface GameItem {
  x: number;
  y: number;
  tier: ItemTier;
  deliverScore: number;
  scrapValue: number;
  emoji?: string;
  isRequired?: boolean;
}

interface Monster {
  x: number;
  y: number;
  gridX: number;
  gridY: number;
  targetGridX: number;
  targetGridY: number;
  speed: number;
  direction: Direction;
  mode: 'wander' | 'chase';
  moving: boolean;
}

interface Player {
  x: number;
  y: number;
  gridX: number;
  gridY: number;
  targetGridX: number;
  targetGridY: number;
  moving: boolean;
  direction: Direction;
  heldItem: GameItem | null;
  lives: number;
  invincibleTimer: number;
}

// ===== 상수 =====

const GRID_SIZE = 10;
const TILE_PX = 48;
const CANVAS_SIZE = GRID_SIZE * TILE_PX;
const GAME_DURATION = 30;
const INVINCIBILITY_DURATION = 2;
const ITEM_RESPAWN_DELAY = 3;
const MAX_ITEMS = 3;
const PICKUP_SCORE = 5;

const PLAYER_SPEED = 150; // px/s

const ITEM_CONFIG: Record<ItemTier, { deliverScore: number; scrapValue: number; color: string }> = {
  white: { deliverScore: 5, scrapValue: 10, color: '#e2e8f0' },
  blue: { deliverScore: 10, scrapValue: 20, color: '#60a5fa' },
  yellow: { deliverScore: 20, scrapValue: 40, color: '#fbbf24' },
};

const ITEM_SPAWN_WEIGHTS: { tier: ItemTier; weight: number }[] = [
  { tier: 'white', weight: 5 },
  { tier: 'blue', weight: 3 },
  { tier: 'yellow', weight: 1 },
];

const MONSTER_CONFIG: Record<number, { count: number; speed: number }> = {
  1: { count: 2, speed: 60 },
  2: { count: 3, speed: 70 },
  3: { count: 3, speed: 80 },
  4: { count: 4, speed: 90 },
  5: { count: 5, speed: 100 },
};

const CHASE_SIGHT_RANGE = 2; // 직선 타일 내 플레이어 감지 범위

const OPPOSITES: Record<Direction, Direction> = {
  up: 'down', down: 'up', left: 'right', right: 'left',
};

const DIR_OFFSETS: Record<Direction, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

// ===== 색상 =====

const COLORS = {
  floor: '#1a1a2e',
  wall: '#2d2d4e',
  wallBorder: '#3d3d5e',
  goal: '#fbbf24',
  goalGlow: 'rgba(251, 191, 36, 0.3)',
  player: '#4ade80',
  playerInvincible: 'rgba(74, 222, 128, 0.5)',
  monster: '#f87171',
  monsterEyes: '#fff',
  gridLine: 'rgba(255, 255, 255, 0.03)',
};

// ===== MiniGame 클래스 =====

export class MiniGame {
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private hudEl!: HTMLElement;
  private hudItemEl!: HTMLElement;

  private map: TileType[][];
  private mapDef: MapDef;
  private player!: Player;
  private monsters: Monster[] = [];
  private items: GameItem[] = [];
  private modifiers: MiniGameModifiers;
  private dangerLevel: number;

  private score = 0;
  private scrap = 0;
  private events: MiniGameEvent[] = [];
  private livesLost = 0;

  private timeRemaining = GAME_DURATION;
  private lastFrameTime = 0;
  private animFrameId = 0;
  private isRunning = false;
  private goalPulse = 0;

  private desiredDirection: Direction | null = null;
  private keydownHandler: ((e: KeyboardEvent) => void) | null = null;
  private touchStartHandler: ((e: TouchEvent) => void) | null = null;
  private touchEndHandler: ((e: TouchEvent) => void) | null = null;
  private touchStartPos: { x: number; y: number } | null = null;

  private itemRespawnTimers: number[] = [];

  private onComplete: (result: MiniGameResult) => void;
  private host: HTMLElement;

  // collect 모드 (item-hunter 전용)
  private collectConfig: CollectModeConfig | null = null;
  private collectedItems: string[] = [];

  constructor(
    host: HTMLElement,
    dangerLevel: number,
    modifiers: MiniGameModifiers,
    mapDef: MapDef,
    onComplete: (result: MiniGameResult) => void,
    collectConfig?: CollectModeConfig,
  ) {
    this.host = host;
    this.dangerLevel = Math.min(5, Math.max(1, dangerLevel));
    this.modifiers = modifiers;
    this.mapDef = mapDef;
    this.map = mapDef.grid.map((row) => [...row]);
    this.onComplete = onComplete;
    this.collectConfig = collectConfig ?? null;
  }

  // ===== 라이프사이클 =====

  start(): void {
    this.buildDOM();
    this.initPlayer();
    this.initMonsters();
    this.initItems();
    this.setupInput();

    this.isRunning = true;
    this.lastFrameTime = 0;
    this.animFrameId = requestAnimationFrame((t) => this.gameLoop(t));
  }

  cleanup(): void {
    this.isRunning = false;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = 0;
    }
    this.removeInput();
    for (const timer of this.itemRespawnTimers) {
      clearTimeout(timer);
    }
    this.itemRespawnTimers = [];
  }

  // ===== DOM 생성 =====

  private buildDOM(): void {
    // HUD
    this.hudEl = document.createElement('div');
    this.hudEl.className = 'mini-game-hud';
    this.host.appendChild(this.hudEl);

    // HUD 아이템
    this.hudItemEl = document.createElement('div');
    this.hudItemEl.className = 'mini-game-hud-item';
    this.host.appendChild(this.hudItemEl);

    // Canvas
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'mini-game-canvas';
    this.canvas.width = CANVAS_SIZE;
    this.canvas.height = CANVAS_SIZE;
    this.host.appendChild(this.canvas);

    this.ctx = this.canvas.getContext('2d')!;
  }

  // ===== 초기화 =====

  private initPlayer(): void {
    const { x, y } = this.mapDef.playerStart;
    this.player = {
      x: x * TILE_PX + TILE_PX / 2,
      y: y * TILE_PX + TILE_PX / 2,
      gridX: x,
      gridY: y,
      targetGridX: x,
      targetGridY: y,
      moving: false,
      direction: 'right',
      heldItem: null,
      lives: this.modifiers.extraLife ? 4 : 3,
      invincibleTimer: 0,
    };
  }

  private initMonsters(): void {
    const config = MONSTER_CONFIG[this.dangerLevel] || MONSTER_CONFIG[1];
    const speed = this.modifiers.luckyCharm
      ? Math.floor(config.speed * 0.75)
      : config.speed;

    const count = Math.min(config.count, this.mapDef.monsterSpawns.length);

    for (let i = 0; i < count; i++) {
      const spawn = this.mapDef.monsterSpawns[i];

      this.monsters.push({
        x: spawn.x * TILE_PX + TILE_PX / 2,
        y: spawn.y * TILE_PX + TILE_PX / 2,
        gridX: spawn.x,
        gridY: spawn.y,
        targetGridX: spawn.x,
        targetGridY: spawn.y,
        speed,
        direction: 'left',
        mode: 'wander',
        moving: false,
      });
    }
  }

  private initItems(): void {
    for (let i = 0; i < MAX_ITEMS; i++) {
      this.spawnItem();
    }
  }

  // ===== 게임 루프 =====

  private gameLoop(timestamp: number): void {
    if (!this.isRunning) return;

    const dt = this.lastFrameTime === 0 ? 0 : (timestamp - this.lastFrameTime) / 1000;
    this.lastFrameTime = timestamp;
    const cappedDt = Math.min(dt, 0.1);

    this.update(cappedDt);
    this.render();

    this.animFrameId = requestAnimationFrame((t) => this.gameLoop(t));
  }

  private update(dt: number): void {
    if (dt <= 0) return;

    this.timeRemaining -= dt;
    if (this.timeRemaining <= 0) {
      this.timeRemaining = 0;
      this.endGame(false);
      return;
    }

    this.goalPulse += dt * 3;

    // 플레이어 무적 타이머
    if (this.player.invincibleTimer > 0) {
      this.player.invincibleTimer -= dt;
      if (this.player.invincibleTimer < 0) this.player.invincibleTimer = 0;
    }

    this.movePlayer(dt);
    this.updateMonsters(dt);
    this.checkItemPickup();
    this.checkGoalDelivery();
    this.checkMonsterCollision();
    this.updateHUD();
  }

  // ===== 플레이어 이동 (이산 그리드 기반) =====

  private movePlayer(dt: number): void {
    if (this.player.moving) {
      // 타일 간 이동 중: 180도 반전만 허용
      if (
        this.desiredDirection &&
        this.desiredDirection === OPPOSITES[this.player.direction]
      ) {
        // 역방향 전환 — 출발 타일로 되돌아감
        this.player.targetGridX = this.player.gridX;
        this.player.targetGridY = this.player.gridY;
        this.player.direction = this.desiredDirection;
      }
      this.interpolatePlayer(dt);
      return;
    }

    // 타일 중앙에 도착 — 다음 방향 결정
    if (!this.desiredDirection) return;

    let nextDir: Direction | null = null;

    // 1) 원하는 방향이 이동 가능하면 채택
    const dOffset = DIR_OFFSETS[this.desiredDirection];
    if (this.isWalkable(this.player.gridX + dOffset.dx, this.player.gridY + dOffset.dy)) {
      nextDir = this.desiredDirection;
    }

    // 2) 원하는 방향이 막히면 현재 진행 방향으로 자동 계속
    if (!nextDir) {
      const cOffset = DIR_OFFSETS[this.player.direction];
      if (this.isWalkable(this.player.gridX + cOffset.dx, this.player.gridY + cOffset.dy)) {
        nextDir = this.player.direction;
      }
    }

    if (nextDir) {
      const offset = DIR_OFFSETS[nextDir];
      this.player.targetGridX = this.player.gridX + offset.dx;
      this.player.targetGridY = this.player.gridY + offset.dy;
      this.player.direction = nextDir;
      this.player.moving = true;
      this.interpolatePlayer(dt);
    }
  }

  private interpolatePlayer(dt: number): void {
    const targetX = this.player.targetGridX * TILE_PX + TILE_PX / 2;
    const targetY = this.player.targetGridY * TILE_PX + TILE_PX / 2;

    const dx = targetX - this.player.x;
    const dy = targetY - this.player.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const step = PLAYER_SPEED * dt;

    if (dist <= step) {
      // 타일 도착
      this.player.x = targetX;
      this.player.y = targetY;
      this.player.gridX = this.player.targetGridX;
      this.player.gridY = this.player.targetGridY;
      this.player.moving = false;
    } else {
      // 이동 보간 — 단일 축만 이동 (대각선 방지)
      const offset = DIR_OFFSETS[this.player.direction];
      this.player.x += offset.dx * step;
      this.player.y += offset.dy * step;
    }
  }

  // ===== 몬스터 AI =====

  /** 몬스터가 플레이어를 직선(같은 행 또는 열)으로 감지할 수 있는지 확인 */
  private canSeePlayer(m: Monster): boolean {
    const px = this.player.gridX;
    const py = this.player.gridY;
    const mx = m.gridX;
    const my = m.gridY;

    // 같은 행
    if (my === py) {
      const dist = Math.abs(px - mx);
      if (dist === 0 || dist > CHASE_SIGHT_RANGE) return false;
      const minX = Math.min(mx, px);
      const maxX = Math.max(mx, px);
      for (let x = minX + 1; x < maxX; x++) {
        if (!this.isWalkable(x, my)) return false;
      }
      return true;
    }

    // 같은 열
    if (mx === px) {
      const dist = Math.abs(py - my);
      if (dist === 0 || dist > CHASE_SIGHT_RANGE) return false;
      const minY = Math.min(my, py);
      const maxY = Math.max(my, py);
      for (let y = minY + 1; y < maxY; y++) {
        if (!this.isWalkable(mx, y)) return false;
      }
      return true;
    }

    return false;
  }

  private updateMonsters(dt: number): void {
    for (const m of this.monsters) {
      // 시야 기반 모드 전환: 직선 2타일 내 플레이어 감지 → chase, 벗어나면 → wander
      m.mode = this.canSeePlayer(m) ? 'chase' : 'wander';

      this.moveMonster(m, dt);
    }
  }

  private moveMonster(m: Monster, dt: number): void {
    const targetX = m.targetGridX * TILE_PX + TILE_PX / 2;
    const targetY = m.targetGridY * TILE_PX + TILE_PX / 2;

    const dx = targetX - m.x;
    const dy = targetY - m.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    const step = m.speed * dt;

    if (dist <= step || dist < 1) {
      // 타일 도착 — 다음 방향 결정
      m.x = targetX;
      m.y = targetY;
      m.gridX = m.targetGridX;
      m.gridY = m.targetGridY;

      const nextDir = this.getNextMonsterDirection(m);
      m.direction = nextDir;
      const offset = DIR_OFFSETS[nextDir];
      m.targetGridX = m.gridX + offset.dx;
      m.targetGridY = m.gridY + offset.dy;
    } else {
      m.x += (dx / dist) * step;
      m.y += (dy / dist) * step;
    }
  }

  private getNextMonsterDirection(m: Monster): Direction {
    const allDirs: Direction[] = ['up', 'down', 'left', 'right'];

    // 180도 역방향 금지 (단, 선택지가 하나도 없으면 허용)
    const candidates = allDirs.filter((d) => {
      if (d === OPPOSITES[m.direction]) return false;
      const offset = DIR_OFFSETS[d];
      return this.isWalkable(m.gridX + offset.dx, m.gridY + offset.dy);
    });

    if (candidates.length === 0) {
      // 막다른 길: 역방향 허용
      const reverse = OPPOSITES[m.direction];
      const offset = DIR_OFFSETS[reverse];
      if (this.isWalkable(m.gridX + offset.dx, m.gridY + offset.dy)) {
        return reverse;
      }
      return m.direction; // 완전 갇힌 경우
    }

    if (m.mode === 'chase') {
      // 추적: 플레이어까지 유클리드 거리 최소 방향
      const target = { x: this.player.gridX, y: this.player.gridY };
      let bestDir = candidates[0];
      let bestDist = Infinity;
      for (const d of candidates) {
        const offset = DIR_OFFSETS[d];
        const nx = m.gridX + offset.dx;
        const ny = m.gridY + offset.dy;
        const dist = (nx - target.x) ** 2 + (ny - target.y) ** 2;
        if (dist < bestDist) {
          bestDist = dist;
          bestDir = d;
        }
      }
      return bestDir;
    }

    // 배회: 후보 중 무작위 선택
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  // ===== 충돌 판정 =====

  private checkItemPickup(): void {
    if (this.player.heldItem) return;

    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      if (item.x === this.player.gridX && item.y === this.player.gridY) {
        this.player.heldItem = item;
        this.items.splice(i, 1);

        if (this.collectConfig) {
          // collect 모드: 점수/스크랩 없음
          this.events.push({
            type: 'pickup',
            description: `아이템 획득 (${item.emoji})`,
            scoreChange: 0,
            scrapChange: 0,
          });
        } else {
          const scrapGain = this.modifiers.scrapBonus
            ? Math.floor(item.scrapValue * 0.5)
            : 0;

          this.score += PICKUP_SCORE;
          this.scrap += scrapGain;

          this.events.push({
            type: 'pickup',
            description: `아이템 획득 (${this.tierName(item.tier)})`,
            scoreChange: PICKUP_SCORE,
            scrapChange: scrapGain,
          });
        }

        this.scheduleItemRespawn();
        break;
      }
    }
  }

  private checkGoalDelivery(): void {
    if (!this.player.heldItem) return;

    const tile = this.map[this.player.gridY]?.[this.player.gridX];
    if (tile !== TileType.GOAL) return;

    const item = this.player.heldItem;
    this.player.heldItem = null;

    if (this.collectConfig) {
      // collect 모드: 점수 없이 collectedItems에 추가
      if (item.emoji) {
        this.collectedItems.push(item.emoji);
      }
      this.events.push({
        type: 'deliver',
        description: `아이템 확보 (${item.emoji})`,
        scoreChange: 0,
        scrapChange: 0,
      });
    } else {
      let deliverScore = item.deliverScore;
      if (this.modifiers.scoreBonus) {
        deliverScore = Math.floor(deliverScore * 1.2);
      }

      let scrapGain = item.scrapValue;
      if (this.modifiers.scrapBonus) {
        scrapGain = Math.floor(scrapGain * 1.5);
      }

      this.score += deliverScore;
      this.scrap += scrapGain;

      this.events.push({
        type: 'deliver',
        description: `아이템 납품 (${this.tierName(item.tier)})`,
        scoreChange: deliverScore,
        scrapChange: scrapGain,
      });
    }
  }

  private checkMonsterCollision(): void {
    if (this.player.invincibleTimer > 0) return;

    for (const m of this.monsters) {
      const dx = this.player.x - m.x;
      const dy = this.player.y - m.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < TILE_PX * 0.6) {
        if (this.collectConfig) {
          // collect 모드: 감점 없음, safetyNet=아이템 보호
          const itemDestroyed = this.player.heldItem && !this.modifiers.safetyNet;
          if (itemDestroyed) {
            this.player.heldItem = null;
            this.scheduleItemRespawn();
          }

          this.player.lives--;
          this.livesLost++;
          this.player.invincibleTimer = INVINCIBILITY_DURATION;

          this.events.push({
            type: 'monster_hit',
            description: itemDestroyed ? '몬스터 충돌 (아이템 파괴)' : '몬스터 충돌',
            scoreChange: 0,
            scrapChange: 0,
          });
        } else {
          // score 모드: 감점 + 아이템 파괴
          const penalty = this.modifiers.safetyNet ? -7 : -10;
          this.score += penalty;
          if (this.score < 0) this.score = 0;

          if (this.player.heldItem) {
            this.player.heldItem = null;
            this.scheduleItemRespawn();
          }

          this.player.lives--;
          this.livesLost++;
          this.player.invincibleTimer = INVINCIBILITY_DURATION;

          this.events.push({
            type: 'monster_hit',
            description: '몬스터 충돌',
            scoreChange: penalty,
            scrapChange: 0,
          });
        }

        if (this.player.lives <= 0) {
          this.endGame(true);
          return;
        }

        break;
      }
    }
  }

  // ===== 아이템 스폰 =====

  private spawnItem(): void {
    const emptyTiles = this.getEmptyTiles();
    if (emptyTiles.length === 0) return;

    const pos = emptyTiles[Math.floor(Math.random() * emptyTiles.length)];

    if (this.collectConfig) {
      // collect 모드: 이모지 풀에서 가중치 기반 선택
      const picked = this.pickCollectEmoji();
      const isRequired = this.collectConfig.requiredMissing.includes(picked);
      this.items.push({
        x: pos.x,
        y: pos.y,
        tier: 'white',
        deliverScore: 0,
        scrapValue: 0,
        emoji: picked,
        isRequired,
      });
    } else {
      const tier = this.pickItemTier();
      const config = ITEM_CONFIG[tier];
      this.items.push({
        x: pos.x,
        y: pos.y,
        tier,
        deliverScore: config.deliverScore,
        scrapValue: config.scrapValue,
      });
    }
  }

  private pickCollectEmoji(): string {
    const pool = this.collectConfig!.itemPool;
    const totalWeight = pool.reduce((s, e) => s + e.weight, 0);
    let roll = Math.random() * totalWeight;
    for (const entry of pool) {
      roll -= entry.weight;
      if (roll <= 0) return entry.emoji;
    }
    return pool[pool.length - 1].emoji;
  }

  private scheduleItemRespawn(): void {
    const timer = window.setTimeout(() => {
      if (!this.isRunning) return;
      if (this.items.length < MAX_ITEMS) {
        this.spawnItem();
      }
    }, ITEM_RESPAWN_DELAY * 1000);
    this.itemRespawnTimers.push(timer);
  }

  private getEmptyTiles(): { x: number; y: number }[] {
    const occupied = new Set<string>();
    occupied.add(`${this.player.gridX},${this.player.gridY}`);
    for (const item of this.items) {
      occupied.add(`${item.x},${item.y}`);
    }
    for (const m of this.monsters) {
      occupied.add(`${m.gridX},${m.gridY}`);
    }

    const result: { x: number; y: number }[] = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        if (this.map[y][x] === TileType.EMPTY && !occupied.has(`${x},${y}`)) {
          result.push({ x, y });
        }
      }
    }
    return result;
  }

  private pickItemTier(): ItemTier {
    const totalWeight = ITEM_SPAWN_WEIGHTS.reduce((s, w) => s + w.weight, 0);
    let roll = Math.random() * totalWeight;
    for (const { tier, weight } of ITEM_SPAWN_WEIGHTS) {
      roll -= weight;
      if (roll <= 0) return tier;
    }
    return 'white';
  }

  // ===== 게임 종료 =====

  private endGame(allLivesLost: boolean): void {
    if (!this.isRunning) return;
    this.isRunning = false;
    cancelAnimationFrame(this.animFrameId);
    this.removeInput();

    for (const timer of this.itemRespawnTimers) {
      clearTimeout(timer);
    }

    if (this.collectConfig) {
      // collect 모드: 생존 보너스 없음
      if (allLivesLost) {
        this.events.push({
          type: 'total_wipe',
          description: '전원 사망',
          scoreChange: 0,
          scrapChange: 0,
        });
      }
    } else {
      // score 모드: 생존 보너스
      if (!allLivesLost && this.player.lives > 0) {
        const bonusScore = this.player.lives * 3;
        const bonusScrap = this.player.lives * 5;
        this.score += bonusScore;
        this.scrap += bonusScrap;
        this.events.push({
          type: 'survive_bonus',
          description: `생존 보너스 (잔여 생명 ${this.player.lives})`,
          scoreChange: bonusScore,
          scrapChange: bonusScrap,
        });
      }

      if (allLivesLost) {
        this.events.push({
          type: 'total_wipe',
          description: '전원 사망',
          scoreChange: 0,
          scrapChange: 0,
        });
      }
    }

    const result: MiniGameResult = {
      totalScore: this.score,
      totalScrap: this.scrap,
      events: this.events,
      livesLost: this.livesLost,
      allLivesLost,
      collectedItems: [...this.collectedItems],
    };

    this.onComplete(result);
  }

  // ===== 렌더링 =====

  private render(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    this.renderMap(ctx);
    this.renderGoal(ctx);
    this.renderItems(ctx);
    this.renderMonsters(ctx);
    this.renderPlayer(ctx);
  }

  private renderMap(ctx: CanvasRenderingContext2D): void {
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const tile = this.map[y][x];
        const px = x * TILE_PX;
        const py = y * TILE_PX;

        if (tile === TileType.WALL) {
          ctx.fillStyle = COLORS.wall;
          ctx.fillRect(px, py, TILE_PX, TILE_PX);
          ctx.strokeStyle = COLORS.wallBorder;
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 0.5, py + 0.5, TILE_PX - 1, TILE_PX - 1);
        } else {
          ctx.fillStyle = COLORS.floor;
          ctx.fillRect(px, py, TILE_PX, TILE_PX);
        }

        // 그리드 라인
        ctx.strokeStyle = COLORS.gridLine;
        ctx.lineWidth = 0.5;
        ctx.strokeRect(px, py, TILE_PX, TILE_PX);
      }
    }
  }

  private renderGoal(ctx: CanvasRenderingContext2D): void {
    const pulse = 0.5 + 0.5 * Math.sin(this.goalPulse);

    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        if (this.map[y][x] !== TileType.GOAL) continue;

        const px = x * TILE_PX;
        const py = y * TILE_PX;

        // 바닥
        ctx.fillStyle = COLORS.floor;
        ctx.fillRect(px, py, TILE_PX, TILE_PX);

        // 글로우
        ctx.fillStyle = `rgba(251, 191, 36, ${0.15 + pulse * 0.15})`;
        ctx.fillRect(px, py, TILE_PX, TILE_PX);

        // 보더
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.5 + pulse * 0.5})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 1, py + 1, TILE_PX - 2, TILE_PX - 2);

        // 화살표 아이콘 (납품 지점 표시)
        ctx.fillStyle = COLORS.goal;
        ctx.font = `${TILE_PX * 0.5}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('\u2B07', px + TILE_PX / 2, py + TILE_PX / 2);
      }
    }
  }

  private renderItems(ctx: CanvasRenderingContext2D): void {
    for (const item of this.items) {
      const px = item.x * TILE_PX + TILE_PX / 2;
      const py = item.y * TILE_PX + TILE_PX / 2;

      if (this.collectConfig && item.emoji) {
        // collect 모드: 이모지 렌더
        const radius = TILE_PX * 0.3;

        if (item.isRequired) {
          // 필수 미획득 아이템: 골든 글로우 + 펄스
          const pulse = 0.5 + 0.5 * Math.sin(this.goalPulse * 1.5);
          const grad = ctx.createRadialGradient(px, py, 0, px, py, radius + 8);
          grad.addColorStop(0, `rgba(251, 191, 36, ${0.4 + pulse * 0.2})`);
          grad.addColorStop(1, 'transparent');
          ctx.fillStyle = grad;
          ctx.fillRect(px - radius - 8, py - radius - 8, (radius + 8) * 2, (radius + 8) * 2);

          // 골든 보더
          ctx.beginPath();
          ctx.arc(px, py, radius + 2, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(251, 191, 36, ${0.6 + pulse * 0.4})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          // 일반 아이템: 반투명 글로우
          ctx.beginPath();
          ctx.arc(px, py, radius + 4, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
          ctx.fill();
        }

        // 이모지 텍스트
        ctx.font = `${TILE_PX * 0.55}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff';
        ctx.fillText(item.emoji, px, py);
      } else {
        // score 모드: 원형 + 점수
        const color = ITEM_CONFIG[item.tier].color;
        const radius = TILE_PX * 0.25;

        ctx.beginPath();
        ctx.arc(px, py, radius + 4, 0, Math.PI * 2);
        ctx.fillStyle = `${color}33`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        ctx.fillStyle = '#000';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${item.deliverScore}`, px, py);
      }
    }
  }

  private renderMonsters(ctx: CanvasRenderingContext2D): void {
    for (const m of this.monsters) {
      // 몬스터 본체 (유령 형태)
      ctx.fillStyle = COLORS.monster;
      const r = TILE_PX * 0.35;

      // 상반부: 반원
      ctx.beginPath();
      ctx.arc(m.x, m.y - r * 0.1, r, Math.PI, 0, false);
      // 하반부: 물결
      const bottom = m.y - r * 0.1 + r;
      ctx.lineTo(m.x + r, bottom);
      const waveCount = 3;
      const waveWidth = (2 * r) / waveCount;
      for (let i = 0; i < waveCount; i++) {
        const wx = m.x + r - (i + 0.5) * waveWidth;
        const wy = i % 2 === 0 ? bottom + r * 0.3 : bottom;
        ctx.quadraticCurveTo(
          m.x + r - i * waveWidth, i % 2 === 0 ? bottom : bottom + r * 0.3,
          wx, wy,
        );
      }
      ctx.lineTo(m.x - r, bottom);
      ctx.closePath();
      ctx.fill();

      // 눈
      ctx.fillStyle = COLORS.monsterEyes;
      const eyeR = r * 0.2;
      ctx.beginPath();
      ctx.arc(m.x - r * 0.3, m.y - r * 0.2, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(m.x + r * 0.3, m.y - r * 0.2, eyeR, 0, Math.PI * 2);
      ctx.fill();

      // 눈동자
      ctx.fillStyle = '#333';
      const pupilR = eyeR * 0.5;
      const pupilOffset = DIR_OFFSETS[m.direction];
      ctx.beginPath();
      ctx.arc(
        m.x - r * 0.3 + pupilOffset.dx * 2,
        m.y - r * 0.2 + pupilOffset.dy * 2,
        pupilR, 0, Math.PI * 2,
      );
      ctx.fill();
      ctx.beginPath();
      ctx.arc(
        m.x + r * 0.3 + pupilOffset.dx * 2,
        m.y - r * 0.2 + pupilOffset.dy * 2,
        pupilR, 0, Math.PI * 2,
      );
      ctx.fill();
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D): void {
    const isInvincible = this.player.invincibleTimer > 0;
    // 무적 시 깜빡임
    if (isInvincible && Math.floor(this.player.invincibleTimer * 8) % 2 === 0) {
      ctx.globalAlpha = 0.3;
    }

    const r = TILE_PX * 0.35;

    // 본체
    ctx.fillStyle = isInvincible ? COLORS.playerInvincible : COLORS.player;
    ctx.beginPath();
    ctx.arc(this.player.x, this.player.y, r, 0, Math.PI * 2);
    ctx.fill();

    // 방향 표시 (삼각형)
    const dir = this.player.direction;
    const offset = DIR_OFFSETS[dir];
    ctx.fillStyle = '#1a1a2e';
    ctx.beginPath();
    const tipX = this.player.x + offset.dx * r * 0.8;
    const tipY = this.player.y + offset.dy * r * 0.8;
    const perpX = -offset.dy;
    const perpY = offset.dx;
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(
      this.player.x + perpX * r * 0.3 - offset.dx * r * 0.2,
      this.player.y + perpY * r * 0.3 - offset.dy * r * 0.2,
    );
    ctx.lineTo(
      this.player.x - perpX * r * 0.3 - offset.dx * r * 0.2,
      this.player.y - perpY * r * 0.3 - offset.dy * r * 0.2,
    );
    ctx.closePath();
    ctx.fill();

    // 들고 있는 아이템 표시
    if (this.player.heldItem) {
      if (this.collectConfig && this.player.heldItem.emoji) {
        // collect 모드: 이모지 표시
        ctx.font = `${TILE_PX * 0.35}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff';
        ctx.fillText(
          this.player.heldItem.emoji,
          this.player.x + offset.dx * r * 1.3,
          this.player.y + offset.dy * r * 1.3,
        );
      } else {
        const color = ITEM_CONFIG[this.player.heldItem.tier].color;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(
          this.player.x + offset.dx * r * 1.2,
          this.player.y + offset.dy * r * 1.2,
          TILE_PX * 0.15, 0, Math.PI * 2,
        );
        ctx.fill();
      }
    }

    ctx.globalAlpha = 1;
  }

  // ===== HUD 업데이트 =====

  private updateHUD(): void {
    const hearts = '\u2764\uFE0F'.repeat(this.player.lives);
    const deadHearts = '\u{1F5A4}'.repeat(
      (this.modifiers.extraLife ? 4 : 3) - this.player.lives,
    );
    const timer = Math.ceil(this.timeRemaining);

    if (this.collectConfig) {
      // collect 모드 HUD
      this.hudEl.innerHTML = `
        <span class="hud-lives">${hearts}${deadHearts}</span>
        <span class="hud-timer">${timer}s</span>
        <span class="hud-collected">\u{1F4E6} ${this.collectedItems.length}\uAC1C \uD655\uBCF4</span>
      `;

      if (this.player.heldItem && this.player.heldItem.emoji) {
        const isReq = this.player.heldItem.isRequired;
        const reqTag = isReq ? ' <span style="color:#fbbf24; font-weight:bold;">[필수!]</span>' : '';
        this.hudItemEl.innerHTML = `
          소지: <span style="font-size:1.2em;">${this.player.heldItem.emoji}</span>${reqTag}
          \u2192 추출 지점으로!
        `;
      } else {
        this.hudItemEl.innerHTML = '소지: 없음 \u2014 아이템을 주워보세요';
      }
    } else {
      // score 모드 HUD
      this.hudEl.innerHTML = `
        <span class="hud-lives">${hearts}${deadHearts}</span>
        <span class="hud-timer">${timer}s</span>
        <span class="hud-score">${this.score}\uC810</span>
        <span class="hud-scrap">${this.scrap} \uC2A4\uD06C\uB7A9</span>
      `;

      if (this.player.heldItem) {
        const tier = this.player.heldItem.tier;
        const color = ITEM_CONFIG[tier].color;
        this.hudItemEl.innerHTML = `
          소지: <span style="color:${color}; font-weight:bold;">${this.tierName(tier)} (${this.player.heldItem.deliverScore}점)</span>
          \u2192 목표 지점으로!
        `;
      } else {
        this.hudItemEl.innerHTML = '소지: 없음 \u2014 아이템을 주워보세요';
      }
    }
  }

  // ===== 입력 처리 =====

  private setupInput(): void {
    this.keydownHandler = (e: KeyboardEvent) => {
      let dir: Direction | null = null;
      switch (e.key) {
        case 'ArrowUp': case 'w': case 'W': dir = 'up'; break;
        case 'ArrowDown': case 's': case 'S': dir = 'down'; break;
        case 'ArrowLeft': case 'a': case 'A': dir = 'left'; break;
        case 'ArrowRight': case 'd': case 'D': dir = 'right'; break;
      }
      if (dir) {
        e.preventDefault();
        this.desiredDirection = dir;
      }
    };
    window.addEventListener('keydown', this.keydownHandler);

    // 터치
    this.touchStartHandler = (e: TouchEvent) => {
      const touch = e.touches[0];
      this.touchStartPos = { x: touch.clientX, y: touch.clientY };
    };
    this.touchEndHandler = (e: TouchEvent) => {
      if (!this.touchStartPos) return;
      const touch = e.changedTouches[0];
      const dx = touch.clientX - this.touchStartPos.x;
      const dy = touch.clientY - this.touchStartPos.y;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);
      const threshold = 20;

      if (absDx < threshold && absDy < threshold) return;

      let dir: Direction;
      if (absDx > absDy) {
        dir = dx > 0 ? 'right' : 'left';
      } else {
        dir = dy > 0 ? 'down' : 'up';
      }

      this.desiredDirection = dir;
      this.touchStartPos = null;
    };
    window.addEventListener('touchstart', this.touchStartHandler, { passive: true });
    window.addEventListener('touchend', this.touchEndHandler, { passive: true });
  }

  private removeInput(): void {
    if (this.keydownHandler) {
      window.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }
    if (this.touchStartHandler) {
      window.removeEventListener('touchstart', this.touchStartHandler);
      this.touchStartHandler = null;
    }
    if (this.touchEndHandler) {
      window.removeEventListener('touchend', this.touchEndHandler);
      this.touchEndHandler = null;
    }
  }

  // ===== 헬퍼 =====

  private isWalkable(gx: number, gy: number): boolean {
    if (gx < 0 || gx >= GRID_SIZE || gy < 0 || gy >= GRID_SIZE) return false;
    return this.map[gy][gx] !== TileType.WALL;
  }

  private tierName(tier: ItemTier): string {
    switch (tier) {
      case 'white': return '\uD770\uC0C9';
      case 'blue': return '\uD30C\uB780\uC0C9';
      case 'yellow': return '\uB178\uB780\uC0C9';
    }
  }
}

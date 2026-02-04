import { BaseGame, generateChoices } from '../../engine/base-game';
import { DungeonNode, GAME_CONFIG, UpgradeType, WorkshopNode } from '../../engine/types';
import { MiniGameResult, MiniGameModifiers, CollectModeConfig, CollectItemEntry } from '../../engine/mini-game';
import {
  ItemHunterState,
  ITEM_POOL,
  UPGRADE_RECIPES,
  getItemDropRange,
  getTotalItemCount,
  getWorkshopItemThreshold,
  getRecipeItems,
  pickRandomFromInventory,
  pickRandomItems,
  hasAllItems,
  removeItems,
} from './types';

export class ItemHunterGame extends BaseGame<ItemHunterState> {
  getGameId(): string {
    return 'item-hunter';
  }

  protected createInitialState(): ItemHunterState {
    const base = super.createInitialState();

    // 필수 아이템 개수 = 지역 + 1
    const requiredItems = pickRandomItems(base.minDanger + 1);

    // 고정 정비소 노드 추가
    const workshopNode: WorkshopNode = {
      type: 'workshop',
      name: '정비소',
      description: '아이템 납품 및 장비 정비',
    };

    return {
      ...base,
      money: 0,
      scrapValue: 0,
      inventory: {},
      discovered: [],
      requiredItems,
      area: base.minDanger,
      maxArea: base.minDanger,
      startHighScore: base.highScore,
      gameCleared: false,
      lastRequiredFound: [],
      lastDungeonResult: null,
      lastItemCount: 0,
      lastDungeonDanger: 0,
      workshopSubmitted: false,
      showMiniGame: false,
      miniGameDanger: 1,
      currentChoices: [...base.currentChoices, workshopNode],
    };
  }

  // 던전: 실패 / 대박 / 성공 3가지 결과
  protected processDungeon(node: DungeonNode): void {
    // 필수 아이템 중 아직 미보유인 것 스냅샷
    const missingBefore = new Set(
      this.state.requiredItems.filter((item) => (this.state.inventory[item] || 0) === 0)
    );

    // 1. 실패 판정 (공용 전멸 확률: 위험도 × 5% − 감소치)
    const baseFailChance = node.danger * GAME_CONFIG.WIPE_CHANCE_PER_DANGER;
    const failChance = Math.max(0, baseFailChance - this.state.wipeChanceReduction);
    const isFail = Math.random() < failChance;

    if (isFail) {
      // 실패: 아이템 획득 X, 오염도 대폭 증가, 인벤토리 전소
      this.state.lastDungeonResult = 'fail';
      this.state.lastItemCount = 0;
      this.state.lastDungeonDanger = node.danger;
      this.state.inventory = {};

      const pollutionMin = node.danger * GAME_CONFIG.POLLUTION_MIN_BASE + 10;
      const pollutionMax = node.danger * GAME_CONFIG.POLLUTION_MAX_SCALE + GAME_CONFIG.POLLUTION_MAX_BASE + 10;
      const pollutionGain = Math.floor(Math.random() * (pollutionMax - pollutionMin + 1)) + pollutionMin;
      this.state.pollution += pollutionGain;

      if (this.state.pollution > this.state.maxPollution) {
        this.state.pollution = this.state.maxPollution;
      }
      return;
    }

    // 2. 대박 판정
    const jackpotChance = GAME_CONFIG.BASE_JACKPOT_CHANCE + this.state.jackpotChance;
    const isJackpot = Math.random() < jackpotChance;

    this.state.lastDungeonResult = isJackpot ? 'jackpot' : 'success';

    // 3. 아이템 획득 (위험도별 드롭 테이블)
    const drop = getItemDropRange(node.danger);
    const minItems = isJackpot ? drop.jackpotMin : drop.normalMin;
    const maxItems = isJackpot ? drop.jackpotMax : drop.normalMax;
    const itemCount = Math.floor(Math.random() * (maxItems - minItems + 1)) + minItems;
    this.state.lastItemCount = itemCount;
    this.state.lastDungeonDanger = node.danger;

    for (let i = 0; i < itemCount; i++) {
      const item = ITEM_POOL[Math.floor(Math.random() * ITEM_POOL.length)];
      this.state.inventory[item] = (this.state.inventory[item] || 0) + 1;

      if (!this.state.discovered.includes(item)) {
        this.state.discovered.push(item);
      }
    }

    // 대박 보너스: 미보유 필수 아이템 1종 보장 지급
    if (isJackpot) {
      const missingRequired = this.state.requiredItems.filter(
        (item) => (this.state.inventory[item] || 0) === 0
      );
      if (missingRequired.length > 0) {
        const bonus = missingRequired[Math.floor(Math.random() * missingRequired.length)];
        this.state.inventory[bonus] = (this.state.inventory[bonus] || 0) + 1;
        if (!this.state.discovered.includes(bonus)) {
          this.state.discovered.push(bonus);
        }
      }
    }

    // 새로 확보된 필수 아이템 추적 (연출용)
    this.state.lastRequiredFound = [...missingBefore].filter(
      (item) => (this.state.inventory[item] || 0) > 0
    );

    // 4. 컬렉션 완성 체크
    if (this.state.discovered.length >= ITEM_POOL.length) {
      this.state.gameCleared = true;
      this.state.gameOver = true;
      this.state.gameOverReason = '컬렉션을 완성했습니다!';
      return;
    }

    // 5. 오염도 (대박 시 면제)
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

  // 정비소: 오염도 초기화 (인벤토리는 납품 후 초기화)
  protected processWorkshop(): void {
    this.state.pollution = 0;
    this.state.workshopSubmitted = false;
  }

  // 노드 선택: 던전(→ 미니게임) 또는 정비소
  selectNode(index: number): void {
    if (this.state.gameOver) return;
    if (this.state.showMiniGame) return;
    if (this.state.showUpgradeScreen) return;
    if (index < 0 || index >= this.state.currentChoices.length) return;

    this.state.lastRequiredFound = [];
    this.state.lastDungeonResult = null;
    this.state.lastItemCount = 0;
    this.state.lastDungeonDanger = 0;

    const selected = this.state.currentChoices[index];

    switch (selected.type) {
      case 'dungeon': {
        const dungeonNode = selected as DungeonNode;
        this.state.showMiniGame = true;
        this.state.miniGameDanger = dungeonNode.danger;
        this.emitState();
        return;
      }
      case 'workshop':
        this.processWorkshop();
        this.state.dungeonOnlyStreak = 0;
        this.state.forceDungeonOnly = true;
        this.state.showUpgradeScreen = true;
        this.emitState();
        return;
    }
  }

  // === 미니게임 결과 처리 ===

  processMiniGameResult(result: MiniGameResult): void {
    this.state.showMiniGame = false;

    // 필수 아이템 미보유 스냅샷
    const missingBefore = new Set(
      this.state.requiredItems.filter((item) => (this.state.inventory[item] || 0) === 0),
    );

    if (result.allLivesLost) {
      // 전멸: 인벤토리 전소 + 오염도 증가
      this.state.lastDungeonResult = 'fail';
      this.state.lastItemCount = 0;
      this.state.lastDungeonDanger = this.state.miniGameDanger;
      this.state.inventory = {};

      const danger = this.state.miniGameDanger;
      const pollutionMin = danger * GAME_CONFIG.POLLUTION_MIN_BASE + 10;
      const pollutionMax = danger * GAME_CONFIG.POLLUTION_MAX_SCALE + GAME_CONFIG.POLLUTION_MAX_BASE + 10;
      const pollutionGain = Math.floor(Math.random() * (pollutionMax - pollutionMin + 1)) + pollutionMin;
      this.state.pollution = Math.min(this.state.maxPollution, this.state.pollution + pollutionGain);
    } else {
      // 생존: 수집 아이템을 인벤토리에 추가
      const collected = result.collectedItems;
      this.state.lastItemCount = collected.length;
      this.state.lastDungeonDanger = this.state.miniGameDanger;

      // 대박 판정: 수집한 아이템 수가 해당 위험도 jackpotMin 이상
      const drop = getItemDropRange(this.state.miniGameDanger);
      const isJackpot = collected.length >= drop.jackpotMin;
      this.state.lastDungeonResult = isJackpot ? 'jackpot' : 'success';

      for (const emoji of collected) {
        this.state.inventory[emoji] = (this.state.inventory[emoji] || 0) + 1;
        if (!this.state.discovered.includes(emoji)) {
          this.state.discovered.push(emoji);
        }
      }

      // 대박 보너스: 미보유 필수 아이템 1종 보장 지급
      if (isJackpot) {
        const missingRequired = this.state.requiredItems.filter(
          (item) => (this.state.inventory[item] || 0) === 0,
        );
        if (missingRequired.length > 0) {
          const bonus = missingRequired[Math.floor(Math.random() * missingRequired.length)];
          this.state.inventory[bonus] = (this.state.inventory[bonus] || 0) + 1;
          if (!this.state.discovered.includes(bonus)) {
            this.state.discovered.push(bonus);
          }
        }
      }

      // 새로 확보된 필수 아이템 추적 (연출용)
      this.state.lastRequiredFound = [...missingBefore].filter(
        (item) => (this.state.inventory[item] || 0) > 0,
      );

      // 컬렉션 완성 체크
      if (this.state.discovered.length >= ITEM_POOL.length) {
        this.state.gameCleared = true;
        this.state.gameOver = true;
        this.state.gameOverReason = '컬렉션을 완성했습니다!';
        this.emitState();
        return;
      }

      // 오염도 (대박 시 면제)
      if (!isJackpot) {
        const danger = this.state.miniGameDanger;
        const pollutionMin = danger * GAME_CONFIG.POLLUTION_MIN_BASE;
        const pollutionMax = danger * GAME_CONFIG.POLLUTION_MAX_SCALE + GAME_CONFIG.POLLUTION_MAX_BASE;
        const pollutionGain = Math.floor(Math.random() * (pollutionMax - pollutionMin + 1)) + pollutionMin;
        this.state.pollution = Math.min(this.state.maxPollution, this.state.pollution + pollutionGain);
      }
    }

    this.state.dungeonOnlyStreak++;
    this.state.forceDungeonOnly = false;

    if (!this.state.gameOver) {
      this.advanceTurn();
    } else {
      this.emitState();
    }
  }

  // === 미니게임 모디파이어 ===

  getMiniGameModifiers(): MiniGameModifiers {
    return {
      safetyNet: this.hasUpgrade('flashlight'),
      scrapBonus: false,
      scoreBonus: false,
      extraLife: this.hasUpgrade('lantern'),
      revivalProtocol: false,
      luckyCharm: this.hasUpgrade('jackpot_chance'),
    };
  }

  // === collect 모드 설정 생성 ===

  getCollectConfig(): CollectModeConfig {
    const missingRequired = this.state.requiredItems.filter(
      (item) => (this.state.inventory[item] || 0) === 0,
    );
    const missingSet = new Set(missingRequired);

    const requiredWeight = this.state.miniGameDanger + 2;
    const itemPool: CollectItemEntry[] = ITEM_POOL.map((emoji) => ({
      emoji,
      weight: missingSet.has(emoji) ? requiredWeight : 1,
    }));

    return {
      itemPool,
      requiredMissing: missingRequired,
    };
  }

  // === 헬퍼 ===

  private hasUpgrade(id: string): boolean {
    return this.state.upgrades.some((u) => u.id === id && u.purchased);
  }

  // 업그레이드: 돈 대신 아이템 레시피 (납품 완료 후에만 가능)
  purchaseUpgrade(upgradeId: UpgradeType): boolean {
    if (!this.state.workshopSubmitted) return false;

    const upgrade = this.state.upgrades.find((u) => u.id === upgradeId);
    if (!upgrade) return false;

    // antidote 소지 체크
    if (upgradeId === 'antidote') {
      if (this.state.antidoteCount > 0) return false;
    } else if (upgrade.purchased) {
      return false;
    }

    // 레시피 아이템 확인
    const recipe = UPGRADE_RECIPES[upgradeId];
    if (!recipe || !hasAllItems(this.state.inventory, recipe)) {
      return false;
    }

    // 아이템 소모
    removeItems(this.state.inventory, recipe);
    upgrade.purchased = true;
    this.applyUpgradeEffect(upgradeId);
    this.emitState();
    return true;
  }

  // 필수 아이템 납품
  submitRequired(): void {
    if (this.state.workshopSubmitted) return;
    if (!hasAllItems(this.state.inventory, this.state.requiredItems)) return;

    removeItems(this.state.inventory, this.state.requiredItems);
    this.state.workshopSubmitted = true;
    this.emitState();
  }

  // threshold 납품: 무작위 N개 제거 (레시피 아이템 우선 보호)
  submitThreshold(): void {
    if (this.state.workshopSubmitted) return;
    const threshold = getWorkshopItemThreshold(this.state.area);
    const totalItems = getTotalItemCount(this.state.inventory);
    if (totalItems < threshold) return;

    const protectedSet = getRecipeItems();
    const toRemove = pickRandomFromInventory(this.state.inventory, threshold, protectedSet);
    removeItems(this.state.inventory, toRemove);
    this.state.workshopSubmitted = true;
    this.emitState();
  }

  // 정비소 떠나기 (납품 완료 후)
  leaveWorkshop(): void {
    if (!this.state.workshopSubmitted) return;

    this.state.inventory = {};

    // 지역 진행
    if (this.state.minDanger < GAME_CONFIG.MAX_DANGER) {
      this.state.minDanger++;
    }
    this.state.area = this.state.minDanger;
    if (this.state.area > this.state.maxArea) {
      this.state.maxArea = this.state.area;
    }

    // 새 필수 아이템 생성 (지역 + 1)
    this.state.requiredItems = pickRandomItems(this.state.area + 1);

    this.state.showUpgradeScreen = false;
    this.advanceTurn();
  }

  // 선택지: 던전 only + 고정 정비소
  protected advanceTurn(): void {
    this.state.turn++;
    this.updateHighScore();

    const previousChoices = this.state.currentChoices;
    const dungeonChoices = generateChoices({
      count: this.state.choiceCount,
      dangerLevel: this.state.minDanger,
      forceDungeonOnly: true,
      dungeonOnlyStreak: this.state.dungeonOnlyStreak,
      pollution: this.state.pollution,
      money: 0,
      previousChoices,
    });

    // 고정 정비소 노드
    const workshopNode: WorkshopNode = {
      type: 'workshop',
      name: '정비소',
      description: '아이템 납품 및 장비 정비',
    };

    this.state.currentChoices = [...dungeonChoices, workshopNode];

    const result = this.checkGameOver();
    if (result.isOver) {
      this.state.gameOver = true;
      this.state.gameOverReason = result.reason;
    }

    this.emitState();
  }

  // 최고 기록 = 최고 도달 지역
  protected updateHighScore(): void {
    const wasRecord = this.state.highScore > this.state.startHighScore;
    if (this.state.maxArea > this.state.highScore) {
      this.state.highScore = this.state.maxArea;
      this.saveHighScore(this.state.maxArea);
    }
    this.state.isNewRecord = !wasRecord && this.state.highScore > this.state.startHighScore;
  }
}

import { BaseGame, createNode } from '../../engine/base-game';
import { DungeonNode, GAME_CONFIG, ShopNode, UpgradeType, WorkshopNode } from '../../engine/types';
import {
  ItemHunterShopState,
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

export class ItemHunterShopGame extends BaseGame<ItemHunterShopState> {
  getGameId(): string {
    return 'item-hunter-shop';
  }

  protected createInitialState(): ItemHunterShopState {
    const base = super.createInitialState();

    const requiredItems = pickRandomItems(base.minDanger + 1);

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
      showShopScreen: false,
      shopMissStreak: 0,
      currentChoices: [...base.currentChoices, workshopNode],
    };
  }

  // 던전: 실패 / 대박 / 성공 3가지 결과 (item-hunter 동일)
  protected processDungeon(node: DungeonNode): void {
    const missingBefore = new Set(
      this.state.requiredItems.filter((item) => (this.state.inventory[item] || 0) === 0)
    );

    // 1. 실패 판정
    const baseFailChance = node.danger * GAME_CONFIG.WIPE_CHANCE_PER_DANGER;
    const failChance = Math.max(0, baseFailChance - this.state.wipeChanceReduction);
    const isFail = Math.random() < failChance;

    if (isFail) {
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

    // 3. 아이템 획득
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

    // 새로 확보된 필수 아이템 추적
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

  // 정비소: 오염도 초기화만
  protected processWorkshop(): void {
    this.state.pollution = 0;
    this.state.workshopSubmitted = false;
  }

  // 노드 선택: 던전 / 정비소 / 상점
  selectNode(index: number): void {
    if (this.state.gameOver) return;
    if (index < 0 || index >= this.state.currentChoices.length) return;

    this.state.lastRequiredFound = [];
    this.state.lastDungeonResult = null;
    this.state.lastItemCount = 0;
    this.state.lastDungeonDanger = 0;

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
        return;
      case 'shop':
        this.state.showShopScreen = true;
        this.emitState();
        return;
    }

    if (!this.state.gameOver) {
      this.advanceTurn();
    } else {
      this.emitState();
    }
  }

  // 업그레이드: 상점에서만 가능 (workshopSubmitted 가드 없음)
  purchaseUpgrade(upgradeId: UpgradeType): boolean {
    const upgrade = this.state.upgrades.find((u) => u.id === upgradeId);
    if (!upgrade) return false;

    if (upgradeId === 'antidote') {
      if (this.state.antidoteCount > 0) return false;
    } else if (upgrade.purchased) {
      return false;
    }

    const recipe = UPGRADE_RECIPES[upgradeId];
    if (!recipe || !hasAllItems(this.state.inventory, recipe)) {
      return false;
    }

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

    if (this.state.minDanger < GAME_CONFIG.MAX_DANGER) {
      this.state.minDanger++;
    }
    this.state.area = this.state.minDanger;
    if (this.state.area > this.state.maxArea) {
      this.state.maxArea = this.state.area;
    }

    this.state.requiredItems = pickRandomItems(this.state.area + 1);

    this.state.showUpgradeScreen = false;
    this.advanceTurn();
  }

  // 상점 떠나기 (업그레이드 후)
  leaveShop(): void {
    this.state.showShopScreen = false;
    this.advanceTurn();
  }

  // 선택지: 던전 + 상점(확률) + 고정 정비소
  protected advanceTurn(): void {
    this.state.turn++;
    this.updateHighScore();

    const choices: (DungeonNode | ShopNode)[] = [];
    const usedDangers = new Set<number>();
    const totalItems = getTotalItemCount(this.state.inventory);
    const shopAllowed = totalItems > 4;
    let shopPlaced = false;

    // 연속 3턴 미등장 시 강제 등장
    const forceShop = shopAllowed && this.state.shopMissStreak >= 3;

    for (let i = 0; i < this.state.choiceCount; i++) {
      // 상점: 1/4 확률 (던전 3 : 상점 1), 턴당 최대 1회, 3턴 미등장 시 강제
      if (shopAllowed && !shopPlaced && (forceShop || Math.random() < 1 / 4)) {
        choices.push({
          type: 'shop',
          name: '상점',
          description: '아이템으로 장비를 구매한다',
        } as ShopNode);
        shopPlaced = true;
      } else {
        const node = createNode('dungeon', this.state.minDanger, usedDangers);
        if (node.type === 'dungeon') {
          usedDangers.add((node as DungeonNode).danger);
        }
        choices.push(node as DungeonNode);
      }
    }

    // 미등장 카운트 갱신
    if (shopAllowed) {
      this.state.shopMissStreak = shopPlaced ? 0 : this.state.shopMissStreak + 1;
    }

    // 고정 정비소 노드
    const workshopNode: WorkshopNode = {
      type: 'workshop',
      name: '정비소',
      description: '아이템 납품 및 장비 정비',
    };

    this.state.currentChoices = [...choices, workshopNode];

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

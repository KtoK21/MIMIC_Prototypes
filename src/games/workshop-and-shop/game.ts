import { BaseGame, getRandomNodeType, createNode } from '../../engine/base-game';
import { DungeonNode, NodeInfo, NodeType, UpgradeType } from '../../engine/types';
import { WorkshopShopState, getRequiredVisits } from './types';

export class WorkshopShopGame extends BaseGame<WorkshopShopState> {
  getGameId(): string {
    return 'workshop-and-shop';
  }

  protected createInitialState(): WorkshopShopState {
    const base = super.createInitialState();
    return {
      ...base,
      workshopVisits: 0,
    };
  }

  // 정비소: 스크랩→돈, 오염→0, 위험도 상승. 업그레이드 없음.
  protected processWorkshop(): void {
    super.processWorkshop();
    this.state.workshopVisits++;
  }

  // selectNode: 정비소는 바로 턴 진행, 상점은 업그레이드 화면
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
        // 업그레이드 화면 없이 바로 턴 진행
        break;
      case 'shop':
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

  // 업그레이드 구매: 해금 티어 확인
  purchaseUpgrade(upgradeId: UpgradeType): boolean {
    const required = getRequiredVisits(upgradeId);
    if (this.state.workshopVisits < required) {
      return false;
    }
    return super.purchaseUpgrade(upgradeId);
  }

  // 선택지 생성: shop 포함
  protected advanceTurn(): void {
    this.state.turn++;
    this.updateHighScore();

    const previousChoices = this.state.currentChoices;
    this.state.currentChoices = this.generateChoicesWithShop(previousChoices);

    const result = this.checkGameOver();
    if (result.isOver) {
      this.state.gameOver = true;
      this.state.gameOverReason = result.reason;
    }

    this.emitState();
  }

  private generateChoicesWithShop(previousChoices: NodeInfo[]): NodeInfo[] {
    const { choiceCount, minDanger, forceDungeonOnly, pollution, money } = this.state;
    const choices: NodeInfo[] = [];
    const usedDangers = new Set<number>();

    // 정비소 방문 직후: 모든 선택지 던전
    if (forceDungeonOnly) {
      for (let i = 0; i < choiceCount; i++) {
        const node = createNode('dungeon', minDanger, usedDangers);
        if (node.type === 'dungeon') {
          usedDangers.add(node.danger);
        }
        choices.push(node);
      }
      return choices;
    }

    // 이전 선택지에서 타입 수집 (연속 등장 방지)
    const prevTypes = new Set<NodeType>();
    for (const prev of previousChoices) {
      prevTypes.add(prev.type);
    }

    const allowedTypes: NodeType[] = ['dungeon'];
    if (pollution > 0 && !prevTypes.has('workshop')) {
      allowedTypes.push('workshop');
    }
    if (money > 0 && !prevTypes.has('shop')) {
      allowedTypes.push('shop');
    }

    // 던전 중복 허용, 비던전(정비소/상점)은 같은 턴 내 1회만
    const usedNonDungeon = new Set<NodeType>();

    for (let i = 0; i < choiceCount; i++) {
      const currentAllowed = allowedTypes.filter((t) => t === 'dungeon' || !usedNonDungeon.has(t));
      const effectiveAllowed = currentAllowed.length > 0 ? currentAllowed : ['dungeon'] as NodeType[];

      const type = getRandomNodeType(effectiveAllowed);
      if (type !== 'dungeon') {
        usedNonDungeon.add(type);
      }

      const node = createNode(type, minDanger, usedDangers);
      if (node.type === 'dungeon') {
        usedDangers.add(node.danger);
      }
      choices.push(node);
    }

    return choices;
  }
}

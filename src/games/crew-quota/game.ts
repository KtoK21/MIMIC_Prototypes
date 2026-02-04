import { BaseGame, generateChoices } from '../../engine/base-game';
import { DungeonNode, GameOverResult, UpgradeType } from '../../engine/types';
import {
  CrewQuotaState,
  CrewUpgradeType,
  ActionDef,
  ActionResult,
  DungeonActionSummary,
  CREW_QUOTA_CONFIG,
  CREW_UPGRADES,
} from './types';
import { MiniGameResult, MiniGameModifiers } from '../../engine/mini-game';

export class CrewQuotaGame extends BaseGame<CrewQuotaState> {

  getGameId(): string {
    return 'crew-quota';
  }

  // === 초기 상태 ===

  protected createInitialState(): CrewQuotaState {
    const base = super.createInitialState();

    const dungeonOnlyChoices = generateChoices({
      count: base.choiceCount,
      dangerLevel: base.minDanger,
      forceDungeonOnly: true,
      dungeonOnlyStreak: 0,
      pollution: 0,
      money: 0,
    });

    return {
      ...base,
      pollution: 0,
      maxPollution: 999999,
      upgrades: [],
      antidoteCount: 0,

      score: 0,
      requiredScore: CREW_QUOTA_CONFIG.INITIAL_REQUIRED_SCORE,
      round: 1,
      dungeonsVisited: 0,
      maxDungeonsPerRound: CREW_QUOTA_CONFIG.DUNGEONS_PER_ROUND,
      showActionPopup: false,
      lastActionSummary: null,
      crewUpgrades: CREW_UPGRADES.map((u) => ({ ...u })),
      maxRound: 1,
      showMiniGame: false,
      miniGameDanger: 1,

      currentChoices: dungeonOnlyChoices,
      forceDungeonOnly: true,
    };
  }

  // === selectNode 오버라이드 — 미니게임 모드 진입 ===

  selectNode(index: number): void {
    if (this.state.gameOver) return;
    if (this.state.showActionPopup) return;
    if (this.state.showUpgradeScreen) return;
    if (this.state.showMiniGame) return;
    if (index < 0 || index >= this.state.currentChoices.length) return;

    const selected = this.state.currentChoices[index];
    if (selected.type !== 'dungeon') return;

    const dungeonNode = selected as DungeonNode;

    this.state.showMiniGame = true;
    this.state.miniGameDanger = dungeonNode.danger;
    this.emitState();
  }

  // === 미니게임 결과 처리 ===

  processMiniGameResult(result: MiniGameResult): void {
    this.state.showMiniGame = false;

    const summary = this.convertToActionSummary(result);

    this.state.score = Math.max(0, this.state.score + summary.totalScoreChange);
    this.state.scrapValue += summary.totalScrapChange;
    this.state.dungeonsVisited++;
    this.state.lastActionSummary = summary;
    this.state.showActionPopup = true;

    this.emitState();
  }

  // === 미니게임 모디파이어 ===

  getMiniGameModifiers(): MiniGameModifiers {
    return {
      safetyNet: this.hasCrewUpgrade('safety_net'),
      scrapBonus: this.hasCrewUpgrade('scrap_bonus'),
      scoreBonus: this.hasCrewUpgrade('score_bonus'),
      extraLife: this.hasCrewUpgrade('extra_action'),
      revivalProtocol: this.hasCrewUpgrade('revival_protocol'),
      luckyCharm: this.hasCrewUpgrade('lucky_charm'),
    };
  }

  // === 이벤트 → DungeonActionSummary 변환 ===

  private convertToActionSummary(result: MiniGameResult): DungeonActionSummary {
    // 동일 타입 이벤트를 그룹화
    const grouped = new Map<string, {
      count: number;
      totalScore: number;
      totalScrap: number;
      name: string;
      category: 'positive' | 'negative';
    }>();

    for (const event of result.events) {
      if (event.type === 'total_wipe') continue; // 별도 처리
      const key = event.type;
      if (!grouped.has(key)) {
        grouped.set(key, {
          count: 0,
          totalScore: 0,
          totalScrap: 0,
          name: event.description,
          category: event.scoreChange >= 0 ? 'positive' : 'negative',
        });
      }
      const g = grouped.get(key)!;
      g.count++;
      g.totalScore += event.scoreChange;
      g.totalScrap += event.scrapChange;
      g.name = event.description; // 최신 설명 사용
    }

    const results: ActionResult[] = [];
    for (const [, g] of grouped) {
      const displayName = g.count > 1 ? `${g.name} x${g.count}` : g.name;
      const action: ActionDef = {
        id: 'mini_grouped',
        name: displayName,
        category: g.category,
        scoreMin: g.totalScore,
        scoreMax: g.totalScore,
        weight: 1,
        grantsScrap: g.totalScrap > 0,
        scrapMin: g.totalScrap,
        scrapMax: g.totalScrap,
      };
      results.push({
        action,
        scoreChange: g.totalScore,
        scrapChange: g.totalScrap,
        scoreReset: false,
      });
    }

    // 전멸 처리
    let scoreResetOccurred = false;
    if (result.allLivesLost) {
      scoreResetOccurred = true;
      const hasRevival = this.hasCrewUpgrade('revival_protocol');
      const currentTotal = this.state.score + results.reduce((s, r) => s + r.scoreChange, 0);

      let resetChange: number;
      let resetName: string;
      if (hasRevival) {
        const halfScore = Math.floor(currentTotal / 2);
        resetChange = halfScore - currentTotal;
        resetName = '전원 사망 (부활 프로토콜)';
      } else {
        resetChange = -currentTotal;
        resetName = '전원 사망';
      }

      results.push({
        action: {
          id: 'mini_wipe',
          name: resetName,
          category: 'negative',
          scoreMin: 0,
          scoreMax: 0,
          weight: 1,
          resetsScore: true,
        },
        scoreChange: resetChange,
        scrapChange: 0,
        scoreReset: true,
      });
    }

    const totalScoreChange = results.reduce((s, r) => s + r.scoreChange, 0);
    const totalScrapChange = results.reduce((s, r) => s + r.scrapChange, 0);

    return {
      results,
      totalScoreChange,
      totalScrapChange,
      scoreResetOccurred,
    };
  }

  // === 팝업 닫기 ===

  dismissActionPopup(): void {
    if (!this.state.showActionPopup) return;

    this.state.showActionPopup = false;
    this.state.lastActionSummary = null;

    if (this.state.dungeonsVisited >= this.state.maxDungeonsPerRound) {
      this.enterWorkshop();
      return;
    }

    this.advanceTurn();
  }

  // === 자동 정비소 진입 ===

  private enterWorkshop(): void {
    if (this.state.score < this.state.requiredScore) {
      this.state.gameOver = true;
      this.state.gameOverReason =
        `할당량 미달! (${this.state.score}/${this.state.requiredScore})`;
      this.emitState();
      return;
    }

    this.state.money += this.state.scrapValue;
    this.state.scrapValue = 0;

    this.state.showUpgradeScreen = true;
    this.emitState();
  }

  // === 정비소 떠나기 (라운드 전환) ===

  leaveWorkshop(): void {
    this.state.showUpgradeScreen = false;
    this.state.money = 0;
    this.state.score = 0;

    this.state.round++;
    this.state.requiredScore += CREW_QUOTA_CONFIG.REQUIRED_SCORE_INCREMENT;
    this.state.dungeonsVisited = 0;

    if (this.state.round > this.state.maxRound) {
      this.state.maxRound = this.state.round;
    }

    // 2라운드마다 위험도 증가
    if (this.state.round % 2 === 0 && this.state.minDanger < 5) {
      this.state.minDanger++;
    }

    this.advanceTurn();
  }

  // === 업그레이드 구매 (crewUpgrades 기반) ===

  purchaseUpgrade(upgradeId: UpgradeType): boolean {
    const crewId = upgradeId as unknown as CrewUpgradeType;
    const upgrade = this.state.crewUpgrades.find((u) => u.id === crewId);
    if (!upgrade || upgrade.purchased) return false;
    if (this.state.money < upgrade.cost) return false;

    this.state.money -= upgrade.cost;
    upgrade.purchased = true;
    this.emitState();
    return true;
  }

  // === 턴 진행 (항상 던전만) ===

  protected advanceTurn(): void {
    this.state.turn++;
    this.updateHighScore();

    this.state.currentChoices = generateChoices({
      count: this.state.choiceCount,
      dangerLevel: this.state.minDanger,
      forceDungeonOnly: true,
      dungeonOnlyStreak: this.state.dungeonOnlyStreak,
      pollution: 0,
      money: 0,
    });

    this.emitState();
  }

  // === 게임오버 (오염도 조건 제거) ===

  protected checkGameOver(): GameOverResult {
    if (this.state.gameOver) {
      return { isOver: true, reason: this.state.gameOverReason };
    }
    return { isOver: false };
  }

  // === 최고 기록 = 최고 라운드 ===

  protected updateHighScore(): void {
    if (this.state.maxRound > this.state.highScore) {
      this.state.highScore = this.state.maxRound;
      this.state.isNewRecord = true;
      this.saveHighScore(this.state.maxRound);
    }
  }

  // === useAntidote 비활성화 ===

  useAntidote(): boolean {
    return false;
  }

  // === 헬퍼 ===

  private hasCrewUpgrade(id: CrewUpgradeType): boolean {
    return this.state.crewUpgrades.some((u) => u.id === id && u.purchased);
  }

}

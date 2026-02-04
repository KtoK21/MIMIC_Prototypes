import { BaseGame, generateChoices } from '../../engine/base-game';
import { DungeonNode, GAME_CONFIG } from '../../engine/types';
import { AreaConquestState } from './types';

export class AreaConquestGame extends BaseGame<AreaConquestState> {
  getGameId(): string {
    return 'area-conquest';
  }

  protected createInitialState(): AreaConquestState {
    const base = super.createInitialState();

    // 일반 선택지 뒤에 보스 던전을 추가 (대체가 아님)
    const bossDanger = Math.min(base.minDanger + 1, GAME_CONFIG.MAX_DANGER);
    const bossNode: DungeonNode = {
      type: 'dungeon',
      name: '보스 던전',
      description: `클리어 시 지역 ${base.minDanger + 1}(으)로 진격`,
      danger: bossDanger,
      reward: bossDanger,
    };

    return {
      ...base,
      currentChoices: [...base.currentChoices, bossNode],
      maxArea: base.minDanger,
      startHighScore: base.highScore,
    };
  }

  // 정비소에서 minDanger 증가하지 않음
  protected processWorkshop(): void {
    this.state.money += this.state.scrapValue;
    this.state.scrapValue = 0;
    this.state.pollution = 0;
  }

  // 보스 던전 클리어 시 다음 지역으로 진격
  protected processDungeon(node: DungeonNode): void {
    super.processDungeon(node);

    if (!this.state.gameOver && node.name === '보스 던전' && this.state.minDanger < GAME_CONFIG.MAX_DANGER) {
      this.state.minDanger++;
      if (this.state.minDanger > this.state.maxArea) {
        this.state.maxArea = this.state.minDanger;
      }
    }
  }

  // 선택지 생성: 마지막 슬롯에 보스 던전 고정
  protected advanceTurn(): void {
    this.state.turn++;
    this.updateHighScore();

    const previousChoices = this.state.currentChoices;
    const normalChoices = generateChoices({
      count: this.state.choiceCount,
      dangerLevel: this.state.minDanger,
      forceDungeonOnly: this.state.forceDungeonOnly,
      dungeonOnlyStreak: this.state.dungeonOnlyStreak,
      pollution: this.state.pollution,
      money: this.state.money,
      previousChoices,
    });

    const bossDanger = Math.min(this.state.minDanger + 1, GAME_CONFIG.MAX_DANGER);
    const canAdvance = this.state.minDanger < GAME_CONFIG.MAX_DANGER;
    const bossNode: DungeonNode = {
      type: 'dungeon',
      name: '보스 던전',
      description: canAdvance
        ? `클리어 시 지역 ${this.state.minDanger + 1}(으)로 진격`
        : '최종 지역의 가장 위험한 던전',
      danger: bossDanger,
      reward: bossDanger,
    };

    this.state.currentChoices = [...normalChoices, bossNode];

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

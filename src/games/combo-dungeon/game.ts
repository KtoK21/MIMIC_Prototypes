import { BaseGame } from '../../engine/base-game';
import { DungeonNode } from '../../engine/types';
import { ComboDungeonState } from './types';

export class ComboDungeonGame extends BaseGame<ComboDungeonState> {
  getGameId(): string {
    return 'combo-dungeon';
  }

  protected createInitialState(): ComboDungeonState {
    const base = super.createInitialState();
    return {
      ...base,
      combo: 0,
      maxCombo: 0,
      startHighScore: base.highScore,
    };
  }

  // 던전 클리어 시 콤보 증가
  protected processDungeon(node: DungeonNode): void {
    super.processDungeon(node);
    if (!this.state.gameOver) {
      this.state.combo++;
      if (this.state.combo > this.state.maxCombo) {
        this.state.maxCombo = this.state.combo;
      }
    }
  }

  // 정비소 방문 시 콤보 초기화
  protected processWorkshop(): void {
    super.processWorkshop();
    this.state.combo = 0;
  }

  // 최고 기록 = 최대 콤보 (기록 갱신 알림은 처음 넘긴 순간 1회만)
  protected updateHighScore(): void {
    const wasRecord = this.state.highScore > this.state.startHighScore;
    if (this.state.maxCombo > this.state.highScore) {
      this.state.highScore = this.state.maxCombo;
      this.saveHighScore(this.state.maxCombo);
    }
    this.state.isNewRecord = !wasRecord && this.state.highScore > this.state.startHighScore;
  }
}

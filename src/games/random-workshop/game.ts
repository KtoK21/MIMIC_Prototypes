import { BaseGame } from '../../engine/base-game';

export class RandomWorkshopGame extends BaseGame {
  getGameId(): string {
    return 'random-workshop';
  }
}

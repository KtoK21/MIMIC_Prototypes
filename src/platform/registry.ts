import { GameMeta } from './types';

class GameRegistry {
  private games: Map<string, GameMeta> = new Map();

  register(meta: GameMeta): void {
    this.games.set(meta.id, meta);
  }

  get(id: string): GameMeta | undefined {
    return this.games.get(id);
  }

  getAll(): GameMeta[] {
    return Array.from(this.games.values());
  }
}

export const registry = new GameRegistry();

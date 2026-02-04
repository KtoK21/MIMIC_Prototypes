export class GameStorage {
  private prefix: string;

  constructor(gameId: string) {
    this.prefix = `game_${gameId}_`;
  }

  get(key: string): string | null {
    return localStorage.getItem(this.prefix + key);
  }

  set(key: string, value: string): void {
    localStorage.setItem(this.prefix + key, value);
  }

  remove(key: string): void {
    localStorage.removeItem(this.prefix + key);
  }
}

// 레거시 localStorage 키 마이그레이션
export function migrateLocalStorage(): void {
  // cycle_high_score → game_random-workshop_high_score
  const legacyKeys = [
    { old: 'cycle_high_score', new: 'game_random-workshop_high_score' },
    { old: 'game_cycle_high_score', new: 'game_random-workshop_high_score' },
  ];
  for (const { old: oldKey, new: newKey } of legacyKeys) {
    const value = localStorage.getItem(oldKey);
    if (value !== null && localStorage.getItem(newKey) === null) {
      localStorage.setItem(newKey, value);
      localStorage.removeItem(oldKey);
    }
  }
}

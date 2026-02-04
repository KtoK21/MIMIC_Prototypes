import { GameMeta } from '../../platform/types';
import { ComboDungeonGame } from './game';
import { ComboDungeonRenderer } from './renderer';
import { ComboDungeonState } from './types';
import { StateChangeCallback } from '../../engine/types';

export const comboDungeonMeta: GameMeta = {
  id: 'combo-dungeon',
  name: '콤보 던전',
  subtitle: '연속 클리어로 최고 콤보를 달성하라',
  icon: '\u{1F525}',
  accentColor: '#ff6b35',
  version: '1.0.0',
  createGame: (onStateChange) =>
    new ComboDungeonGame(onStateChange as StateChangeCallback<ComboDungeonState>),
  createRenderer: () => new ComboDungeonRenderer(),
};

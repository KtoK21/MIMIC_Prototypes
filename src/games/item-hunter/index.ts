import { GameMeta } from '../../platform/types';
import { ItemHunterGame } from './game';
import { ItemHunterRenderer } from './renderer';
import { ItemHunterState } from './types';
import { StateChangeCallback } from '../../engine/types';

export const itemHunterMeta: GameMeta = {
  id: 'item-hunter',
  name: '아이템 헌터',
  subtitle: '필요한 아이템을 모아 납품하라',
  icon: '\u{1F392}',
  accentColor: '#fbbf24',
  version: '1.0.0',
  createGame: (onStateChange) =>
    new ItemHunterGame(onStateChange as StateChangeCallback<ItemHunterState>),
  createRenderer: () => new ItemHunterRenderer(),
};

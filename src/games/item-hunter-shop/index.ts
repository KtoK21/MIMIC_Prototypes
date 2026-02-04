import { GameMeta } from '../../platform/types';
import { ItemHunterShopGame } from './game';
import { ItemHunterShopRenderer } from './renderer';
import { ItemHunterShopState } from './types';
import { StateChangeCallback } from '../../engine/types';

export const itemHunterShopMeta: GameMeta = {
  id: 'item-hunter-shop',
  name: '아이템 헌터 (상점 분리)',
  subtitle: '상점과 정비소가 분리된 아이템 헌터',
  icon: '\u{1F6D2}',
  accentColor: '#a78bfa',
  version: '1.0.0',
  createGame: (onStateChange) =>
    new ItemHunterShopGame(onStateChange as StateChangeCallback<ItemHunterShopState>),
  createRenderer: () => new ItemHunterShopRenderer(),
};

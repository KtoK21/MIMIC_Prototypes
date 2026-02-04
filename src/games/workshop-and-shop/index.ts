import { GameMeta } from '../../platform/types';
import { WorkshopShopGame } from './game';
import { WorkshopShopRenderer } from './renderer';
import { WorkshopShopState } from './types';
import { StateChangeCallback } from '../../engine/types';

export const workshopShopMeta: GameMeta = {
  id: 'workshop-and-shop',
  name: '무작위 정비소(상점 분리)',
  subtitle: '정비소와 상점을 활용해 살아남아라',
  icon: '\u{1F6D2}',
  accentColor: '#c084fc',
  version: '1.0.0',
  createGame: (onStateChange) =>
    new WorkshopShopGame(onStateChange as StateChangeCallback<WorkshopShopState>),
  createRenderer: () => new WorkshopShopRenderer(),
};

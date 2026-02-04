import { GameMeta } from '../../platform/types';
import { RandomWorkshopGame } from './game';
import { RandomWorkshopRenderer } from './renderer';

export const randomWorkshopMeta: GameMeta = {
  id: 'random-workshop',
  name: '무작위 정비소',
  subtitle: '최대한 오래 살아남아라',
  icon: '\u{1F527}',
  accentColor: '#8bf',
  version: '1.0.0',
  createGame: (onStateChange) => new RandomWorkshopGame(onStateChange),
  createRenderer: () => new RandomWorkshopRenderer(),
};

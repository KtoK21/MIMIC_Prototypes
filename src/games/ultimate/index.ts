import { GameMeta } from '../../platform/types';
import { UltimateGame } from './game';
import { UltimateRenderer } from './renderer';
import { UltimateGameState } from './types';
import { StateChangeCallback } from '../../engine/types';

export const ultimateMeta: GameMeta = {
  id: 'ultimate',
  name: '궁극의 게임',
  subtitle: '모든 것을 걸어라',
  icon: '⚔️',
  accentColor: '#f59e0b',
  version: '1.0.0',
  createGame: (onStateChange) =>
    new UltimateGame(onStateChange as StateChangeCallback<UltimateGameState>),
  createRenderer: () => new UltimateRenderer(),
};

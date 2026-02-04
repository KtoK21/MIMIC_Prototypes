import { GameMeta } from '../../platform/types';
import { AreaConquestGame } from './game';
import { AreaConquestRenderer } from './renderer';
import { AreaConquestState } from './types';
import { StateChangeCallback } from '../../engine/types';

export const areaConquestMeta: GameMeta = {
  id: 'area-conquest',
  name: '지역 정복',
  subtitle: '보스를 처치하고 다음 지역으로 진격하라',
  icon: '\u{1F5FA}\uFE0F',
  accentColor: '#4ade80',
  version: '1.0.0',
  createGame: (onStateChange) =>
    new AreaConquestGame(onStateChange as StateChangeCallback<AreaConquestState>),
  createRenderer: () => new AreaConquestRenderer(),
};

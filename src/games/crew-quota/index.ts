import { GameMeta } from '../../platform/types';
import { CrewQuotaGame } from './game';
import { CrewQuotaRenderer } from './renderer';

export const crewQuotaMeta: GameMeta = {
  id: 'crew-quota',
  name: '점수제',
  subtitle: '당신의 행동이 채점됩니다',
  icon: '\u{1F6A2}',
  accentColor: '#ef4444',
  version: '1.0.0',
  createGame: (onStateChange) => new CrewQuotaGame(onStateChange),
  createRenderer: () => new CrewQuotaRenderer(),
};

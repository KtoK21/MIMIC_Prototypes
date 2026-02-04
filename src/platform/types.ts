import { BaseGameState, IGame, IRenderer, StateChangeCallback } from '../engine/types';

// 게임 메타데이터: 허브에서 게임을 표시하고 인스턴스를 생성하는 데 사용
export interface GameMeta {
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  accentColor: string;
  version: string;
  createGame: (onStateChange: StateChangeCallback<BaseGameState>) => IGame<BaseGameState>;
  createRenderer: () => IRenderer<BaseGameState>;
}

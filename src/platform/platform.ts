import { registry } from './registry';
import { GameMeta } from './types';
import { BaseGameState, IGame, IRenderer, StateChangeCallback } from '../engine/types';

export class Platform {
  private container: HTMLElement;
  private currentGame: IGame<BaseGameState> | null = null;
  private currentRenderer: IRenderer<BaseGameState> | null = null;
  private currentMeta: GameMeta | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  renderHub(): void {
    this.cleanup();
    this.container.removeAttribute('data-game');
    this.container.style.removeProperty('--game-accent');

    const games = registry.getAll();

    this.container.innerHTML = `
      <div class="hub-screen">
        <div class="hub-header">
          <h1 class="hub-title">뭐가 좋을까요?</h1>
          <p class="hub-subtitle">게임을 선택하세요</p>
        </div>
        <div class="game-grid">
          ${games.map((g) => `
            <div class="game-card" data-game-id="${g.id}">
              <div class="game-card-icon">${g.icon}</div>
              <div class="game-card-info">
                <div class="game-card-title">${g.name}</div>
                <div class="game-card-subtitle">${g.subtitle}</div>
              </div>
              <div class="game-card-version">v${g.version}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    this.container.querySelectorAll('.game-card').forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-game-id')!;
        this.launchGame(id);
      });
    });
  }

  launchGame(gameId: string): void {
    const meta = registry.get(gameId);
    if (!meta) return;

    this.cleanup();
    this.container.setAttribute('data-game', gameId);
    this.container.style.setProperty('--game-accent', meta.accentColor);
    this.currentMeta = meta;

    const onStateChange: StateChangeCallback<BaseGameState> = (state) => {
      if (state.gameOver) {
        this.currentRenderer!.renderGameOverScreen(
          this.container,
          state,
          () => this.currentGame!.start(),
          () => this.renderHub()
        );
      } else {
        this.currentRenderer!.renderGameScreen(
          this.container,
          state,
          this.currentGame!
        );
        this.addBackToHubButton();
        this.addGameHeader();
      }
    };

    this.currentGame = meta.createGame(onStateChange);
    this.currentRenderer = meta.createRenderer();

    this.currentGame.start();
  }

  private addGameHeader(): void {
    if (!this.currentMeta || this.container.querySelector('.game-header')) return;

    const header = document.createElement('div');
    header.className = 'game-header';
    header.innerHTML = `
      <span class="game-header-icon">${this.currentMeta.icon}</span>
      <span class="game-header-name">${this.currentMeta.name}</span>
      <span class="game-header-subtitle">${this.currentMeta.subtitle}</span>
    `;

    // back-to-hub 버튼 다음에 삽입
    const backBtn = this.container.querySelector('.back-to-hub');
    if (backBtn) {
      backBtn.after(header);
    } else {
      this.container.prepend(header);
    }
  }

  private addBackToHubButton(): void {
    if (this.container.querySelector('.back-to-hub')) return;

    const btn = document.createElement('button');
    btn.className = 'back-to-hub';
    btn.textContent = '\u2190 \uac8c\uc784 \ubaa9\ub85d';
    btn.addEventListener('click', () => this.renderHub());
    this.container.prepend(btn);
  }

  private cleanup(): void {
    this.currentRenderer?.cleanup?.();
    this.currentGame = null;
    this.currentRenderer = null;
  }
}

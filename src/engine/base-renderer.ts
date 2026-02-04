import { BaseGameState, DungeonNode, IGame, IRenderer, NodeInfo, UpgradeType } from './types';

export abstract class BaseRenderer<S extends BaseGameState = BaseGameState> implements IRenderer<S> {

  // --- 오버라이드 가능한 훅 ---

  protected getGameTitle(): string { return 'GAME'; }
  protected getGameSubtitle(): string { return '게임을 시작하세요'; }

  // --- 렌더링 ---

  renderStartScreen(container: HTMLElement, onStart: () => void): void {
    container.innerHTML = `
      <div class="start-screen">
        <h1>${this.getGameTitle()}</h1>
        <p class="subtitle">${this.getGameSubtitle()}</p>
        <button class="start-btn">게임 시작</button>
      </div>
    `;
    container.querySelector('.start-btn')!.addEventListener('click', onStart);
  }

  renderGameScreen(container: HTMLElement, state: S, game: IGame<S>): void {
    if (state.showUpgradeScreen) {
      this.renderUpgradeScreen(container, state, game);
      return;
    }
    this.renderChoiceScreen(container, state, game);
  }

  renderGameOverScreen(container: HTMLElement, state: S, onRestart: () => void, onBackToHub: () => void): void {
    const isWipe = state.gameOverReason?.includes('전멸');

    if (isWipe) {
      document.body.classList.add('screen-shake');
      const flash = document.createElement('div');
      flash.className = 'death-flash';
      document.body.appendChild(flash);
      setTimeout(() => {
        document.body.classList.remove('screen-shake');
        flash.remove();
      }, 500);
    }

    const deathClass = isWipe ? 'wipe-death' : 'pollution-death';

    container.innerHTML = `
      <div class="gameover-screen ${deathClass}">
        <div class="death-overlay"></div>
        <h1 class="gameover-title">GAME OVER</h1>
        <p class="gameover-reason">${state.gameOverReason}</p>
        <div class="gameover-stats">
          <div class="stat-row">
            <span>최종 턴</span>
            <span>${state.turn}</span>
          </div>
          <div class="stat-row">
            <span>최고 기록</span>
            <span>${state.highScore}턴</span>
          </div>
          <div class="stat-row">
            <span>최종 소지금</span>
            <span>${state.money.toLocaleString()}원</span>
          </div>
        </div>
        <div class="gameover-buttons">
          <button class="restart-btn">다시 시작</button>
          <button class="hub-btn">게임 목록</button>
        </div>
      </div>
    `;

    container.querySelector('.restart-btn')!.addEventListener('click', onRestart);
    container.querySelector('.hub-btn')!.addEventListener('click', onBackToHub);
  }

  // --- 내부 렌더링 ---

  protected renderChoiceScreen(container: HTMLElement, state: S, game: IGame<S>): void {
    const panels = state.currentChoices.map((node, i) => this.renderNodePanel(node, i, state)).join('');

    const antidoteBtn = state.antidoteCount > 0 ? `
      <div class="antidote-container">
        <button class="antidote-btn">해독 주스 사용 (오염도 -20%)</button>
      </div>
    ` : '';

    container.innerHTML = `
      <div class="game-screen">
        ${this.renderStatusBar(state)}
        ${antidoteBtn}
        <div class="choices-container">
          ${panels}
        </div>
      </div>
    `;

    const antidoteBtnEl = container.querySelector('.antidote-btn');
    if (antidoteBtnEl) {
      antidoteBtnEl.addEventListener('click', () => {
        game.useAntidote();
      });
    }

    container.querySelectorAll('.choice-panel').forEach((panel) => {
      panel.addEventListener('click', () => {
        const index = parseInt(panel.getAttribute('data-index')!, 10);
        game.selectNode(index);
      });
    });
  }

  protected renderUpgradeScreen(container: HTMLElement, state: S, game: IGame<S>): void {
    const upgradeItems = state.upgrades
      .map((upgrade) => {
        let statusClass = '';
        let statusText = '';

        if (upgrade.id === 'antidote') {
          const hasAntidote = state.antidoteCount > 0;
          const canAfford = state.money >= upgrade.cost && !hasAntidote;
          statusClass = hasAntidote ? 'purchased' : canAfford ? 'available' : 'locked';
          statusText = hasAntidote ? `소지중 (${state.antidoteCount}개)` : `${upgrade.cost}원`;
        } else {
          const canAfford = state.money >= upgrade.cost && !upgrade.purchased;
          statusClass = upgrade.purchased ? 'purchased' : canAfford ? 'available' : 'locked';
          statusText = upgrade.purchased ? '구매완료' : `${upgrade.cost}원`;
        }

        return `
          <div class="upgrade-item ${statusClass}" data-id="${upgrade.id}">
            <div class="upgrade-header">
              <span class="upgrade-name">${upgrade.name}</span>
              <span class="upgrade-cost">${statusText}</span>
            </div>
            <div class="upgrade-desc">${upgrade.description}</div>
          </div>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="shop-screen">
        ${this.renderStatusBar(state)}
        <div class="shop-container">
          <div class="shop-header">
            <h2>\u{1F527} 정비소</h2>
          </div>
          <div class="upgrade-list">
            ${upgradeItems}
          </div>
          <button class="leave-shop-btn">정비소 나가기</button>
        </div>
      </div>
    `;

    container.querySelectorAll('.upgrade-item.available').forEach((item) => {
      item.addEventListener('click', () => {
        const id = item.getAttribute('data-id') as UpgradeType;
        if (game.purchaseUpgrade(id)) {
          // purchaseUpgrade가 emitState를 호출하므로 자동 리렌더
        }
      });
    });

    container.querySelector('.leave-shop-btn')!.addEventListener('click', () => {
      game.leaveWorkshop();
    });
  }

  protected renderStatusBar(state: S): string {
    const pollutionPercent = (state.pollution / state.maxPollution) * 100;
    const pollutionClass = pollutionPercent >= 80 ? 'danger' : pollutionPercent >= 50 ? 'warning' : '';
    const newRecordClass = state.isNewRecord ? 'new-record' : '';

    return `
      <div class="status-bar ${newRecordClass}">
        <div class="status-row">
          <div class="status-item turn-display ${newRecordClass}">
            <span class="status-label">턴</span>
            <span class="status-value">${state.turn}</span>
            ${state.isNewRecord ? '<span class="record-badge">NEW RECORD!</span>' : ''}
          </div>
          <div class="status-item">
            <span class="status-label">소지금</span>
            <span class="status-value">${state.money.toLocaleString()}원</span>
          </div>
          <div class="status-item">
            <span class="status-label">스크랩</span>
            <span class="status-value">${state.scrapValue.toLocaleString()}</span>
          </div>
        </div>
        <div class="pollution-container">
          <div class="pollution-label">
            <span>오염도</span>
            <span>${state.pollution} / ${state.maxPollution}</span>
          </div>
          <div class="pollution-bar">
            <div class="pollution-fill ${pollutionClass}" style="width: ${pollutionPercent}%"></div>
          </div>
        </div>
      </div>
    `;
  }

  protected renderNodePanel(node: NodeInfo, index: number, state: S): string {
    const isDungeon = node.type === 'dungeon';
    const dungeonNode = node as DungeonNode;

    let content = '';
    if (isDungeon) {
      const dangerIcons = '\u{1F480}'.repeat(dungeonNode.danger);
      const rewardIcons = '\u{1F4B0}'.repeat(dungeonNode.reward);
      const baseWipeChance = dungeonNode.danger * 5;
      const reduction = Math.round(state.wipeChanceReduction * 100);
      const actualWipeChance = Math.max(0, baseWipeChance - reduction);
      content = `
        <div class="panel-content">
          <div class="info-row">
            <span class="info-label">위험도</span>
            <span class="info-value danger">${dangerIcons}</span>
          </div>
          <div class="info-row">
            <span class="info-label">보상도</span>
            <span class="info-value reward">${rewardIcons}</span>
          </div>
          <div class="info-row warning-row">
            <span class="warning-text">\u26A0\uFE0F ${actualWipeChance}% 확률로 전멸</span>
          </div>
        </div>
      `;
    } else {
      content = `
        <div class="panel-content">
          <div class="info-row">
            <span class="info-label">효과</span>
            <span class="info-value">오염도 \u2192 0</span>
          </div>
          <div class="info-row">
            <span class="info-label">효과</span>
            <span class="info-value">스크랩 \u2192 \u{1F4B0}</span>
          </div>
        </div>
      `;
    }

    const icon = node.type === 'dungeon' ? '\u2694\uFE0F' : '\u{1F527}';

    return `
      <div class="choice-panel node-${node.type}" data-index="${index}">
        <div class="panel-header">
          <div class="panel-title">${icon} ${node.name}</div>
        </div>
        ${content}
        <div class="panel-description">${node.description}</div>
      </div>
    `;
  }
}

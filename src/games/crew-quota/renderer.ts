import { BaseRenderer } from '../../engine/base-renderer';
import { DungeonNode, IGame, NodeInfo, UpgradeType } from '../../engine/types';
import { CrewQuotaState, CREW_QUOTA_CONFIG } from './types';
import { CrewQuotaGame } from './game';
import { MiniGame, MiniGameResult } from '../../engine/mini-game';
import { getRandomMap } from '../../engine/mini-game-maps';
import './style.css';

export class CrewQuotaRenderer extends BaseRenderer<CrewQuotaState> {

  private activeMiniGame: MiniGame | null = null;

  protected getGameTitle(): string { return '점수제'; }
  protected getGameSubtitle(): string { return '당신의 행동이 채점됩니다'; }

  // === 메인 게임 화면 분기 ===

  renderGameScreen(
    container: HTMLElement,
    state: CrewQuotaState,
    game: IGame<CrewQuotaState>,
  ): void {
    if (state.showActionPopup && state.lastActionSummary) {
      this.cleanupMiniGame();
      this.renderActionPopup(container, state, game);
      return;
    }
    if (state.showMiniGame) {
      this.renderMiniGameScreen(container, state, game);
      return;
    }
    if (state.showUpgradeScreen) {
      this.renderWorkshopScreen(container, state, game);
      return;
    }
    this.cleanupMiniGame();
    this.renderChoiceScreen(container, state, game);
  }

  // === 상태바 (할당량 바) ===

  protected renderStatusBar(state: CrewQuotaState): string {
    const quotaPercent = Math.min(100, (state.score / state.requiredScore) * 100);
    const quotaClass = quotaPercent >= 100
      ? 'quota-met'
      : quotaPercent >= 60
        ? 'quota-warning'
        : 'quota-danger';
    const newRecordClass = state.isNewRecord ? 'new-record' : '';

    return `
      <div class="status-bar ${newRecordClass}">
        <div class="status-row">
          <div class="status-item turn-display ${newRecordClass}">
            <span class="status-label">라운드</span>
            <span class="status-value">${state.round}</span>
            ${state.isNewRecord ? '<span class="record-badge">NEW RECORD!</span>' : ''}
          </div>
          <div class="status-item">
            <span class="status-label">스크랩</span>
            <span class="status-value">${state.scrapValue.toLocaleString()}</span>
          </div>
          <div class="status-item">
            <span class="status-label">던전</span>
            <span class="status-value">${state.dungeonsVisited}/${state.maxDungeonsPerRound}</span>
          </div>
        </div>
        <div class="quota-container">
          <div class="quota-label">
            <span>할당량</span>
            <span class="quota-numbers">${state.score} / ${state.requiredScore}</span>
          </div>
          <div class="quota-bar">
            <div class="quota-fill ${quotaClass}" style="width: ${quotaPercent}%"></div>
          </div>
        </div>
      </div>
    `;
  }

  // === 선택 화면 (던전만) ===

  protected renderChoiceScreen(
    container: HTMLElement,
    state: CrewQuotaState,
    game: IGame<CrewQuotaState>,
  ): void {
    const panels = state.currentChoices
      .map((node, i) => this.renderDungeonPanel(node, i))
      .join('');

    container.innerHTML = `
      <div class="game-screen">
        ${this.renderStatusBar(state)}
        <div class="round-info">
          던전 ${state.dungeonsVisited + 1}/${state.maxDungeonsPerRound} 선택
        </div>
        <div class="choices-container">
          ${panels}
        </div>
      </div>
    `;

    container.querySelectorAll('.choice-panel').forEach((panel) => {
      panel.addEventListener('click', () => {
        const index = parseInt(panel.getAttribute('data-index')!, 10);
        game.selectNode(index);
      });
    });
  }

  // === 던전 패널 ===

  private renderDungeonPanel(node: NodeInfo, index: number): string {
    if (node.type !== 'dungeon') return '';
    const d = node as DungeonNode;
    const dangerIcons = '\u{1F480}'.repeat(d.danger);
    const rewardIcons = '\u{1F4B0}'.repeat(d.reward);

    return `
      <div class="choice-panel node-dungeon" data-index="${index}">
        <div class="panel-header">
          <div class="panel-title">\u2694\uFE0F ${node.name}</div>
        </div>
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
            <span class="warning-text">\u26A0\uFE0F 위험도가 높을수록 감점 확률 증가</span>
          </div>
        </div>
        <div class="panel-description">${node.description}</div>
      </div>
    `;
  }

  // === 행동 결과 팝업 ===

  private renderActionPopup(
    container: HTMLElement,
    state: CrewQuotaState,
    game: IGame<CrewQuotaState>,
  ): void {
    const summary = state.lastActionSummary!;

    const actionRows = summary.results.map((result) => {
      const scoreClass = result.scoreReset
        ? 'action-reset'
        : result.scoreChange >= 0
          ? 'action-positive'
          : 'action-negative';

      let scoreText: string;
      if (result.scoreReset) {
        scoreText = '점수 초기화!';
      } else {
        const sign = result.scoreChange >= 0 ? '+' : '';
        scoreText = `${sign}${result.scoreChange}점`;
      }

      const scrapText = result.scrapChange > 0
        ? `<span class="action-scrap">+${result.scrapChange} 스크랩</span>`
        : '';

      return `
        <div class="action-row ${scoreClass}">
          <span class="action-name">${result.action.name}</span>
          <span class="action-score">${scoreText}</span>
          ${scrapText}
        </div>
      `;
    }).join('');

    const totalSign = summary.totalScoreChange >= 0 ? '+' : '';
    const totalClass = summary.totalScoreChange >= 0 ? 'total-positive' : 'total-negative';

    const resetWarning = summary.scoreResetOccurred
      ? '<div class="reset-warning">\u{1F4A5} 전원 사망으로 점수가 초기화되었습니다!</div>'
      : '';

    const scrapTotal = summary.totalScrapChange > 0
      ? `<div class="scrap-total">
          <span>획득 스크랩</span>
          <span>+${summary.totalScrapChange}</span>
        </div>`
      : '';

    container.innerHTML = `
      <div class="game-screen">
        ${this.renderStatusBar(state)}
        <div class="action-popup-overlay">
          <div class="action-popup">
            <div class="popup-header">
              <h2>\u{1F4CB} 탐사 결과</h2>
            </div>
            ${resetWarning}
            <div class="action-list">
              ${actionRows}
            </div>
            <div class="action-total ${totalClass}">
              <span>총 점수 변화</span>
              <span>${totalSign}${summary.totalScoreChange}점</span>
            </div>
            ${scrapTotal}
            <div class="popup-footer">
              <span class="current-score">현재 점수: ${state.score}점</span>
            </div>
            <button class="dismiss-popup-btn">확인</button>
          </div>
        </div>
      </div>
    `;

    container.querySelector('.dismiss-popup-btn')!.addEventListener('click', () => {
      (game as unknown as CrewQuotaGame).dismissActionPopup();
    });
  }

  // === 정비소 화면 (할당량 달성 + 업그레이드) ===

  private renderWorkshopScreen(
    container: HTMLElement,
    state: CrewQuotaState,
    game: IGame<CrewQuotaState>,
  ): void {
    const upgradeItems = state.crewUpgrades.map((upgrade) => {
      const canAfford = state.money >= upgrade.cost && !upgrade.purchased;
      const statusClass = upgrade.purchased ? 'purchased' : canAfford ? 'available' : 'locked';
      const statusText = upgrade.purchased ? '구매완료' : `${upgrade.cost}원`;

      return `
        <div class="upgrade-item ${statusClass}" data-id="${upgrade.id}">
          <div class="upgrade-header">
            <span class="upgrade-name">${upgrade.name}</span>
            <span class="upgrade-cost">${statusText}</span>
          </div>
          <div class="upgrade-desc">${upgrade.description}</div>
        </div>
      `;
    }).join('');

    const nextRequired = state.requiredScore + CREW_QUOTA_CONFIG.REQUIRED_SCORE_INCREMENT;

    container.innerHTML = `
      <div class="shop-screen">
        ${this.renderStatusBar(state)}
        <div class="shop-container">
          <div class="shop-header">
            <h2>\u{1F6A2} 함선 귀환</h2>
          </div>
          <div class="quota-achieved-banner">
            \u2705 할당량 달성! (${state.score}/${state.requiredScore})
          </div>
          <div class="next-quota-info">
            다음 라운드 할당량: ${nextRequired}점
          </div>
          <div class="workshop-money">
            <span class="money-label">\u{1F4B0} 소지금</span>
            <span class="money-value">${state.money.toLocaleString()}원</span>
            <span class="money-warning">(정비소를 떠나면 0원으로 초기화)</span>
          </div>
          <div class="upgrade-list">
            ${upgradeItems}
          </div>
          <button class="leave-shop-btn">다음 라운드 출발</button>
        </div>
      </div>
    `;

    container.querySelectorAll('.upgrade-item.available').forEach((item) => {
      item.addEventListener('click', () => {
        const id = item.getAttribute('data-id') as UpgradeType;
        game.purchaseUpgrade(id);
      });
    });

    container.querySelector('.leave-shop-btn')!.addEventListener('click', () => {
      game.leaveWorkshop();
    });
  }

  // === 미니게임 팝업 화면 ===

  private renderMiniGameScreen(
    container: HTMLElement,
    state: CrewQuotaState,
    game: IGame<CrewQuotaState>,
  ): void {
    // 이미 미니게임이 실행 중이면 중복 생성 방지
    if (this.activeMiniGame) return;

    // 기존 선택 화면을 배경으로 렌더
    this.renderChoiceScreen(container, state, game);

    // 팝업 오버레이 append
    const overlay = document.createElement('div');
    overlay.className = 'mini-game-popup-overlay';

    const popup = document.createElement('div');
    popup.className = 'mini-game-popup';

    const header = document.createElement('div');
    header.className = 'mini-game-header';
    header.innerHTML = '<h2>\u{1F3AE} \uD0D0\uC0AC \uC911...</h2>';
    popup.appendChild(header);

    overlay.appendChild(popup);
    container.appendChild(overlay);

    const crewGame = game as unknown as CrewQuotaGame;
    const modifiers = crewGame.getMiniGameModifiers();
    const mapDef = getRandomMap();

    this.activeMiniGame = new MiniGame(
      popup,
      state.miniGameDanger,
      modifiers,
      mapDef,
      (result: MiniGameResult) => {
        this.activeMiniGame = null;
        crewGame.processMiniGameResult(result);
      },
    );

    this.activeMiniGame.start();
  }

  private cleanupMiniGame(): void {
    if (this.activeMiniGame) {
      this.activeMiniGame.cleanup();
      this.activeMiniGame = null;
    }
  }

  cleanup(): void {
    this.cleanupMiniGame();
  }

  // === 게임오버 화면 ===

  renderGameOverScreen(
    container: HTMLElement,
    state: CrewQuotaState,
    onRestart: () => void,
    onBackToHub: () => void,
  ): void {
    container.innerHTML = `
      <div class="gameover-screen quota-death">
        <div class="death-overlay"></div>
        <h1 class="gameover-title">\u{1F6A8} GAME OVER</h1>
        <p class="gameover-reason">${state.gameOverReason}</p>
        <div class="gameover-stats">
          <div class="stat-row round-highlight">
            <span>도달 라운드</span>
            <span>${state.round}</span>
          </div>
          <div class="stat-row">
            <span>최고 라운드</span>
            <span>${state.highScore}</span>
          </div>
          <div class="stat-row">
            <span>최종 점수</span>
            <span>${state.score}점</span>
          </div>
          <div class="stat-row">
            <span>요구 점수</span>
            <span>${state.requiredScore}점</span>
          </div>
          <div class="stat-row">
            <span>최종 턴</span>
            <span>${state.turn}</span>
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
}

import { BaseRenderer } from '../../engine/base-renderer';
import { DungeonNode, IGame, NodeInfo, UpgradeType } from '../../engine/types';
import { MiniGame, MiniGameResult } from '../../engine/mini-game';
import { getRandomMap } from '../../engine/mini-game-maps';
import { DungeonResult, ItemHunterState, ITEM_POOL, UPGRADE_RECIPES, hasAllItems, getTotalItemCount, getWorkshopItemThreshold, getItemDropRange } from './types';
import { ItemHunterGame } from './game';
import './style.css';

export class ItemHunterRenderer extends BaseRenderer<ItemHunterState> {
  private activeMiniGame: MiniGame | null = null;

  protected getGameTitle(): string { return '아이템 헌터'; }
  protected getGameSubtitle(): string { return '필요한 아이템을 모아 납품하라'; }

  // === 메인 게임 화면 분기 ===

  renderGameScreen(
    container: HTMLElement,
    state: ItemHunterState,
    game: IGame<ItemHunterState>,
  ): void {
    if (state.showMiniGame) {
      this.renderMiniGameScreen(container, state, game);
      return;
    }
    if (state.showUpgradeScreen) {
      this.cleanupMiniGame();
      this.renderUpgradeScreen(container, state, game);
      return;
    }
    this.cleanupMiniGame();
    this.renderChoiceScreen(container, state, game);
  }

  // === 미니게임 팝업 화면 ===

  private renderMiniGameScreen(
    container: HTMLElement,
    state: ItemHunterState,
    game: IGame<ItemHunterState>,
  ): void {
    if (this.activeMiniGame) return;

    // 배경: 선택 화면
    this.renderChoiceScreen(container, state, game);

    // 팝업 오버레이
    const overlay = document.createElement('div');
    overlay.className = 'mini-game-popup-overlay';

    const popup = document.createElement('div');
    popup.className = 'mini-game-popup';

    const header = document.createElement('div');
    header.className = 'mini-game-header';
    header.innerHTML = '<h2>\u{1F3AE} 탐사 중...</h2>';
    popup.appendChild(header);

    overlay.appendChild(popup);
    container.appendChild(overlay);

    const hunterGame = game as unknown as ItemHunterGame;
    const modifiers = hunterGame.getMiniGameModifiers();
    const collectConfig = hunterGame.getCollectConfig();
    const mapDef = getRandomMap();

    this.activeMiniGame = new MiniGame(
      popup,
      state.miniGameDanger,
      modifiers,
      mapDef,
      (result: MiniGameResult) => {
        this.activeMiniGame = null;
        hunterGame.processMiniGameResult(result);
      },
      collectConfig,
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

  // 상태바: 지역 + 필수 아이템 + 오염도 (소지금/스크랩 제거)
  protected renderStatusBar(state: ItemHunterState): string {
    const pollutionPercent = (state.pollution / state.maxPollution) * 100;
    const pollutionClass = pollutionPercent >= 80 ? 'danger' : pollutionPercent >= 50 ? 'warning' : '';
    const newRecordClass = state.isNewRecord ? 'new-record' : '';

    const requiredHtml = state.requiredItems.map((item) => {
      const has = (state.inventory[item] || 0) > 0;
      return `<span class="required-item ${has ? 'has' : 'missing'}">${item} ${has ? '\u2713' : '\u2717'}</span>`;
    }).join('');

    const threshold = getWorkshopItemThreshold(state.area);
    const totalItems = getTotalItemCount(state.inventory);
    const thresholdMet = totalItems >= threshold;

    return `
      <div class="status-bar ${newRecordClass}">
        <div class="status-row">
          <div class="status-item turn-display ${newRecordClass}">
            <span class="status-label">지역</span>
            <span class="status-value">${state.area}</span>
            ${state.isNewRecord ? '<span class="record-badge">NEW RECORD!</span>' : ''}
          </div>
        </div>
        <div class="required-items-row">
          <span class="required-label">납품 조건</span>
          <div class="required-items">${requiredHtml}</div>
          <span class="required-or">또는</span>
          <span class="required-threshold ${thresholdMet ? 'has' : 'missing'}">\u{1F4E6} ${totalItems}/${threshold}</span>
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

  // 선택 화면: 선택지 + 인벤토리 + 컬렉션
  protected renderChoiceScreen(container: HTMLElement, state: ItemHunterState, game: IGame<ItemHunterState>): void {
    const panels = state.currentChoices.map((node, i) => this.renderNodePanel(node, i, state)).join('');

    const antidoteBtn = state.antidoteCount > 0 ? `
      <div class="antidote-container">
        <button class="antidote-btn">해독 주스 사용 (오염도 -20%)</button>
      </div>
    ` : '';

    const foundBanner = state.lastRequiredFound.length > 0
      ? `<div class="required-found-banner">
          <span class="found-label">\u2728 \uD544\uC218 \uC544\uC774\uD15C \uD68D\uB4DD!</span>
          <span class="found-items">${state.lastRequiredFound.join(' ')}</span>
        </div>`
      : '';

    const dungeonToast = this.renderDungeonToast(state);

    container.innerHTML = `
      <div class="game-screen ${state.lastRequiredFound.length > 0 ? 'found-flash' : ''}">
        ${dungeonToast}
        ${foundBanner}
        ${this.renderStatusBar(state)}
        ${antidoteBtn}
        <div class="choices-container">
          ${panels}
        </div>
        ${this.renderCollection(state)}
      </div>
    `;

    const antidoteBtnEl = container.querySelector('.antidote-btn');
    if (antidoteBtnEl) {
      antidoteBtnEl.addEventListener('click', () => {
        game.useAntidote();
      });
    }

    container.querySelectorAll('.choice-panel').forEach((panel) => {
      if (panel.classList.contains('workshop-disabled')) return;
      panel.addEventListener('click', () => {
        const index = parseInt(panel.getAttribute('data-index')!, 10);
        game.selectNode(index);
      });
    });

    // 컬렉션 토글
    const toggleBtn = container.querySelector('.collection-toggle');
    const grid = container.querySelector('.collection-grid');
    if (toggleBtn && grid) {
      toggleBtn.addEventListener('click', () => {
        grid.classList.toggle('collapsed');
        toggleBtn.textContent = grid.classList.contains('collapsed') ? '컬렉션 펼치기' : '컬렉션 접기';
      });
    }
  }

  // 던전 결과 토스트
  private renderDungeonToast(state: ItemHunterState): string {
    const result = state.lastDungeonResult;
    if (!result) return '';

    const config: Record<DungeonResult, { icon: string; text: string; cls: string }> = {
      success: { icon: '\u2705', text: '탐색 성공!', cls: 'toast-success' },
      jackpot: { icon: '\u{1F31F}', text: '엄청난 결과!', cls: 'toast-jackpot' },
      fail: { icon: '\u{1F4A5}', text: '탐색 실패... 모든 아이템을 잃었다!', cls: 'toast-fail' },
    };

    const { icon, text, cls } = config[result];

    // 아이템 획득 수량 표시 (실패 제외)
    let countHtml = '';
    if (result !== 'fail' && state.lastItemCount > 0) {
      const drop = getItemDropRange(state.lastDungeonDanger);
      const min = result === 'jackpot' ? drop.jackpotMin : drop.normalMin;
      const max = result === 'jackpot' ? drop.jackpotMax : drop.normalMax;
      const ratio = (state.lastItemCount - min) / (max - min); // 0(최소)~1(최대)
      const countCls = ratio >= 0.6 ? 'count-high' : ratio >= 0.3 ? 'count-mid' : 'count-low';
      countHtml = `<span class="toast-count ${countCls}">+${state.lastItemCount}개</span>`;
    }

    return `
      <div class="dungeon-toast ${cls}">
        <span class="toast-icon">${icon}</span>
        <span class="toast-text">${text}</span>
        ${countHtml}
      </div>
    `;
  }

  // 노드 패널: 정비소 커스텀 + 던전 아이템 보상 표시
  protected renderNodePanel(node: NodeInfo, index: number, state: ItemHunterState): string {
    if (node.type === 'workshop') {
      return this.renderWorkshopPanel(node, index, state);
    }

    if (node.type === 'dungeon') {
      return this.renderDungeonPanel(node as DungeonNode, index, state);
    }

    return super.renderNodePanel(node, index, state);
  }

  private renderDungeonPanel(node: DungeonNode, index: number, _state: ItemHunterState): string {
    const dangerIcons = '\u{1F480}'.repeat(node.danger);
    const drop = getItemDropRange(node.danger);
    const minItems = drop.normalMin;
    const maxItems = drop.normalMax;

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
            <span class="info-label">아이템</span>
            <span class="info-value reward">\u{1F4E6} ${minItems}~${maxItems}개</span>
          </div>
        </div>
        <div class="panel-description">${node.description}</div>
      </div>
    `;
  }

  private renderWorkshopPanel(node: NodeInfo, index: number, state: ItemHunterState): string {
    const allCollected = hasAllItems(state.inventory, state.requiredItems);
    const threshold = getWorkshopItemThreshold(state.area);
    const totalItems = getTotalItemCount(state.inventory);
    const hasEnoughItems = totalItems >= threshold;
    const canEnter = allCollected || hasEnoughItems;

    const statusClass = allCollected ? 'workshop-ready' : canEnter ? 'workshop-alt-ready' : 'workshop-warning';
    const disabledClass = canEnter ? '' : 'workshop-disabled';

    let statusText: string;
    if (allCollected) {
      statusText = '납품 준비 완료!';
    } else if (hasEnoughItems) {
      statusText = `아이템 ${totalItems}개 보유 (입장 가능)`;
    } else {
      statusText = `아이템 부족 (${totalItems}/${threshold})`;
    }

    const requiredHtml = state.requiredItems.map((item) => {
      const has = (state.inventory[item] || 0) > 0;
      return `<span class="ws-required-item ${has ? 'has' : 'missing'}">${item}</span>`;
    }).join('');

    return `
      <div class="choice-panel node-workshop workshop-fixed ${statusClass} ${disabledClass}" data-index="${index}">
        <div class="panel-header">
          <div class="panel-title">\u{1F527} ${node.name}</div>
        </div>
        <div class="panel-content">
          <div class="info-row">
            <span class="info-label">효과</span>
            <span class="info-value">오염도 \u2192 0</span>
          </div>
          <div class="info-row">
            <span class="info-label">납품</span>
            <span class="info-value ws-required-list">${requiredHtml}</span>
          </div>
          <div class="info-row">
            <span class="info-label">또는</span>
            <span class="info-value">\u{1F4E6} ${totalItems} / ${threshold}개</span>
          </div>
        </div>
        <div class="panel-description workshop-status">${statusText}</div>
      </div>
    `;
  }


  // 컬렉션 패널 (접이식)
  private renderCollection(state: ItemHunterState): string {
    const items = ITEM_POOL.map((emoji) => {
      const isDiscovered = state.discovered.includes(emoji);
      if (isDiscovered) {
        const count = state.inventory[emoji] || 0;
        return `<span class="collection-item discovered" title="${emoji}">${emoji}${count > 0 ? `<span class="col-count">${count}</span>` : ''}</span>`;
      }
      return `<span class="collection-item undiscovered">?</span>`;
    }).join('');

    const discoveredCount = state.discovered.length;

    return `
      <div class="collection-panel">
        <button class="collection-toggle">컬렉션 접기</button>
        <div class="collection-grid">
          <div class="collection-header">컬렉션 ${discoveredCount} / ${ITEM_POOL.length}</div>
          <div class="collection-items">${items}</div>
          <div class="collection-footer">\u{1F3C6} 모두 찾으면 승리!</div>
        </div>
      </div>
    `;
  }

  // 정비소 화면: 1단계(납품) → 2단계(업그레이드 + 출발)
  protected renderUpgradeScreen(
    container: HTMLElement,
    state: ItemHunterState,
    game: IGame<ItemHunterState>,
  ): void {
    if (!state.workshopSubmitted) {
      this.renderSubmitPhase(container, state, game);
    } else {
      this.renderUpgradePhase(container, state, game);
    }
  }

  // 1단계: 납품 방식 선택
  private renderSubmitPhase(
    container: HTMLElement,
    state: ItemHunterState,
    game: IGame<ItemHunterState>,
  ): void {
    const hasRequired = hasAllItems(state.inventory, state.requiredItems);
    const threshold = getWorkshopItemThreshold(state.area);
    const totalItems = getTotalItemCount(state.inventory);
    const meetsThreshold = totalItems >= threshold;

    // 필수 아이템 현황
    const requiredHtml = state.requiredItems.map((item) => {
      const has = (state.inventory[item] || 0) > 0;
      return `
        <div class="submit-item ${has ? 'has' : 'missing'}">
          <span class="submit-emoji">${item}</span>
          <span class="submit-status">${has ? '\u2713 보유' : '\u2717 미보유'}</span>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="shop-screen">
        ${this.renderStatusBar(state)}
        <div class="shop-container">
          <div class="shop-header">
            <h2>\u{1F527} 정비소 — 납품</h2>
          </div>

          <div class="submit-section">
            <h3>납품 방식을 선택하세요</h3>

            <div class="submit-option ${hasRequired ? 'submit-option-ready' : 'submit-option-locked'}">
              <div class="submit-option-header">\u{1F4E6} 필수 아이템 납품</div>
              <div class="submit-items">${requiredHtml}</div>
              <button class="submit-required-btn submit-btn ${hasRequired ? '' : 'submit-disabled'}" ${hasRequired ? '' : 'disabled'}>
                ${hasRequired ? '\u2705 필수 아이템 납품' : '\u274C 아이템 부족'}
              </button>
            </div>

            <div class="submit-divider">또는</div>

            <div class="submit-option ${meetsThreshold ? 'submit-option-ready submit-option-alt' : 'submit-option-locked'}">
              <div class="submit-option-header">\u{1F4E6} 아이템 대량 납품</div>
              <div class="submit-option-desc">
                인벤토리에서 무작위 ${threshold}개를 납품합니다
                <span class="submit-option-note">(업그레이드 재료 우선 보호)</span>
              </div>
              <div class="submit-threshold-status">\u{1F4E6} ${totalItems} / ${threshold}개</div>
              <button class="submit-threshold-btn submit-btn ${meetsThreshold ? 'submit-alt' : 'submit-disabled'}" ${meetsThreshold ? '' : 'disabled'}>
                ${meetsThreshold ? `\u2705 ${threshold}개 납품` : `\u274C ${threshold - totalItems}개 부족`}
              </button>
            </div>
          </div>

        </div>
      </div>
    `;

    // 필수 아이템 납품 버튼
    const reqBtn = container.querySelector('.submit-required-btn');
    if (reqBtn && hasRequired) {
      reqBtn.addEventListener('click', () => {
        game.submitRequired?.();
      });
    }

    // threshold 납품 버튼
    const threshBtn = container.querySelector('.submit-threshold-btn');
    if (threshBtn && meetsThreshold) {
      threshBtn.addEventListener('click', () => {
        game.submitThreshold?.();
      });
    }
  }

  // 2단계: 업그레이드 + 출발
  private renderUpgradePhase(
    container: HTMLElement,
    state: ItemHunterState,
    game: IGame<ItemHunterState>,
  ): void {
    // 업그레이드 목록
    const upgradeItems = state.upgrades.map((upgrade) => {
      const recipe = UPGRADE_RECIPES[upgrade.id];
      const recipeHtml = recipe
        ? recipe.map((item) => {
            const has = (state.inventory[item] || 0) > 0;
            return `<span class="recipe-item ${has ? 'has' : 'missing'}">${item}</span>`;
          }).join('')
        : '';

      let statusClass = '';
      if (upgrade.id === 'antidote') {
        const hasAntidote = state.antidoteCount > 0;
        const canAfford = recipe ? hasAllItems(state.inventory, recipe) && !hasAntidote : false;
        statusClass = hasAntidote ? 'purchased' : canAfford ? 'available' : 'locked';
      } else {
        const canAfford = recipe ? hasAllItems(state.inventory, recipe) && !upgrade.purchased : false;
        statusClass = upgrade.purchased ? 'purchased' : canAfford ? 'available' : 'locked';
      }

      const statusText = upgrade.purchased
        ? (upgrade.id === 'antidote' && state.antidoteCount > 0 ? `소지중 (${state.antidoteCount}개)` : '구매완료')
        : '';

      return `
        <div class="upgrade-item ${statusClass}" data-id="${upgrade.id}">
          <div class="upgrade-header">
            <span class="upgrade-name">${upgrade.name}</span>
            <span class="upgrade-cost">${statusText || ''}</span>
          </div>
          <div class="upgrade-desc">${upgrade.description}</div>
          <div class="recipe-cost">${recipeHtml}</div>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="shop-screen">
        ${this.renderStatusBar(state)}
        <div class="shop-container">
          <div class="shop-header">
            <h2>\u{1F527} 정비소 — 장비 업그레이드</h2>
          </div>

          <div class="submit-complete-banner">
            \u2705 납품 완료! 남은 아이템으로 업그레이드하세요.
          </div>

          <div class="upgrade-section">
            <h3>장비 업그레이드</h3>
            <div class="upgrade-list">${upgradeItems}</div>
          </div>

          <button class="leave-shop-btn submit-btn">\u{1F6B6} 출발하기(인벤토리 초기화)</button>
        </div>
      </div>
    `;

    // 업그레이드 구매
    container.querySelectorAll('.upgrade-item.available').forEach((item) => {
      item.addEventListener('click', () => {
        const id = item.getAttribute('data-id') as UpgradeType;
        game.purchaseUpgrade(id);
      });
    });

    // 출발 버튼
    container.querySelector('.leave-shop-btn')!.addEventListener('click', () => {
      game.leaveWorkshop();
    });
  }

  // 게임오버/클리어: 최고 도달 지역 + 수집 현황
  renderGameOverScreen(
    container: HTMLElement,
    state: ItemHunterState,
    onRestart: () => void,
    onBackToHub: () => void,
  ): void {
    if (state.gameCleared) {
      this.renderClearScreen(container, state, onRestart, onBackToHub);
      return;
    }

    // 수집 현황
    const collectionItems = ITEM_POOL.map((emoji) => {
      const isDiscovered = state.discovered.includes(emoji);
      return `<span class="go-collection-item ${isDiscovered ? 'discovered' : 'undiscovered'}">${isDiscovered ? emoji : '?'}</span>`;
    }).join('');

    container.innerHTML = `
      <div class="gameover-screen pollution-death">
        <div class="death-overlay"></div>
        <h1 class="gameover-title">GAME OVER</h1>
        <p class="gameover-reason">${state.gameOverReason}</p>
        <div class="gameover-stats">
          <div class="stat-row area-highlight">
            <span>최고 도달 지역</span>
            <span>${state.maxArea}</span>
          </div>
          <div class="stat-row">
            <span>최종 턴</span>
            <span>${state.turn}</span>
          </div>
          <div class="stat-row">
            <span>발견한 아이템</span>
            <span>${state.discovered.length} / ${ITEM_POOL.length}</span>
          </div>
        </div>
        <div class="gameover-collection">
          <div class="go-collection-label">수집 현황</div>
          <div class="go-collection-grid">${collectionItems}</div>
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

  private renderClearScreen(
    container: HTMLElement,
    state: ItemHunterState,
    onRestart: () => void,
    onBackToHub: () => void,
  ): void {
    const collectionItems = ITEM_POOL.map((emoji) =>
      `<span class="go-collection-item discovered">${emoji}</span>`
    ).join('');

    container.innerHTML = `
      <div class="gameover-screen game-clear">
        <h1 class="clear-title">GAME CLEAR!</h1>
        <p class="clear-subtitle">\u{1F3C6} 모든 아이템을 수집했습니다!</p>
        <div class="gameover-stats">
          <div class="stat-row area-highlight">
            <span>최종 지역</span>
            <span>${state.area}</span>
          </div>
          <div class="stat-row">
            <span>최종 턴</span>
            <span>${state.turn}</span>
          </div>
        </div>
        <div class="gameover-collection">
          <div class="go-collection-label">컬렉션 완성! ${ITEM_POOL.length} / ${ITEM_POOL.length}</div>
          <div class="go-collection-grid">${collectionItems}</div>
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

import { BaseRenderer } from '../../engine/base-renderer';
import { DungeonNode, IGame, NodeInfo, UpgradeType } from '../../engine/types';
import { UltimateGameState, MYSTERY_EVENT_NAMES, ROULETTE_TIERS, ROULETTE_OUTCOMES, getAreaCost } from './types';
import { UltimateGame } from './game';
import './style.css';

export class UltimateRenderer extends BaseRenderer<UltimateGameState> {
  protected getGameTitle(): string { return '궁극의 게임'; }
  protected getGameSubtitle(): string { return '종합선물세트'; }

  // --- 메인 화면 분기 ---

  renderGameScreen(container: HTMLElement, state: UltimateGameState, game: IGame<UltimateGameState>): void {
    const ultimateGame = game as unknown as UltimateGame;

    if (state.showDungeonResult && state.lastDungeonPopup) {
      this.renderDungeonPopup(container, state, ultimateGame);
      return;
    }
    if (state.showMysteryAnnounce) {
      this.renderMysteryAnnounce(container, state, ultimateGame);
      return;
    }
    if (state.showCasinoScreen) {
      this.renderCasinoScreen(container, state, ultimateGame);
      return;
    }
    if (state.showChoiceScreen) {
      this.renderChoiceEventScreen(container, state, ultimateGame);
      return;
    }
    if (state.showUpgradeScreen) {
      this.renderUpgradeScreen(container, state, game);
      return;
    }

    this.renderChoiceScreen(container, state, game);
  }

  // --- 상태바: 지역 표시 ---

  protected renderStatusBar(state: UltimateGameState): string {
    const pollutionPercent = (state.pollution / state.maxPollution) * 100;
    const pollutionClass = pollutionPercent >= 80 ? 'danger' : pollutionPercent >= 50 ? 'warning' : '';
    const newRecordClass = state.isNewRecord ? 'new-record' : '';
    const areaCost = getAreaCost(state.area);

    return `
      <div class="status-bar ${newRecordClass}">
        <div class="status-row">
          <div class="status-item turn-display ${newRecordClass}">
            <span class="status-label">지역</span>
            <span class="status-value">${state.area}</span>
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
          <div class="status-item">
            <span class="status-label">정비 비용</span>
            <span class="status-value">${areaCost.toLocaleString()}원</span>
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

  // --- 노드 패널 (대박 던전 + ??? 노드) ---

  protected renderNodePanel(node: NodeInfo, index: number, state: UltimateGameState): string {
    if (node.type === 'mystery') {
      return `
        <div class="choice-panel node-mystery" data-index="${index}">
          <div class="panel-header">
            <div class="panel-title">❓ ???</div>
          </div>
          <div class="panel-content">
            <div class="mystery-text">무슨 일이 일어날지 알 수 없다...</div>
          </div>
          <div class="panel-description">???</div>
        </div>
      `;
    }

    if (node.type === 'dungeon' && (node as DungeonNode).isJackpotDungeon) {
      return this.renderJackpotDungeonPanel(node as DungeonNode, index, state);
    }

    if (node.type === 'dungeon') {
      return this.renderDungeonPanel(node as DungeonNode, index, state);
    }

    // 정비소
    return this.renderWorkshopPanel(node, index);
  }

  private getDangerHint(wipeChancePercent: number): string {
    if (wipeChancePercent <= 0) return '끔찍한 일은 일어나지 않음';
    if (wipeChancePercent <= 5) return '조금 위험할수도?';
    if (wipeChancePercent <= 10) return '위험을 감수하세요';
    if (wipeChancePercent <= 15) return '꽤 위험합니다';
    if (wipeChancePercent <= 20) return '아주 위험합니다';
    if (wipeChancePercent <= 25) return '극도로 위험합니다';
    if (wipeChancePercent <= 30) return '살아 돌아올 수 있을까?';
    if (wipeChancePercent <= 35) return '거의 자살 행위입니다';
    return '죽음이 기다리고 있다';
  }

  private renderDungeonPanel(node: DungeonNode, index: number, state: UltimateGameState): string {
    const dangerIcons = '\u{1F480}'.repeat(node.danger);
    const rewardIcons = '\u{1F4B0}'.repeat(node.reward);
    const baseWipeChance = node.danger * 10;
    const reduction = Math.round(state.wipeChanceReduction * 100);
    const actualWipeChance = Math.max(0, baseWipeChance - reduction);
    const hint = this.getDangerHint(actualWipeChance);

    return `
      <div class="choice-panel node-dungeon" data-index="${index}">
        <div class="panel-header">
          <div class="panel-title">⚔️ 던전</div>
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
            <span class="warning-text">⚠️ ${hint}</span>
          </div>
        </div>
        <div class="panel-description">${node.description}</div>
      </div>
    `;
  }

  private renderJackpotDungeonPanel(node: DungeonNode, index: number, _state: UltimateGameState): string {
    // 대박 던전: ???로 표시
    return `
      <div class="choice-panel node-dungeon jackpot-dungeon" data-index="${index}">
        <div class="panel-header">
          <div class="panel-title">💰 대박 던전</div>
          <div class="jackpot-badge">💰 대박 확정! (스크랩 2배)</div>
        </div>
        <div class="panel-content">
          <div class="info-row">
            <span class="info-label">위험도</span>
            <span class="info-value danger jackpot-unknown">???</span>
          </div>
          <div class="info-row">
            <span class="info-label">보상도</span>
            <span class="info-value reward jackpot-unknown">???</span>
          </div>
          <div class="info-row warning-row">
            <span class="warning-text jackpot-unknown">⚠️ ???</span>
          </div>
        </div>
        <div class="panel-description">${node.description}</div>
      </div>
    `;
  }

  private renderWorkshopPanel(node: NodeInfo, index: number): string {
    return `
      <div class="choice-panel node-workshop" data-index="${index}">
        <div class="panel-header">
          <div class="panel-title">🔧 ${node.name}</div>
        </div>
        <div class="panel-content">
          <div class="info-row">
            <span class="info-label">효과</span>
            <span class="info-value">오염도 → 0</span>
          </div>
          <div class="info-row">
            <span class="info-label">효과</span>
            <span class="info-value">스크랩 → 💰</span>
          </div>
        </div>
        <div class="panel-description">${node.description}</div>
      </div>
    `;
  }

  // --- 정비소 (전환 연출 포함) ---

  protected renderUpgradeScreen(container: HTMLElement, state: UltimateGameState, game: IGame<UltimateGameState>): void {
    // 비용은 이미 지불됨. 전환 연출에서 지불 내역 표시
    const paidCost = state.areaCost > 0 ? getAreaCost(state.area - 1) : 0;

    const conversionInfo = state.showConversionInfo ? `
      <div class="conversion-info">
        <div class="conversion-row">스크랩 ${state.conversionAmount} → 💰 ${state.conversionAmount}원 전환</div>
        <div class="conversion-row">지역 ${state.area} 진입 비용: ${paidCost}원 지불 완료 ✓</div>
        <div class="conversion-row">잔액: ${state.money.toLocaleString()}원</div>
      </div>
    ` : '';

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
            <h2>🔧 정비소</h2>
          </div>
          ${conversionInfo}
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
        game.purchaseUpgrade(id);
      });
    });

    container.querySelector('.leave-shop-btn')!.addEventListener('click', () => {
      game.leaveWorkshop();
    });
  }

  // --- 던전 결과 팝업 ---

  private renderDungeonPopup(container: HTMLElement, state: UltimateGameState, game: UltimateGame): void {
    const popup = state.lastDungeonPopup!;
    const lines: string[] = [];

    if (popup.isWipe) {
      lines.push('<div class="popup-line wipe">💀 전멸! 보유 스크랩 전액 손실</div>');
    }

    if (!popup.isWipe && popup.isJackpot) {
      lines.push('<div class="popup-line jackpot">💰 대박! 스크랩 2배</div>');
    }

    if (!popup.isWipe) {
      lines.push(`<div class="popup-line scrap">스크랩 +${popup.scrapGain}</div>`);
    }

    lines.push(`<div class="popup-line pollution">오염도 +${popup.pollutionGain}</div>`);

    if (popup.upgradeDestroyed) {
      lines.push(`<div class="popup-line destroy">⚠️ ${popup.upgradeDestroyed}이(가) 파괴되었습니다</div>`);
    }

    if (popup.isJackpotDungeon) {
      const dangerIcons = '⚠️'.repeat(Math.min(popup.revealedDanger, 8));
      lines.push(`<div class="popup-line revealed-danger">실제 위험도: ${dangerIcons} (${popup.revealedDanger})</div>`);
    }

    const gameOverNotice = state.gameOver
      ? '<div class="popup-gameover">💀 게임오버</div>'
      : '';

    container.innerHTML = `
      <div class="game-screen">
        ${this.renderStatusBar(state)}
        <div class="dungeon-popup-overlay">
          <div class="dungeon-popup">
            <h3>던전 결과</h3>
            <div class="popup-content">
              ${lines.join('')}
            </div>
            ${gameOverNotice}
            <button class="popup-close-btn">${state.gameOver ? '결과 확인' : '확인'}</button>
          </div>
        </div>
      </div>
    `;

    container.querySelector('.popup-close-btn')!.addEventListener('click', () => {
      if (state.gameOver) {
        // 게임오버 시 팝업 닫으면 게임오버 화면으로 이동
        game.closeDungeonPopup();
      } else {
        game.closeDungeonPopup();
      }
    });
  }

  // --- 미스터리 이벤트 안내 팝업 ---

  private renderMysteryAnnounce(container: HTMLElement, state: UltimateGameState, game: UltimateGame): void {
    const eventName = state.mysteryEventType ? MYSTERY_EVENT_NAMES[state.mysteryEventType] : '???';
    const eventIcons: Record<string, string> = {
      casino: '🎰',
      dungeon: '⚔️',
      blessing: '✨',
      curse: '💀',
    };
    const icon = state.mysteryEventType ? eventIcons[state.mysteryEventType] : '❓';

    container.innerHTML = `
      <div class="game-screen">
        ${this.renderStatusBar(state)}
        <div class="mystery-announce-overlay">
          <div class="mystery-announce">
            <h3>❓ ??? 노드</h3>
            <div class="mystery-reveal">
              <div class="mystery-icon">${icon}</div>
              <div class="mystery-name">${eventName}</div>
            </div>
            <button class="mystery-confirm-btn">진행</button>
          </div>
        </div>
      </div>
    `;

    container.querySelector('.mystery-confirm-btn')!.addEventListener('click', () => {
      game.confirmMysteryEvent();
    });
  }

  // --- 도박장 화면 ---

  private renderCasinoScreen(container: HTMLElement, state: UltimateGameState, game: UltimateGame): void {
    // 스피닝 중이면 릴 애니메이션 화면
    if (state.isSpinning && state.lastRouletteResult) {
      this.renderCasinoSpinning(container, state, game);
      return;
    }

    const areaCost = getAreaCost(state.area);
    const lastResult = state.lastRouletteResult;

    const resultDisplay = lastResult ? `
      <div class="roulette-result result-reveal ${lastResult.multiplier === 0 ? 'result-loss' : 'result-win'}">
        <div class="result-label">${lastResult.label}</div>
        <div class="result-detail">
          ${lastResult.multiplier === 0
            ? `스크랩 -${lastResult.cost} 손실`
            : `스크랩 +${lastResult.payout} 획득`}
        </div>
      </div>
    ` : '';

    const tiers = [1, 2, 3].map((tier) => {
      const tierData = ROULETTE_TIERS[tier];
      const canAfford = state.scrapValue >= tierData.cost;
      // 경고: 꽝일 때 지역 비용 못 낼 수 있음
      const worstCase = state.money + (state.scrapValue - tierData.cost);
      const isWarning = worstCase < areaCost;

      return `
        <button class="roulette-btn ${canAfford ? '' : 'disabled'} ${isWarning && canAfford ? 'roulette-warning' : ''}"
                data-tier="${tier}" ${canAfford ? '' : 'disabled'}>
          <div class="roulette-tier">Tier ${tier}</div>
          <div class="roulette-cost">스크랩 ${tierData.cost} 소비</div>
          ${isWarning && canAfford ? '<div class="roulette-warn-text">⚠️ 지역 비용 위험</div>' : ''}
        </button>
      `;
    }).join('');

    container.innerHTML = `
      <div class="game-screen">
        ${this.renderStatusBar(state)}
        <div class="casino-screen">
          <h2>🎰 도박장</h2>
          ${resultDisplay}
          <div class="roulette-tiers">
            ${tiers}
          </div>
          <button class="casino-leave-btn">나가기</button>
        </div>
      </div>
    `;

    container.querySelectorAll('.roulette-btn:not(.disabled)').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tier = parseInt(btn.getAttribute('data-tier')!, 10);
        game.spinRoulette(tier);
      });
    });

    container.querySelector('.casino-leave-btn')!.addEventListener('click', () => {
      game.leaveCasino();
    });
  }

  // --- 룰렛 스피닝 애니메이션 ---

  private renderCasinoSpinning(container: HTMLElement, state: UltimateGameState, game: UltimateGame): void {
    const result = state.lastRouletteResult!;
    const ITEM_HEIGHT = 60;
    const CYCLES = 6;

    // 당첨 outcome 인덱스 찾기
    const winIndex = ROULETTE_OUTCOMES.findIndex((o) => o.multiplier === result.multiplier);

    // 릴 스트립: 전체 outcome × CYCLES + 당첨 인덱스까지
    const stripItems: { multiplier: number; label: string }[] = [];
    for (let c = 0; c < CYCLES; c++) {
      for (const outcome of ROULETTE_OUTCOMES) {
        stripItems.push(outcome);
      }
    }
    for (let i = 0; i <= winIndex; i++) {
      stripItems.push(ROULETTE_OUTCOMES[i]);
    }

    const totalItems = stripItems.length;
    const finalOffset = (totalItems - 1) * ITEM_HEIGHT;

    const stripHTML = stripItems.map((item, idx) => {
      const isFinal = idx === totalItems - 1;
      const colorClass = item.multiplier === 0
        ? 'reel-loss'
        : item.multiplier >= 5
          ? 'reel-jackpot'
          : 'reel-win';
      return `<div class="reel-item ${colorClass} ${isFinal ? 'reel-final' : ''}">${item.label}</div>`;
    }).join('');

    // 비활성 Tier 버튼들
    const disabledTiers = [1, 2, 3].map((tier) => `
      <button class="roulette-btn disabled" disabled>
        <div class="roulette-tier">Tier ${tier}</div>
        <div class="roulette-cost">스크랩 ${ROULETTE_TIERS[tier].cost} 소비</div>
      </button>
    `).join('');

    container.innerHTML = `
      <div class="game-screen">
        ${this.renderStatusBar(state)}
        <div class="casino-screen">
          <h2>🎰 도박장</h2>
          <div class="reel-viewport">
            <div class="reel-strip" style="--reel-final-offset: -${finalOffset}px;">
              ${stripHTML}
            </div>
          </div>
          <div class="roulette-tiers">
            ${disabledTiers}
          </div>
          <button class="casino-leave-btn" disabled>나가기</button>
        </div>
      </div>
    `;

    const strip = container.querySelector('.reel-strip') as HTMLElement;
    if (strip) {
      strip.addEventListener('animationend', () => {
        game.finishSpin();
      }, { once: true });
    }
  }

  // --- 선택의 순간 / 차악 고르기 화면 ---

  private renderChoiceEventScreen(container: HTMLElement, state: UltimateGameState, game: UltimateGame): void {
    const isBlessing = state.choiceEventType === 'blessing';
    const title = isBlessing ? '✨ 선택의 순간' : '💀 차악 고르기';
    const subtitle = isBlessing ? '하나를 선택하세요' : '페널티 하나를 선택해야 합니다';

    let options: { label: string; description: string; disabled: boolean; disabledReason?: string }[];

    if (isBlessing) {
      const hasAntidote = state.antidoteCount > 0;
      options = [
        { label: '🌿 정화', description: `현재 오염도 50% 감소 (${state.pollution} → ${Math.floor(state.pollution / 2)})`, disabled: false },
        { label: '🧪 해독 주스', description: '해독 주스 1개 획득', disabled: hasAntidote, disabledReason: '이미 보유 중' },
        { label: '💎 스크랩 보너스', description: '보유 스크랩 +60', disabled: false },
      ];
    } else {
      const hasPurchased = state.upgrades.some((u) => u.purchased);
      options = [
        { label: '☢️ 오염 폭주', description: '오염도 +30', disabled: false },
        { label: '🚫 정비소 봉쇄', description: '앞으로 3턴간 정비소 미등장', disabled: false },
        { label: '💥 장비 파손', description: '구매한 업그레이드 중 무작위 1개 제거', disabled: !hasPurchased, disabledReason: '적용 중인 업그레이드 없음' },
      ];
    }

    const optionButtons = options.map((opt, i) => `
      <button class="choice-event-btn ${opt.disabled ? 'disabled' : ''}" data-index="${i}" ${opt.disabled ? 'disabled' : ''}>
        <div class="choice-event-label">${opt.label}</div>
        <div class="choice-event-desc">${opt.disabled ? opt.disabledReason : opt.description}</div>
      </button>
    `).join('');

    container.innerHTML = `
      <div class="game-screen">
        ${this.renderStatusBar(state)}
        <div class="choice-event-screen">
          <h2>${title}</h2>
          <p class="choice-event-subtitle">${subtitle}</p>
          <div class="choice-event-options">
            ${optionButtons}
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('.choice-event-btn:not(.disabled)').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-index')!, 10);
        if (isBlessing) {
          game.selectBlessing(idx);
        } else {
          game.selectCurse(idx);
        }
      });
    });
  }

  // --- 게임오버 화면 ---

  renderGameOverScreen(
    container: HTMLElement,
    state: UltimateGameState,
    onRestart: () => void,
    onBackToHub: () => void,
  ): void {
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

    const deathClass = isWipe ? 'wipe-death' : state.gameOverReason?.includes('오염도') ? 'pollution-death' : 'cost-death';

    container.innerHTML = `
      <div class="gameover-screen ${deathClass}">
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
}

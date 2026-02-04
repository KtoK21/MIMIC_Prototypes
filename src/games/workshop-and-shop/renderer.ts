import { BaseRenderer } from '../../engine/base-renderer';
import { IGame, NodeInfo, UpgradeType } from '../../engine/types';
import { WorkshopShopState, getRequiredVisits } from './types';
import './style.css';

export class WorkshopShopRenderer extends BaseRenderer<WorkshopShopState> {
  protected getGameTitle(): string { return '무작위 정비소 & 상점'; }
  protected getGameSubtitle(): string { return '정비소와 상점을 활용해 살아남아라'; }

  // 상점 노드 패널 렌더링
  protected renderNodePanel(node: NodeInfo, index: number, state: WorkshopShopState): string {
    if (node.type !== 'shop') {
      return super.renderNodePanel(node, index, state);
    }

    // 상점 패널
    return `
      <div class="choice-panel node-shop" data-index="${index}">
        <div class="panel-header">
          <div class="panel-title">\u{1F6D2} ${node.name}</div>
        </div>
        <div class="panel-content">
          <div class="info-row">
            <span class="info-label">효과</span>
            <span class="info-value">장비 구매</span>
          </div>
          <div class="info-row">
            <span class="info-label">소지금</span>
            <span class="info-value">${state.money.toLocaleString()}원</span>
          </div>
        </div>
        <div class="panel-description">${node.description}</div>
      </div>
    `;
  }

  // 상점 업그레이드 화면: 해금 티어 표시
  protected renderUpgradeScreen(
    container: HTMLElement,
    state: WorkshopShopState,
    game: IGame<WorkshopShopState>,
  ): void {
    const upgradeItems = state.upgrades
      .map((upgrade) => {
        const required = getRequiredVisits(upgrade.id);
        const isUnlocked = state.workshopVisits >= required;

        let statusClass = '';
        let statusText = '';

        if (!isUnlocked) {
          statusClass = 'tier-locked';
          statusText = `\u{1F512} 정비소 ${required}회 방문 필요`;
        } else if (upgrade.id === 'antidote') {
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
            <h2>\u{1F6D2} 상점</h2>
            <p class="shop-visits-info">정비소 방문: ${state.workshopVisits}회</p>
          </div>
          <div class="upgrade-list">
            ${upgradeItems}
          </div>
          <button class="leave-shop-btn">상점 나가기</button>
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
}

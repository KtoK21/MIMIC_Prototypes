import { BaseRenderer } from '../../engine/base-renderer';
import { DungeonNode, GAME_CONFIG, NodeInfo } from '../../engine/types';
import { AreaConquestState } from './types';
import './style.css';

export class AreaConquestRenderer extends BaseRenderer<AreaConquestState> {
  protected getGameTitle(): string { return '지역 정복'; }
  protected getGameSubtitle(): string { return '보스를 처치하고 다음 지역으로 진격하라'; }

  // 상태바: 턴 대신 지역 표시
  protected renderStatusBar(state: AreaConquestState): string {
    const pollutionPercent = (state.pollution / state.maxPollution) * 100;
    const pollutionClass = pollutionPercent >= 80 ? 'danger' : pollutionPercent >= 50 ? 'warning' : '';
    const newRecordClass = state.isNewRecord ? 'new-record' : '';

    return `
      <div class="status-bar ${newRecordClass}">
        <div class="status-row">
          <div class="status-item turn-display ${newRecordClass}">
            <span class="status-label">지역</span>
            <span class="status-value">${state.minDanger}</span>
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

  // 보스 던전 패널에 진격 뱃지 추가
  protected renderNodePanel(node: NodeInfo, index: number, state: AreaConquestState): string {
    if (node.type !== 'dungeon' || node.name !== '보스 던전') {
      return super.renderNodePanel(node, index, state);
    }

    const dungeonNode = node as DungeonNode;
    const dangerIcons = '\u{1F480}'.repeat(dungeonNode.danger);
    const rewardIcons = '\u{1F4B0}'.repeat(dungeonNode.reward);
    const baseWipeChance = dungeonNode.danger * 5;
    const reduction = Math.round(state.wipeChanceReduction * 100);
    const actualWipeChance = Math.max(0, baseWipeChance - reduction);
    const canAdvance = state.minDanger < GAME_CONFIG.MAX_DANGER;

    return `
      <div class="choice-panel node-dungeon boss-dungeon" data-index="${index}">
        <div class="panel-header">
          <div class="panel-title">\u2694\uFE0F ${node.name}</div>
          ${canAdvance
            ? `<div class="boss-badge">\u{1F6A9} \uC9C0\uC5ED ${state.minDanger + 1} \uC9C4\uACA9</div>`
            : '<div class="boss-badge final">\u{1F451} \uCD5C\uC885 \uC9C0\uC5ED</div>'}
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
            <span class="warning-text">\u26A0\uFE0F ${actualWipeChance}% 확률로 전멸</span>
          </div>
        </div>
        <div class="panel-description">${node.description}</div>
      </div>
    `;
  }

  // 게임오버: 최고 도달 지역 강조
  renderGameOverScreen(
    container: HTMLElement,
    state: AreaConquestState,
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

    const deathClass = isWipe ? 'wipe-death' : 'pollution-death';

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

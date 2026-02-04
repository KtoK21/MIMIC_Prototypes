import { BaseRenderer } from '../../engine/base-renderer';
import { ComboDungeonState } from './types';
import './style.css';

export class ComboDungeonRenderer extends BaseRenderer<ComboDungeonState> {
  protected getGameTitle(): string { return '콤보 던전'; }
  protected getGameSubtitle(): string { return '연속 클리어로 최고 콤보를 달성하라'; }

  // 상태바: 턴 대신 콤보 표시
  protected renderStatusBar(state: ComboDungeonState): string {
    const pollutionPercent = (state.pollution / state.maxPollution) * 100;
    const pollutionClass = pollutionPercent >= 80 ? 'danger' : pollutionPercent >= 50 ? 'warning' : '';
    const newRecordClass = state.isNewRecord ? 'new-record' : '';

    return `
      <div class="status-bar ${newRecordClass}">
        <div class="status-row">
          <div class="status-item turn-display ${newRecordClass}">
            <span class="status-label">콤보</span>
            <span class="status-value">${state.combo}</span>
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

  // 게임오버: 최대 콤보 강조
  renderGameOverScreen(
    container: HTMLElement,
    state: ComboDungeonState,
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
          <div class="stat-row combo-highlight">
            <span>최대 콤보</span>
            <span>${state.maxCombo}</span>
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

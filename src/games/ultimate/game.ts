import { BaseGame, createNode, getRandomNodeType } from '../../engine/base-game';
import {
  DungeonNode,
  GAME_CONFIG,
  GameOverResult,
  NodeInfo,
  NodeType,
  UpgradeType,
} from '../../engine/types';
import {
  UltimateGameState,
  DungeonPopup,
  MysteryEventType,
  MYSTERY_WEIGHTS,
  ROULETTE_TIERS,
  getAreaCost,
} from './types';

export class UltimateGame extends BaseGame<UltimateGameState> {
  getGameId(): string {
    return 'ultimate';
  }

  protected createInitialState(): UltimateGameState {
    const base = super.createInitialState();
    const area = 1;
    const areaCost = getAreaCost(area);

    // 첫 턴: 던전만 (초반 턴 제한)
    return {
      ...base,
      area,
      maxArea: area,
      startHighScore: base.highScore,
      showDungeonResult: false,
      lastDungeonPopup: null,
      showConversionInfo: false,
      conversionAmount: 0,
      areaCost,
      showMysteryAnnounce: false,
      mysteryEventType: null,
      showCasinoScreen: false,
      isSpinning: false,
      showChoiceScreen: false,
      choiceEventType: null,
      lastRouletteResult: null,
      firstCasinoSpin: true,
      workshopBanTurns: 0,
    };
  }

  // --- 노드 선택 분기 ---

  selectNode(index: number): void {
    if (this.state.gameOver) return;
    if (index < 0 || index >= this.state.currentChoices.length) return;

    const selected = this.state.currentChoices[index];

    switch (selected.type) {
      case 'dungeon':
        this.processDungeon(selected as DungeonNode);
        this.state.dungeonOnlyStreak++;
        this.state.forceDungeonOnly = false;
        // 팝업 표시 후 대기 (advanceTurn은 closeDungeonPopup에서)
        this.state.showDungeonResult = true;
        this.emitState();
        return;

      case 'workshop':
        this.processWorkshop();
        this.state.dungeonOnlyStreak = 0;
        this.state.forceDungeonOnly = true;
        this.state.showUpgradeScreen = true;
        this.emitState();
        return;

      case 'mystery':
        this.processMystery();
        return;
    }
  }

  // --- 던전 결과 팝업 닫기 ---

  closeDungeonPopup(): void {
    this.state.showDungeonResult = false;
    this.state.lastDungeonPopup = null;

    if (this.state.gameOver) {
      this.emitState();
      return;
    }

    this.advanceTurn();
  }

  // --- 던전 처리 (전멸→스크랩 손실, 대박 오염면제 제거, 업그레이드 파괴) ---

  protected processDungeon(node: DungeonNode): void {
    const popup: DungeonPopup = {
      isWipe: false,
      pollutionGain: 0,
      scrapGain: 0,
      isJackpot: false,
      isJackpotDungeon: !!node.isJackpotDungeon,
      revealedDanger: node.danger,
      upgradeDestroyed: null,
    };

    // 1. 전멸 판정
    const baseWipeChance = node.danger * GAME_CONFIG.WIPE_CHANCE_PER_DANGER;
    const wipeChance = Math.max(0, baseWipeChance - this.state.wipeChanceReduction);
    const isWipe = Math.random() < wipeChance;

    if (isWipe) {
      popup.isWipe = true;
      this.state.scrapValue = 0;
    }

    // 2. 업그레이드 파괴 판정 (전멸과 별개)
    const destroyChance = Math.max(0, baseWipeChance - this.state.wipeChanceReduction);
    if (Math.random() < destroyChance) {
      const purchased = this.state.upgrades.filter((u) => u.purchased);
      if (purchased.length > 0) {
        const target = purchased[Math.floor(Math.random() * purchased.length)];
        target.purchased = false;
        this.reverseUpgradeEffect(target.id);
        popup.upgradeDestroyed = target.name;
      }
    }

    // 3. 대박 판정 (전멸 시 건너뜀)
    let isJackpot = false;
    if (!isWipe) {
      if (node.isJackpotDungeon) {
        isJackpot = true; // 대박 던전은 100% 대박
      } else {
        const jackpotChance = GAME_CONFIG.BASE_JACKPOT_CHANCE + this.state.jackpotChance;
        isJackpot = Math.random() < jackpotChance;
      }
      popup.isJackpot = isJackpot;
    }

    // 4. 스크랩 획득 (전멸 시 건너뜀)
    if (!isWipe) {
      const scrapMin = GAME_CONFIG.SCRAP_MIN;
      const scrapMax = GAME_CONFIG.SCRAP_MAX_BASE + node.reward * GAME_CONFIG.SCRAP_MAX_SCALE;
      let scrapGain = Math.floor(Math.random() * (scrapMax - scrapMin + 1)) + scrapMin;
      if (isJackpot) {
        scrapGain *= 2;
      }
      this.state.scrapValue += scrapGain;
      popup.scrapGain = scrapGain;
    }

    // 5. 오염도 증가 (전멸/대박 무관, 항상 증가)
    const pollutionMin = node.danger * GAME_CONFIG.POLLUTION_MIN_BASE + GAME_CONFIG.POLLUTION_MIN_FLAT;
    const pollutionMax = node.danger * GAME_CONFIG.POLLUTION_MAX_SCALE + GAME_CONFIG.POLLUTION_MAX_BASE + GAME_CONFIG.POLLUTION_MIN_FLAT;
    const pollutionGain = Math.floor(Math.random() * (pollutionMax - pollutionMin + 1)) + pollutionMin;
    this.state.pollution += pollutionGain;
    popup.pollutionGain = pollutionGain;

    if (this.state.pollution > this.state.maxPollution) {
      this.state.pollution = this.state.maxPollution;
    }

    this.state.lastDungeonPopup = popup;

    // 오염도 게임오버 체크
    if (this.state.pollution >= this.state.maxPollution) {
      this.state.gameOver = true;
      this.state.gameOverReason = '오염도가 한계치를 초과했습니다...';
    }
  }

  // 업그레이드 효과 역적용
  private reverseUpgradeEffect(upgradeId: UpgradeType): void {
    switch (upgradeId) {
      case 'flashlight':
        this.state.wipeChanceReduction = Math.max(0, this.state.wipeChanceReduction - 0.05);
        break;
      case 'lantern':
        this.state.wipeChanceReduction = Math.max(0, this.state.wipeChanceReduction - 0.10);
        break;
      case 'pollution_capacity':
        this.state.maxPollution = Math.max(GAME_CONFIG.BASE_POLLUTION_MAX, this.state.maxPollution - 50);
        break;
      case 'jackpot_chance':
        this.state.jackpotChance = 0;
        break;
      case 'extra_choice':
        this.state.choiceCount = 2;
        break;
      case 'antidote':
        this.state.antidoteCount = 0;
        break;
    }
  }

  // --- 정비소 처리 (전환 → 비용 지불 → 업그레이드) ---

  protected processWorkshop(): void {
    const conversionAmount = this.state.scrapValue;
    this.state.money += this.state.scrapValue;
    this.state.scrapValue = 0;
    this.state.pollution = 0;

    const areaCost = getAreaCost(this.state.area);
    this.state.showConversionInfo = true;
    this.state.conversionAmount = conversionAmount;
    this.state.areaCost = areaCost;

    // 비용 지불 판정
    if (this.state.money < areaCost) {
      this.state.gameOver = true;
      this.state.gameOverReason = `지역 비용 ${areaCost}원을 지불할 소지금이 부족합니다...`;
      return;
    }

    // 비용 선지불 → 업그레이드 화면에서 잔액으로 구매
    this.state.money -= areaCost;
    this.state.area++;
    this.state.minDanger = this.state.area;
    if (this.state.area > this.state.maxArea) {
      this.state.maxArea = this.state.area;
    }
    this.state.areaCost = getAreaCost(this.state.area);
  }

  leaveWorkshop(): void {
    this.state.showUpgradeScreen = false;
    this.state.showConversionInfo = false;
    this.advanceTurn();
  }

  // --- 게임오버 판정 ---

  protected checkGameOver(): GameOverResult {
    if (this.state.gameOver) {
      return { isOver: true, reason: this.state.gameOverReason };
    }
    if (this.state.pollution >= this.state.maxPollution) {
      return { isOver: true, reason: '오염도가 한계치를 초과했습니다...' };
    }
    return { isOver: false };
  }

  // --- ??? 미스터리 노드 처리 ---

  private processMystery(): void {
    // 스크랩 0이면 도박장 제외
    const available = this.state.scrapValue <= 0
      ? MYSTERY_WEIGHTS.filter((w) => w.type !== 'casino')
      : MYSTERY_WEIGHTS;

    // 가중치 기반 이벤트 추첨
    const totalWeight = available.reduce((sum, w) => sum + w.weight, 0);
    let roll = Math.random() * totalWeight;
    let eventType: MysteryEventType = available[0].type;

    for (const entry of available) {
      roll -= entry.weight;
      if (roll <= 0) {
        eventType = entry.type;
        break;
      }
    }

    this.state.mysteryEventType = eventType;
    this.state.showMysteryAnnounce = true;
    this.emitState();
  }

  // 미스터리 이벤트 안내 팝업 확인
  confirmMysteryEvent(): void {
    this.state.showMysteryAnnounce = false;
    const eventType = this.state.mysteryEventType;

    switch (eventType) {
      case 'casino':
        this.state.showCasinoScreen = true;
        this.emitState();
        break;

      case 'dungeon': {
        // 랜덤 던전 생성 (대박 던전 10% 확률 포함)
        const node = this.createAreaDungeon();
        this.processDungeon(node);
        this.state.showDungeonResult = true;
        this.emitState();
        break;
      }

      case 'blessing':
        this.state.showChoiceScreen = true;
        this.state.choiceEventType = 'blessing';
        this.emitState();
        break;

      case 'curse':
        this.state.showChoiceScreen = true;
        this.state.choiceEventType = 'curse';
        this.emitState();
        break;
    }
  }

  // --- 도박장 (룰렛) ---

  spinRoulette(tier: number): void {
    const tierData = ROULETTE_TIERS[tier];
    if (!tierData) return;
    if (this.state.scrapValue < tierData.cost) return;
    if (this.state.isSpinning) return;

    this.state.scrapValue -= tierData.cost;

    // 첫 룰렛 첫 시도: 꽝 제외
    const isFirstSpin = this.state.firstCasinoSpin;
    if (isFirstSpin) {
      this.state.firstCasinoSpin = false;
    }

    const outcomes = isFirstSpin
      ? tierData.outcomes.filter(o => o.multiplier > 0)
      : tierData.outcomes;

    // 확률 재정규화
    const totalChance = outcomes.reduce((sum, o) => sum + o.chance, 0);

    // 확률 판정
    let roll = Math.random() * totalChance;
    let selectedOutcome = outcomes[0];

    for (const outcome of outcomes) {
      roll -= outcome.chance;
      if (roll <= 0) {
        selectedOutcome = outcome;
        break;
      }
    }

    const payout = tierData.cost * selectedOutcome.multiplier;
    this.state.scrapValue += payout;

    this.state.lastRouletteResult = {
      tier: tier as 1 | 2 | 3,
      cost: tierData.cost,
      payout,
      multiplier: selectedOutcome.multiplier,
      label: selectedOutcome.label,
    };

    this.state.isSpinning = true;
    this.emitState();
  }

  finishSpin(): void {
    this.state.isSpinning = false;
    this.emitState();
  }

  leaveCasino(): void {
    this.state.showCasinoScreen = false;
    this.state.isSpinning = false;
    this.state.lastRouletteResult = null;
    this.state.mysteryEventType = null;
    this.advanceTurn();
  }

  // --- 선택의 순간 (blessing) ---

  selectBlessing(index: number): void {
    switch (index) {
      case 0: // 정화: 오염도 50% 감소
        this.state.pollution = Math.floor(this.state.pollution / 2);
        break;
      case 1: // 해독 주스 1개 획득
        this.state.antidoteCount = 1;
        break;
      case 2: // 스크랩 +60
        this.state.scrapValue += 60;
        break;
    }

    this.state.showChoiceScreen = false;
    this.state.choiceEventType = null;
    this.state.mysteryEventType = null;
    this.advanceTurn();
  }

  // --- 차악 고르기 (curse) ---

  selectCurse(index: number): void {
    switch (index) {
      case 0: // 오염 폭주: 오염도 +30
        this.state.pollution += 30;
        if (this.state.pollution > this.state.maxPollution) {
          this.state.pollution = this.state.maxPollution;
        }
        break;
      case 1: // 정비소 봉쇄: 3턴
        this.state.workshopBanTurns = 3;
        break;
      case 2: { // 장비 파손: 무작위 1개 제거
        const purchased = this.state.upgrades.filter((u) => u.purchased);
        if (purchased.length > 0) {
          const target = purchased[Math.floor(Math.random() * purchased.length)];
          target.purchased = false;
          this.reverseUpgradeEffect(target.id);
        }
        break;
      }
    }

    this.state.showChoiceScreen = false;
    this.state.choiceEventType = null;
    this.state.mysteryEventType = null;

    // 오염도 게임오버 체크
    if (this.state.pollution >= this.state.maxPollution) {
      this.state.gameOver = true;
      this.state.gameOverReason = '오염도가 한계치를 초과했습니다...';
      this.emitState();
      return;
    }

    this.advanceTurn();
  }

  // --- 턴 진행 (선택지 생성) ---

  protected advanceTurn(): void {
    this.state.turn++;
    this.updateHighScore();

    // 봉쇄 카운터 감소
    if (this.state.workshopBanTurns > 0) {
      this.state.workshopBanTurns--;
    }

    const choices = this.generateUltimateChoices();
    this.state.currentChoices = choices;

    const result = this.checkGameOver();
    if (result.isOver) {
      this.state.gameOver = true;
      this.state.gameOverReason = result.reason;
    }

    this.emitState();
  }

  // 커스텀 선택지 생성
  private generateUltimateChoices(): NodeInfo[] {
    const choices: NodeInfo[] = [];
    const usedDangers = new Set<number>();
    let mysteryUsed = false;
    let workshopUsed = false;
    const turn = this.state.turn;

    // 이전 턴 타입 수집 (정비소 연속 등장 방지)
    const prevTypes = new Set<string>();
    for (const c of this.state.currentChoices) {
      prevTypes.add(c.type);
    }

    for (let i = 0; i < this.state.choiceCount; i++) {
      // 허용 타입 결정
      const allowedTypes: NodeType[] = ['dungeon'];

      // 정비소 허용 조건: 같은 턴 미사용, 오염도>0, 이전 턴 미등장, 봉쇄 아님, turn>3
      if (
        !workshopUsed &&
        this.state.pollution > 0 &&
        !prevTypes.has('workshop') &&
        this.state.workshopBanTurns === 0 &&
        turn > 3
      ) {
        allowedTypes.push('workshop');
      }

      // ??? 허용 조건: 같은 턴 미사용, turn>1
      if (!mysteryUsed && turn > 1) {
        allowedTypes.push('mystery');
      }

      // 오염도 비율에 따라 정비소 가중치 동적 조정 (2 → 3 → 4)
      const pollutionRatio = this.state.pollution / this.state.maxPollution;
      const workshopWeight = pollutionRatio >= 0.7 ? 6 : pollutionRatio >= 0.5 ? 4 : 2;
      const weightOverrides: Partial<Record<NodeType, number>> = { workshop: workshopWeight };
      const type = getRandomNodeType(allowedTypes, weightOverrides);

      if (type === 'mystery') {
        mysteryUsed = true;
        choices.push({
          type: 'mystery',
          name: '???',
          description: '???',
        });
      } else if (type === 'workshop') {
        workshopUsed = true;
        choices.push({
          type: 'workshop',
          name: '정비소',
          description: '오염을 정화하고 스크랩을 현금화한다',
        });
      } else {
        // 던전: 10% 확률로 대박 던전
        if (Math.random() < 0.1) {
          const jackpotNode = this.createJackpotDungeonNode();
          choices.push(jackpotNode);
        } else {
          const node = createNode('dungeon', this.state.minDanger, usedDangers);
          if (node.type === 'dungeon') {
            usedDangers.add(node.danger);
          }
          choices.push(node);
        }
      }
    }

    return choices;
  }

  // 대박 던전 노드 생성
  private createJackpotDungeonNode(): DungeonNode {
    const minDanger = Math.max(this.state.minDanger - 1, GAME_CONFIG.MIN_DANGER);
    const maxDanger = Math.min(this.state.minDanger + 1, GAME_CONFIG.MAX_DANGER) + 3;
    const danger = Math.floor(Math.random() * (maxDanger - minDanger + 1)) + minDanger;

    return {
      type: 'dungeon',
      name: '대박 던전',
      description: '위험을 예측할 수 없다...',
      danger,
      reward: danger,
      isJackpotDungeon: true,
    };
  }

  // 지역 기반 랜덤 던전 생성 (??? → 던전 이벤트용)
  private createAreaDungeon(): DungeonNode {
    // 10% 확률로 대박 던전
    if (Math.random() < 0.1) {
      return this.createJackpotDungeonNode();
    }

    const node = createNode('dungeon', this.state.minDanger);
    return node as DungeonNode;
  }

  // --- 최고 기록 = maxArea ---

  protected updateHighScore(): void {
    const wasRecord = this.state.highScore > this.state.startHighScore;
    if (this.state.maxArea > this.state.highScore) {
      this.state.highScore = this.state.maxArea;
      this.saveHighScore(this.state.maxArea);
    }
    this.state.isNewRecord = !wasRecord && this.state.highScore > this.state.startHighScore;
  }
}

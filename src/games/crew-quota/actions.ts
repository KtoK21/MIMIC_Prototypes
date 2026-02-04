import { ActionDef, ActionResult, DungeonActionSummary } from './types';

// ===== 긍정 행동 풀 =====

const POSITIVE_ACTIONS: ActionDef[] = [
  {
    id: 'survive_1h',
    name: '1시간 생존',
    category: 'positive',
    scoreMin: 10, scoreMax: 10,
    weight: 3,
  },
  {
    id: 'scrap_found',
    name: '스크랩 획득',
    category: 'positive',
    scoreMin: 5, scoreMax: 20,
    weight: 4,
    grantsScrap: true,
    scrapMin: 10, scrapMax: 40,
  },
  {
    id: 'scrap_to_tram',
    name: '스크랩을 트램에 내려놓음',
    category: 'positive',
    scoreMin: 5, scoreMax: 5,
    weight: 2,
    grantsScrap: true,
    scrapMin: 5, scrapMax: 15,
  },
  {
    id: 'mimic_kill',
    name: '미믹 처치',
    category: 'positive',
    scoreMin: 20, scoreMax: 20,
    weight: 1,
  },
  {
    id: 'first_monster',
    name: '처음으로 몬스터 조우',
    category: 'positive',
    scoreMin: 5, scoreMax: 15,
    weight: 2,
  },
  {
    id: 'challenge_10_scrap',
    name: "'10개 이상 스크랩 모으기' 도전과제",
    category: 'positive',
    scoreMin: 10, scoreMax: 10,
    weight: 1,
  },
  {
    id: 'challenge_full_inv',
    name: "'인벤토리 꽉 채우기' 도전과제",
    category: 'positive',
    scoreMin: 3, scoreMax: 3,
    weight: 1,
  },
  {
    id: 'challenge_all_survive',
    name: "'전원 생존' 도전과제",
    category: 'positive',
    scoreMin: 20, scoreMax: 20,
    weight: 1,
  },
  // 추가 긍정 행동
  {
    id: 'rare_item_found',
    name: '희귀 아이템 발견',
    category: 'positive',
    scoreMin: 8, scoreMax: 15,
    weight: 1,
    grantsScrap: true,
    scrapMin: 15, scrapMax: 30,
  },
  {
    id: 'secret_room',
    name: '비밀 방 발견',
    category: 'positive',
    scoreMin: 10, scoreMax: 25,
    weight: 1,
  },
  {
    id: 'rescue_crew',
    name: '고립된 동료 구출',
    category: 'positive',
    scoreMin: 12, scoreMax: 12,
    weight: 1,
  },
  {
    id: 'perfect_escape',
    name: '완벽한 탈출',
    category: 'positive',
    scoreMin: 8, scoreMax: 8,
    weight: 2,
  },
  {
    id: 'monster_dodge',
    name: '몬스터 회피 성공',
    category: 'positive',
    scoreMin: 3, scoreMax: 8,
    weight: 2,
  },
  {
    id: 'power_restored',
    name: '시설 전원 복구',
    category: 'positive',
    scoreMin: 7, scoreMax: 7,
    weight: 1,
  },
];

// ===== 부정 행동 풀 =====

const NEGATIVE_ACTIONS: ActionDef[] = [
  {
    id: 'one_death',
    name: '한 명 사망',
    category: 'negative',
    scoreMin: -10, scoreMax: -10,
    weight: 3,
  },
  {
    id: 'scrap_destroyed',
    name: '스크랩 파괴',
    category: 'negative',
    scoreMin: -20, scoreMax: -5,
    weight: 2,
  },
  {
    id: 'total_wipe',
    name: '전원 사망',
    category: 'negative',
    scoreMin: 0, scoreMax: 0,
    weight: 1,
    resetsScore: true,
  },
  {
    id: 'hit_crew',
    name: '동료를 때림',
    category: 'negative',
    scoreMin: -3, scoreMax: -3,
    weight: 2,
  },
  {
    id: 'kill_crew',
    name: '동료 처치',
    category: 'negative',
    scoreMin: -30, scoreMax: -30,
    weight: 0.5,
  },
  // 추가 부정 행동
  {
    id: 'equipment_lost',
    name: '장비 분실',
    category: 'negative',
    scoreMin: -12, scoreMax: -5,
    weight: 2,
  },
  {
    id: 'trap_triggered',
    name: '함정 발동',
    category: 'negative',
    scoreMin: -8, scoreMax: -4,
    weight: 2,
  },
  {
    id: 'panic_retreat',
    name: '공포에 의한 퇴각',
    category: 'negative',
    scoreMin: -6, scoreMax: -6,
    weight: 1,
  },
];

const ALL_ACTIONS: ActionDef[] = [...POSITIVE_ACTIONS, ...NEGATIVE_ACTIONS];

// ===== 행동 선택 알고리즘 =====

export interface ActionGenerationOptions {
  danger: number;
  actionCount: number;
  hasLuckyCharm: boolean;
}

/**
 * 위험도(danger)에 따른 행동 선택.
 * - 부정 행동 가중치 보너스 = danger * 0.5 (lucky_charm 시 x0.5)
 * - 긍정 행동 가중치 보너스 = (6 - danger) * 0.3
 * - "전원 사망"은 위험도 3+ 에서만 등장
 */
export function generateActions(options: ActionGenerationOptions): ActionDef[] {
  const { danger, actionCount, hasLuckyCharm } = options;

  const negativeBonus = danger * 0.5 * (hasLuckyCharm ? 0.5 : 1);
  const positiveBonus = (6 - danger) * 0.3;

  const weightedPool: { action: ActionDef; weight: number }[] = [];

  for (const action of ALL_ACTIONS) {
    let weight = action.weight;
    if (action.category === 'negative') {
      weight += negativeBonus;
    } else {
      weight += positiveBonus;
    }
    if (action.resetsScore && danger < 3) {
      weight = 0;
    }
    if (weight > 0) {
      weightedPool.push({ action, weight });
    }
  }

  const selected: ActionDef[] = [];

  // 긍정 행동 최소 1개 보장: 첫 번째 슬롯은 긍정 풀에서만 선택
  const positivePool = weightedPool.filter((e) => e.action.category === 'positive');
  const positiveTotalWeight = positivePool.reduce((sum, e) => sum + e.weight, 0);

  if (positivePool.length > 0) {
    let roll = Math.random() * positiveTotalWeight;
    for (const entry of positivePool) {
      roll -= entry.weight;
      if (roll <= 0) {
        selected.push(entry.action);
        break;
      }
    }
    if (selected.length === 0) {
      selected.push(positivePool[0].action);
    }
  }

  // 나머지 슬롯은 전체 풀에서 선택
  const totalWeight = weightedPool.reduce((sum, e) => sum + e.weight, 0);

  for (let i = selected.length; i < actionCount; i++) {
    let roll = Math.random() * totalWeight;
    for (const entry of weightedPool) {
      roll -= entry.weight;
      if (roll <= 0) {
        selected.push(entry.action);
        break;
      }
    }
    if (selected.length <= i) {
      selected.push(weightedPool[0].action);
    }
  }

  return selected;
}

// ===== 행동 결과 계산 =====

export interface ScoreModifiers {
  hasSafetyNet: boolean;
  hasScoreBonus: boolean;
  hasScrapBonus: boolean;
  hasRevivalProtocol: boolean;
}

export function resolveActions(
  actions: ActionDef[],
  currentScore: number,
  modifiers: ScoreModifiers,
): DungeonActionSummary {
  const results: ActionResult[] = [];
  let runningScore = currentScore;
  let totalScoreChange = 0;
  let totalScrapChange = 0;
  let scoreResetOccurred = false;

  for (const action of actions) {
    let scoreChange = 0;
    let scrapChange = 0;
    let scoreReset = false;

    if (action.resetsScore) {
      scoreReset = true;
      scoreResetOccurred = true;

      if (modifiers.hasRevivalProtocol) {
        const currentTotal = runningScore + totalScoreChange;
        const halfScore = Math.floor(currentTotal / 2);
        scoreChange = halfScore - (runningScore + totalScoreChange);
      } else {
        scoreChange = -(runningScore + totalScoreChange);
      }
    } else {
      const rawScore = action.scoreMin === action.scoreMax
        ? action.scoreMin
        : randomInt(action.scoreMin, action.scoreMax);

      if (action.category === 'negative' && modifiers.hasSafetyNet) {
        scoreChange = Math.ceil(rawScore * 0.7);
      } else if (action.category === 'positive' && modifiers.hasScoreBonus) {
        scoreChange = Math.floor(rawScore * 1.2);
      } else {
        scoreChange = rawScore;
      }

      if (action.grantsScrap && action.scrapMin !== undefined && action.scrapMax !== undefined) {
        const rawScrap = randomInt(action.scrapMin, action.scrapMax);
        scrapChange = modifiers.hasScrapBonus
          ? Math.floor(rawScrap * 1.5)
          : rawScrap;
      }
    }

    totalScoreChange += scoreChange;
    totalScrapChange += scrapChange;
    results.push({ action, scoreChange, scrapChange, scoreReset });
  }

  return {
    results,
    totalScoreChange,
    totalScrapChange,
    scoreResetOccurred,
  };
}

function randomInt(min: number, max: number): number {
  if (min > max) {
    [min, max] = [max, min];
  }
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

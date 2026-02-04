# 공용 게임 룰 스펙

> 이 문서는 AI 에이전트(Claude)가 게임 엔진의 공용 룰을 이해하기 위한 스펙 문서입니다.
> 모든 게임은 이 공용 룰을 기본으로 상속받으며, 필요 시 오버라이드할 수 있습니다.
> 구현 위치: `src/engine/base-game.ts`, `src/engine/base-renderer.ts`, `src/engine/types.ts`

---

## 1. 자원 시스템

| 자원 | 설명 | 초기값 |
|------|------|--------|
| **소지금 (money)** | 정비소에서 스크랩을 환전하여 획득. 업그레이드 구매에 사용 | 0 |
| **오염도 (pollution)** | 던전 탐험 시 증가. 최대치 도달 시 게임오버 | 0 |
| **오염도 최대치 (maxPollution)** | 오염도 한계. 업그레이드로 증가 가능 | 100 |
| **스크랩 (scrapValue)** | 던전에서 획득. 정비소에서 소지금으로 환전 | 0 |

---

## 2. 턴 진행

- 매 턴 선택지(2~3개)가 제시됨
- 플레이어가 선택지 하나를 선택하면 해당 노드 효과 처리 후 다음 턴으로 진행
- **예외**: 정비소 선택 시 업그레이드 화면이 표시되며, "정비소 나가기" 클릭 후 다음 턴 진행
- 턴 수 = 생존 기록. 최고 기록(highScore)은 localStorage에 저장

---

## 3. 게임오버 조건

게임오버는 **두 가지 조건** 중 하나가 충족되면 발생합니다:

### 3-1. 전멸 (던전 탐험 중)

- 던전 탐험 시 `위험도 * 5%` 확률로 전멸
- 전멸 확률은 업그레이드(손전등, 랜턴)로 감소 가능
- 실제 전멸 확률 = `max(0, 위험도 * 0.05 - wipeChanceReduction)`
- 전멸 시 화면 흔들림 + 빨간 플래시 연출

### 3-2. 오염도 초과

- `pollution >= maxPollution` 이면 게임오버
- 턴 진행 시점(`advanceTurn`)에서 체크
- 오염도 초과 시 보라색 테마 게임오버 화면

### 오버라이드 포인트

```typescript
// base-game.ts: checkGameOver()
protected checkGameOver(): GameOverResult {
  if (this.state.gameOver) {
    return { isOver: true, reason: this.state.gameOverReason };
  }
  if (this.state.pollution >= this.state.maxPollution) {
    return { isOver: true, reason: '오염도가 한계치를 초과했습니다...' };
  }
  return { isOver: false };
}
```

서브클래스에서 오버라이드하여 조건 변경 가능 (예: 전멸만 게임오버, 오염도 무시).

---

## 4. 노드 타입

### 4-1. 던전 (dungeon)

- **위험도 (danger)**: 1~5 범위. 현재 `minDanger ± 1` 범위에서 랜덤 결정
- **보상도 (reward)**: 위험도와 동일 값
- **효과**:
  - 전멸 확률 체크: `위험도 * 5% - wipeChanceReduction`
  - 오염도 증가: `위험도 * 5 ~ 위험도 * 8 + 12` 범위 랜덤
  - 스크랩 획득: `20 ~ 20 + 보상도 * 30` 범위 랜덤
  - 대박 확률: `BASE_JACKPOT_CHANCE(10%) + jackpotChance` 확률로 스크랩 x2

### 4-2. 정비소 (workshop)

- **효과**:
  - 스크랩 → 소지금 환전 (scrapValue → money)
  - 오염도 → 0 초기화
  - 최소 위험도(minDanger) +1 증가 (최대 5)
  - 업그레이드 구매 화면 표시 (showUpgradeScreen = true)
- **턴 진행**: 정비소 나가기 버튼 클릭 시 다음 턴 진행

> **참고**: 이전에 별도로 존재하던 "상점(shop)" 노드는 정비소에 통합되었습니다.
> 정비소 방문 시 자동으로 환전 + 정화 + 업그레이드 구매가 모두 가능합니다.

---

## 5. 선택지 생성 규칙

구현: `base-game.ts` 내부 `generateChoices()` 함수

### 기본 규칙

1. **선택지 수**: `choiceCount` (기본 2, 업그레이드로 3 가능)
2. **노드 가중치**: 던전 10 : 정비소 2
3. **같은 턴 내 위험도 중복 방지**: 같은 턴의 선택지에서 동일 위험도의 던전이 중복 등장하지 않음

### 정비소 등장 조건

- 오염도가 0보다 클 때만 등장 가능
- 이전 턴에 정비소가 선택지에 있었으면 이번 턴에는 등장하지 않음 (연속 등장 방지)

### 정비소 방문 직후

- `forceDungeonOnly = true`: 모든 선택지가 던전만
- `dungeonOnlyStreak = 0`: 리셋

### 던전 선택 시

- `dungeonOnlyStreak++`: 연속 던전 카운트 증가
- `forceDungeonOnly = false`: 다음 턴에 정비소 등장 가능

> **참고**: "이전 턴 위험도 중복 방지" 규칙은 제거되었습니다.
> 같은 턴 내에서만 위험도 중복을 방지합니다.

---

## 6. 업그레이드 시스템

정비소 방문 시 소지금으로 구매 가능합니다.

### 기본 업그레이드 목록

| ID | 이름 | 설명 | 가격 | 효과 |
|----|------|------|------|------|
| `flashlight` | 손전등 | 던전 전멸 확률 -5% | 50원 | `wipeChanceReduction += 0.05` |
| `pollution_capacity` | 정화 필터 | 오염도 최대치 +50 | 100원 | `maxPollution += 50` |
| `lantern` | 랜턴 | 던전 전멸 확률 -10% | 150원 | `wipeChanceReduction += 0.10` |
| `jackpot_chance` | 행운의 부적 | 대박(스크랩 x2) 확률 20% | 150원 | `jackpotChance = 0.2` |
| `extra_choice` | 정찰 드론 | 선택지 3개로 증가 | 200원 | `choiceCount = 3` |
| `antidote` | 해독 주스 | 사용 시 오염도 20% 감소 | 50원 | `antidoteCount = 1` (최대 1개) |

### 업그레이드 구매 규칙

- 소지금이 가격 이상이어야 구매 가능
- 일반 업그레이드는 1회 구매 (`purchased = true`)
- 해독 주스는 소지 중이면 추가 구매 불가 (`antidoteCount > 0`이면 거부)

### 해독 주스 (아이템)

- 사용 시 오염도 20% 감소: `pollution -= maxPollution * 0.2`
- 최대 1개 소지
- 게임 화면에서 직접 사용 (정비소 밖에서도 가능)

### 오버라이드 포인트

```typescript
// base-game.ts: applyUpgradeEffect()
protected applyUpgradeEffect(upgradeId: UpgradeType): void { ... }
```

서브클래스에서 오버라이드하여 효과 변경/추가 가능.

---

## 7. UI/UX 공통 규칙

### 상태바

턴, 최고기록, 소지금, 스크랩, 오염도 게이지를 표시합니다.

- 오염도 게이지 색상: 50% 미만 → 초록, 50% 이상 → 노랑(warning), 80% 이상 → 빨강(danger)
- 최고기록 갱신 시 "NEW RECORD!" 뱃지 + 골드 빛남 효과

### 선택지 패널

- 던전: 위험도(해골 아이콘), 보상도(돈 아이콘), 전멸 확률 표시
- 정비소: "오염도 → 0", "스크랩 → 돈" 효과 표시

### 게임오버 화면

- 전멸(wipe-death): 화면 흔들림 + 빨간 플래시 + 빨간 테마
- 오염도 초과(pollution-death): 보라색 테마
- 최종 턴, 최종 소지금 표시
- "다시 시작", "게임 목록" 버튼

### 시작 화면

- 게임 타이틀 + 서브타이틀 + "게임 시작" 버튼
- BaseRenderer의 `getGameTitle()`, `getGameSubtitle()` 오버라이드로 커스터마이징

### 허브 화면

- 등록된 게임들이 카드 형태로 표시
- 카드: 아이콘, 이름, 서브타이틀, 버전
- 게임 내에서 "← 게임 목록" 버튼으로 허브 복귀

---

## 8. 기술 스택

- **언어**: TypeScript (strict mode)
- **번들러**: Vite 7
- **프레임워크**: 없음 (vanilla DOM 조작)
- **스타일**: 순수 CSS (CSS 변수 사용)
- **저장소**: localStorage (GameStorage 래퍼, `game_{id}_` 접두사)

---

## 9. 밸런스 상수

`src/engine/types.ts`의 `GAME_CONFIG`에 정의:

```typescript
GAME_CONFIG = {
  BASE_POLLUTION_MAX: 100,       // 오염도 초기 최대치
  WIPE_CHANCE_PER_DANGER: 0.05,  // 위험도당 전멸 확률 (5%)
  BASE_JACKPOT_CHANCE: 0.1,      // 기본 대박 확률 (10%)
  STARTING_DANGER_LEVEL: 1,      // 시작 위험도
  MIN_DANGER: 1,                 // 최소 위험도
  MAX_DANGER: 5,                 // 최대 위험도
  POLLUTION_MIN_BASE: 5,         // 오염도 증가 최소 = danger * 5
  POLLUTION_MAX_BASE: 12,        // 오염도 증가 최대 기본값
  POLLUTION_MAX_SCALE: 8,        // 오염도 증가 최대 = danger * 8 + 12
  SCRAP_MIN: 20,                 // 스크랩 획득 최소
  SCRAP_MAX_BASE: 20,            // 스크랩 획득 최대 기본값
  SCRAP_MAX_SCALE: 30,           // 스크랩 획득 최대 = 20 + reward * 30
}
```

---

## 10. BaseGameState 전체 필드

```typescript
interface BaseGameState {
  // 자원
  money: number;              // 소지금
  pollution: number;          // 현재 오염도
  maxPollution: number;       // 오염도 최대치
  scrapValue: number;         // 보유 스크랩

  // 턴/진행
  turn: number;               // 현재 턴
  highScore: number;          // 최고 기록 (턴 수)
  isNewRecord: boolean;       // 최고 기록 갱신 여부

  // 게임오버
  gameOver: boolean;
  gameOverReason?: string;

  // 선택지
  choiceCount: number;        // 선택지 수 (기본 2)
  currentChoices: NodeInfo[]; // 현재 선택지 목록
  forceDungeonOnly: boolean;  // 정비소 직후 던전만 표시
  dungeonOnlyStreak: number;  // 연속 던전 선택 횟수

  // 전투/탐험
  jackpotChance: number;      // 대박 확률 (0~1)
  wipeChanceReduction: number;// 전멸 확률 감소량 (0~1)
  minDanger: number;          // 현재 최소 위험도 (정비소마다 +1)

  // 아이템
  antidoteCount: number;      // 해독 주스 소지 수

  // 업그레이드
  upgrades: Upgrade[];        // 업그레이드 목록

  // UI 상태
  showUpgradeScreen: boolean; // 정비소 업그레이드 화면 표시 여부
}
```

---

## 11. 게임 흐름 다이어그램

```
[허브 화면] → 게임 선택 → [시작 화면] → 게임 시작
                                           ↓
                                    [선택지 화면] ←──────────────┐
                                     ↓          ↓               │
                               던전 선택    정비소 선택          │
                                 ↓              ↓               │
                            전멸 확률 체크   스크랩→돈           │
                             ↓       ↓      오염도→0            │
                          전멸    생존     위험도+1              │
                           ↓       ↓        ↓                   │
                        [게임오버] 오염도↑  [업그레이드 화면]    │
                                  스크랩↑    ↓                   │
                                   ↓      정비소 나가기          │
                                턴 진행 ─────────────────────────┘
                                   ↓
                              게임오버 체크
                               ↓        ↓
                          오염도 초과   계속
                              ↓          ↓
                           [게임오버]  [선택지 화면]
```

---

## 12. 무작위 정비소 게임 고유 룰

현재 무작위 정비소(random-workshop) 게임은 공용 룰만 사용하며 고유 룰이 없습니다.
`RandomWorkshopGame`은 `getGameId()` 반환만 구현하고, `RandomWorkshopRenderer`는 타이틀/서브타이틀만 오버라이드합니다.

향후 고유 룰을 추가할 경우 `src/games/random-workshop/game.ts`에서 해당 훅을 오버라이드하세요.

---

## 부록: 주요 변경 이력

- **상점 노드 제거**: 기존에 독립적이던 "상점(shop)" 노드가 정비소에 통합됨. 정비소 선택 시 환전 + 정화 + 업그레이드 구매가 모두 처리됨.
- **이전 턴 위험도 중복 방지 제거**: 같은 턴 내에서만 위험도 중복을 방지. 이전 턴의 위험도는 고려하지 않음.
- **NodeType 변경**: `'dungeon' | 'workshop' | 'shop'` → `'dungeon' | 'workshop'`
- **IGame 옵셔널 메서드 추가**: `submitRequired?()`, `submitThreshold?()` — 아이템 헌터 게임의 정비소 납품 2단계 플로우를 위해 추가. 공용 `BaseGame`에는 구현되지 않으며, 서브클래스에서 선택적으로 구현.
- **BASE_JACKPOT_CHANCE 추가**: `GAME_CONFIG`에 기본 대박 확률 10% 상수 추가. 기존에 `jackpotChance`만 사용하던 것에서 `BASE_JACKPOT_CHANCE + jackpotChance`로 변경.

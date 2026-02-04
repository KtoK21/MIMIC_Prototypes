# 새 게임 추가 가이드

> 이 문서는 AI 에이전트(Claude)가 새 게임을 추가할 때 참조하는 절차서입니다.
> 컨텍스트 유실 시 이 문서를 읽고 작업을 이어가세요.

---

## 아키텍처 요약

```
src/
  main.ts                          ← 엔트리: 게임 등록 + Platform 초기화
  style.css                        ← 글로벌 CSS 변수 + 리셋만

  engine/                          ← 공용 게임 엔진 (모든 게임이 상속)
    types.ts                       ← BaseGameState, IGame, IRenderer, 상수
    base-game.ts                   ← BaseGame<S> 추상 클래스 (전체 게임 로직)
    base-renderer.ts               ← BaseRenderer<S> 추상 클래스 (전체 렌더링)

  platform/                        ← 허브 + 게임 라이프사이클
    platform.ts                    ← 허브 화면, 게임 실행/복귀
    registry.ts                    ← GameRegistry 싱글턴
    storage.ts                     ← 네임스페이스 localStorage 래퍼
    types.ts                       ← GameMeta 인터페이스
    styles/
      platform.css                 ← 허브 UI 스타일
      base-game.css                ← 공통 게임 UI 스타일

  games/
    random-workshop/               ← 기존 게임: 무작위 정비소 (최소 래퍼)
      index.ts                     ← GameMeta export
      game.ts                      ← RandomWorkshopGame extends BaseGame
      renderer.ts                  ← RandomWorkshopRenderer extends BaseRenderer
      types.ts                     ← RandomWorkshopGameState 타입 별칭
      style.css                    ← 게임 전용 스타일 오버라이드
```

### 핵심 패턴: 추상 클래스 상속 + 제네릭

```
BaseGame<S extends BaseGameState>
  └─ RandomWorkshopGame extends BaseGame           ← getGameId() 만 구현
  └─ NewGame extends BaseGame<NewState>            ← 필요 시 훅 오버라이드

BaseRenderer<S extends BaseGameState>
  └─ RandomWorkshopRenderer extends BaseRenderer   ← getGameTitle/Subtitle 만 구현
  └─ NewRenderer extends BaseRenderer<NewState>
```

---

## 절차

### 1단계: 디렉토리 생성

```
src/games/{game-id}/
  index.ts
  game.ts
  renderer.ts
  types.ts      ← 고유 상태가 필요한 경우만
  style.css     ← 고유 스타일이 필요한 경우만
```

`{game-id}`는 kebab-case 영문 식별자 (예: `random-workshop`, `survival`, `tower-defense`).

### 2단계: types.ts 작성

공용 `BaseGameState`를 그대로 쓰는 경우 (무작위 정비소와 동일한 구조):

```typescript
import { BaseGameState } from '../../engine/types';

export type MyGameState = BaseGameState;
```

고유 상태 필드가 필요한 경우:

```typescript
import { BaseGameState } from '../../engine/types';

export interface MyGameState extends BaseGameState {
  // 이 게임에만 있는 필드
  customField: number;
}
```

### 3단계: game.ts 작성

**최소 구현** (공용 룰만 사용):

```typescript
import { BaseGame } from '../../engine/base-game';

export class MyGame extends BaseGame {
  getGameId(): string {
    return 'my-game';
  }
}
```

**커스텀 로직이 필요한 경우** (오버라이드 가능한 훅 활용):

```typescript
import { BaseGame } from '../../engine/base-game';
import { GameOverResult, UpgradeType } from '../../engine/types';
import { MyGameState } from './types';

export class MyGame extends BaseGame<MyGameState> {
  getGameId(): string {
    return 'my-game';
  }

  // 초기 상태 커스터마이징
  protected createInitialState(): MyGameState {
    const base = super.createInitialState();
    return {
      ...base,
      customField: 42,
    };
  }

  // 게임오버 조건 변경 (예: 전멸만, 오염도 무시)
  protected checkGameOver(): GameOverResult {
    if (this.state.gameOver) {
      return { isOver: true, reason: this.state.gameOverReason };
    }
    // 오염도 체크 제거 → 전멸만 게임오버
    return { isOver: false };
  }

  // 업그레이드 효과 변경/추가
  protected applyUpgradeEffect(upgradeId: UpgradeType): void {
    super.applyUpgradeEffect(upgradeId);
    // 추가 효과...
  }
}
```

### 4단계: renderer.ts 작성

**최소 구현**:

```typescript
import { BaseRenderer } from '../../engine/base-renderer';
import './style.css';

export class MyRenderer extends BaseRenderer {
  protected getGameTitle(): string { return 'MY GAME'; }
  protected getGameSubtitle(): string { return '게임 설명'; }
}
```

**커스텀 렌더링이 필요한 경우**:

BaseRenderer의 `protected` 메서드를 오버라이드:

| 메서드 | 용도 |
|--------|------|
| `getGameTitle()` | 시작 화면 타이틀 |
| `getGameSubtitle()` | 시작 화면 서브타이틀 |
| `renderChoiceScreen()` | 선택지 화면 전체 |
| `renderUpgradeScreen()` | 정비소(업그레이드) 화면 전체 |
| `renderStatusBar()` | 상태바 HTML |
| `renderNodePanel()` | 개별 노드 패널 HTML |

`renderStartScreen()`, `renderGameScreen()`, `renderGameOverScreen()`도 오버라이드 가능하지만, 보통 위의 protected 메서드만 오버라이드하면 충분합니다.

### 5단계: index.ts 작성

```typescript
import { GameMeta } from '../../platform/types';
import { MyGame } from './game';
import { MyRenderer } from './renderer';

export const myGameMeta: GameMeta = {
  id: 'my-game',
  name: 'MY GAME',
  subtitle: '게임 설명',
  icon: '🎮',           // 허브 카드에 표시될 아이콘
  accentColor: '#ff0',   // 게임 헤더 이름 색상 (CSS color)
  version: '1.0.0',
  createGame: (onStateChange) => new MyGame(onStateChange),
  createRenderer: () => new MyRenderer(),
};
```

### 6단계: style.css 작성

게임 전용 스타일이 필요한 경우만 작성. `[data-game="my-game"]` 접두사로 스코프:

```css
/* MY GAME 전용 스타일 오버라이드 */
[data-game="my-game"] .choice-panel {
  border-color: #ff6600;
}
```

스코프 원리: Platform이 게임 실행 시 컨테이너에 `data-game="{id}"` 속성을 설정합니다.

### 7단계: main.ts에 등록

```typescript
// 기존 코드
import { randomWorkshopMeta } from './games/random-workshop';
registry.register(randomWorkshopMeta);

// 새 게임 추가
import { myGameMeta } from './games/my-game';
registry.register(myGameMeta);
```

이것만으로 허브 화면에 새 게임 카드가 자동 표시됩니다.

### 8단계: 빌드 검증

```bash
npx tsc --noEmit      # 타입 체크
npx vite build         # 프로덕션 빌드
npm run dev            # 개발 서버 실행 후 수동 테스트
```

---

## BaseGame 오버라이드 가능 훅 목록

| 훅 | 시그니처 | 기본 동작 | 오버라이드 예시 |
|-----|---------|----------|---------------|
| `getGameId()` | `abstract` | 없음 (필수 구현) | `return 'random-workshop'` |
| `createInitialState()` | `→ S` | BaseGameState 기본값 생성 | 고유 필드 추가 |
| `checkGameOver()` | `→ GameOverResult` | 전멸 OR 오염도 초과 | 전멸만 체크 |
| `applyUpgradeEffect()` | `(id: UpgradeType) → void` | 6종 기본 업그레이드 효과 적용 | 추가 업그레이드 효과 |
| `processDungeon()` | `(node: DungeonNode) → void` | 전멸 확률 → 오염도 증가 → 스크랩 획득 | 보상 구조 변경 |
| `processWorkshop()` | `() → void` | 스크랩→돈, 오염도→0, 위험도+1 | 정비소 효과 변경 |

### IGame 옵셔널 메서드

서브클래스에서 정비소 납품 등 게임 고유 상호작용이 필요한 경우 `IGame` 인터페이스의 옵셔널 메서드를 구현할 수 있습니다.

| 메서드 | 시그니처 | 설명 |
|--------|---------|------|
| `submitRequired?()` | `() → void` | 필수 아이템 납품 (아이템 헌터 등) |
| `submitThreshold?()` | `() → void` | 대량 납품 (아이템 헌터 등) |

렌더러에서는 `game.submitRequired?.()` 형태로 옵셔널 체이닝으로 호출합니다.

---

## BaseRenderer 오버라이드 가능 훅 목록

| 훅 | 시그니처 | 기본 동작 |
|-----|---------|----------|
| `getGameTitle()` | `→ string` | `'GAME'` |
| `getGameSubtitle()` | `→ string` | `'게임을 시작하세요'` |
| `renderStartScreen()` | `(container, onStart)` | 타이틀 + 시작 버튼 |
| `renderGameScreen()` | `(container, state, game)` | showUpgradeScreen 분기 |
| `renderGameOverScreen()` | `(container, state, onRestart, onBackToHub)` | 전멸/오염 분기 연출 |
| `renderChoiceScreen()` | `(container, state, game)` | 상태바 + 해독주스 + 선택 패널 |
| `renderUpgradeScreen()` | `(container, state, game)` | 정비소 화면 |
| `renderStatusBar()` | `(state) → string` | 턴, 최고기록, 소지금, 스크랩, 오염도 |
| `renderNodePanel()` | `(node, index, state) → string` | 던전/정비소 패널 |

---

## GameMeta 인터페이스

```typescript
interface GameMeta {
  id: string;                           // 고유 식별자 (kebab-case)
  name: string;                         // 허브 카드 표시 이름
  subtitle: string;                     // 허브 카드 부제
  icon: string;                         // 허브 카드 아이콘 (이모지 또는 텍스트)
  accentColor: string;                  // 게임별 고유 액센트 컬러 (CSS color 값, 예: '#8bf')
  version: string;                      // 버전 (semver)
  createGame: (cb) => IGame;            // 게임 인스턴스 팩토리
  createRenderer: () => IRenderer;      // 렌더러 인스턴스 팩토리
}
```

`accentColor`는 게임 플레이 중 상단 게임 헤더의 이름 색상에 사용됩니다. CSS 커스텀 프로퍼티 `--game-accent`로 컨테이너에 설정되므로, 게임 전용 CSS에서도 `var(--game-accent)`로 참조 가능합니다.

---

## localStorage 네이밍 규칙

`GameStorage` 클래스가 자동으로 `game_{id}_` 접두사를 붙입니다.

- 예: `game_random-workshop_high_score`, `game_my-game_high_score`
- 게임 내부에서는 `this.storage.get('high_score')`처럼 접두사 없이 사용

---

## CSS 스코프 규칙

- 공통 스타일: `src/platform/styles/base-game.css` (모든 게임에 적용)
- 게임 전용 스타일: `src/games/{id}/style.css` (`[data-game="{id}"]` 접두사 사용)
- Platform이 `container.setAttribute('data-game', gameId)`를 호출하여 스코프 활성화

---

## 참고: 기존 무작위 정비소 게임 구조

무작위 정비소(random-workshop)는 공용 룰만 사용하므로 최소 래퍼로 구현되어 있습니다:

- `game.ts`: 7줄 (`getGameId()` 반환만)
- `renderer.ts`: 7줄 (`getGameTitle()`, `getGameSubtitle()` 반환만)
- `types.ts`: 4줄 (`RandomWorkshopGameState = BaseGameState` 별칭)
- `index.ts`: 13줄 (GameMeta export)

새 게임이 공용 룰과 동일한 규칙을 사용한다면 무작위 정비소와 동일한 구조로 최소 래퍼만 작성하면 됩니다.

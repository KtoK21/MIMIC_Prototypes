// 미니게임 타일맵 정의

export enum TileType {
  EMPTY = 0,
  WALL = 1,
  GOAL = 2,
}

export interface MapDef {
  name: string;
  grid: TileType[][];
  playerStart: { x: number; y: number };
  monsterSpawns: { x: number; y: number }[];
  scatterCorners: { x: number; y: number }[];
}

const W = TileType.WALL;
const E = TileType.EMPTY;
const G = TileType.GOAL;

// 맵 1: 기본 — 열린 공간 중심, 산발적 벽
const MAP_BASIC: MapDef = {
  name: '기본 구역',
  grid: [
    [W, W, W, W, W, W, W, W, W, W],
    [W, E, E, E, E, E, E, E, E, W],
    [W, E, W, W, E, E, W, W, E, W],
    [W, E, W, E, E, E, E, W, E, W],
    [W, E, E, E, W, W, E, E, E, W],
    [W, E, E, E, W, W, E, E, E, W],
    [W, E, W, E, E, E, E, W, E, W],
    [W, E, W, W, E, E, W, W, E, W],
    [W, E, E, E, E, E, E, E, E, W],
    [W, W, W, W, G, G, W, W, W, W],
  ],
  playerStart: { x: 1, y: 1 },
  monsterSpawns: [
    { x: 8, y: 1 }, { x: 1, y: 8 }, { x: 8, y: 8 },
    { x: 4, y: 3 }, { x: 5, y: 6 },
  ],
  scatterCorners: [
    { x: 8, y: 1 }, { x: 1, y: 8 }, { x: 8, y: 8 },
    { x: 1, y: 1 }, { x: 8, y: 4 },
  ],
};

// 맵 2: 미로 — 통로 형태, 이동 경로 제한
const MAP_MAZE: MapDef = {
  name: '미로 구역',
  grid: [
    [W, W, W, W, W, W, W, W, W, W],
    [W, E, E, E, W, E, E, E, E, W],
    [W, W, W, E, W, E, W, W, E, W],
    [W, E, E, E, E, E, E, W, E, W],
    [W, E, W, W, W, W, E, W, E, W],
    [W, E, W, E, E, E, E, E, E, W],
    [W, E, W, E, W, W, W, W, E, W],
    [W, E, E, E, W, E, E, E, E, W],
    [W, E, W, E, E, E, W, E, E, W],
    [W, W, W, W, G, W, W, W, W, W],
  ],
  playerStart: { x: 1, y: 1 },
  monsterSpawns: [
    { x: 8, y: 1 }, { x: 1, y: 7 }, { x: 8, y: 7 },
    { x: 5, y: 3 }, { x: 3, y: 5 },
  ],
  scatterCorners: [
    { x: 8, y: 1 }, { x: 1, y: 8 }, { x: 8, y: 8 },
    { x: 1, y: 1 }, { x: 5, y: 5 },
  ],
};

// 맵 3: 개방 — 벽이 적고 넓은 공간
const MAP_OPEN: MapDef = {
  name: '개방 구역',
  grid: [
    [W, W, W, W, W, W, W, W, W, W],
    [W, E, E, E, E, E, E, E, E, W],
    [W, E, E, E, E, E, E, E, E, W],
    [W, E, E, W, E, E, W, E, E, W],
    [W, E, E, E, E, E, E, E, E, W],
    [W, E, E, E, E, E, E, E, E, W],
    [W, E, E, W, E, E, W, E, E, W],
    [W, E, E, E, E, E, E, E, E, W],
    [W, E, E, E, E, E, E, E, E, W],
    [W, W, W, W, G, G, W, W, W, W],
  ],
  playerStart: { x: 1, y: 1 },
  monsterSpawns: [
    { x: 8, y: 8 }, { x: 8, y: 1 }, { x: 1, y: 8 },
    { x: 4, y: 4 }, { x: 5, y: 5 },
  ],
  scatterCorners: [
    { x: 8, y: 8 }, { x: 8, y: 1 }, { x: 1, y: 8 },
    { x: 1, y: 1 }, { x: 8, y: 4 },
  ],
};

// 맵 4: 복도 — 긴 복도와 교차점
const MAP_CORRIDORS: MapDef = {
  name: '복도 구역',
  grid: [
    [W, W, W, W, W, W, W, W, W, W],
    [W, E, E, E, E, E, E, E, E, W],
    [W, E, W, E, W, E, W, E, W, W],
    [W, E, W, E, W, E, W, E, E, W],
    [W, E, E, E, E, E, E, E, E, W],
    [W, E, E, E, E, E, E, E, E, W],
    [W, E, W, E, W, E, W, E, E, W],
    [W, E, W, E, W, E, W, E, W, W],
    [W, E, E, E, E, E, E, E, E, W],
    [W, W, W, W, W, G, W, W, W, W],
  ],
  playerStart: { x: 1, y: 1 },
  monsterSpawns: [
    { x: 8, y: 1 }, { x: 1, y: 8 }, { x: 8, y: 8 },
    { x: 3, y: 4 }, { x: 7, y: 5 },
  ],
  scatterCorners: [
    { x: 8, y: 1 }, { x: 1, y: 8 }, { x: 8, y: 8 },
    { x: 1, y: 1 }, { x: 5, y: 4 },
  ],
};

// 맵 5: 십자 — 중앙 십자 통로 (코너는 열린 행으로 연결)
const MAP_CROSS: MapDef = {
  name: '십자 구역',
  grid: [
    [W, W, W, W, W, W, W, W, W, W],
    [W, E, E, E, E, E, E, E, E, W],
    [W, E, E, W, E, E, W, E, E, W],
    [W, E, W, W, E, E, W, W, E, W],
    [W, E, E, E, E, E, E, E, E, W],
    [W, E, E, E, E, E, E, E, E, W],
    [W, E, W, W, E, E, W, W, E, W],
    [W, E, E, W, E, E, W, E, E, W],
    [W, E, E, E, E, E, E, E, E, W],
    [W, W, W, W, G, G, W, W, W, W],
  ],
  playerStart: { x: 4, y: 4 },
  monsterSpawns: [
    { x: 1, y: 1 }, { x: 8, y: 1 }, { x: 1, y: 8 },
    { x: 8, y: 8 }, { x: 7, y: 4 },
  ],
  scatterCorners: [
    { x: 1, y: 1 }, { x: 8, y: 1 }, { x: 1, y: 8 },
    { x: 8, y: 8 }, { x: 4, y: 1 },
  ],
};

export const ALL_MAPS: MapDef[] = [MAP_BASIC, MAP_MAZE, MAP_OPEN, MAP_CORRIDORS, MAP_CROSS];

export function getRandomMap(): MapDef {
  return ALL_MAPS[Math.floor(Math.random() * ALL_MAPS.length)];
}

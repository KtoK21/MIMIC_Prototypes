import './style.css';
import './platform/styles/platform.css';
import './platform/styles/base-game.css';

import { Platform } from './platform/platform';
import { registry } from './platform/registry';
import { migrateLocalStorage } from './platform/storage';

// 게임 등록
import { randomWorkshopMeta } from './games/random-workshop';
import { comboDungeonMeta } from './games/combo-dungeon';
import { areaConquestMeta } from './games/area-conquest';
import { workshopShopMeta } from './games/workshop-and-shop';
import { itemHunterMeta } from './games/item-hunter';
import { itemHunterShopMeta } from './games/item-hunter-shop';
import { crewQuotaMeta } from './games/crew-quota';
import { ultimateMeta } from './games/ultimate';
registry.register(randomWorkshopMeta);
registry.register(comboDungeonMeta);
registry.register(areaConquestMeta);
registry.register(workshopShopMeta);
registry.register(itemHunterMeta);
registry.register(itemHunterShopMeta);
registry.register(crewQuotaMeta);
registry.register(ultimateMeta);

// localStorage 마이그레이션 (레거시 키 → 네임스페이스 키)
migrateLocalStorage();

// 플랫폼 초기화
const app = document.querySelector<HTMLDivElement>('#app')!;
const platform = new Platform(app);
platform.renderHub();

(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))s(a);new MutationObserver(a=>{for(const n of a)if(n.type==="childList")for(const i of n.addedNodes)i.tagName==="LINK"&&i.rel==="modulepreload"&&s(i)}).observe(document,{childList:!0,subtree:!0});function t(a){const n={};return a.integrity&&(n.integrity=a.integrity),a.referrerPolicy&&(n.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?n.credentials="include":a.crossOrigin==="anonymous"?n.credentials="omit":n.credentials="same-origin",n}function s(a){if(a.ep)return;a.ep=!0;const n=t(a);fetch(a.href,n)}})();class P{games=new Map;register(e){this.games.set(e.id,e)}get(e){return this.games.get(e)}getAll(){return Array.from(this.games.values())}}const $=new P;class G{container;currentGame=null;currentRenderer=null;currentMeta=null;constructor(e){this.container=e}renderHub(){this.cleanup(),this.container.removeAttribute("data-game"),this.container.style.removeProperty("--game-accent");const e=$.getAll();this.container.innerHTML=`
      <div class="hub-screen">
        <div class="hub-header">
          <h1 class="hub-title">뭐가 좋을까요?</h1>
          <p class="hub-subtitle">게임을 선택하세요</p>
        </div>
        <div class="game-grid">
          ${e.map(t=>`
            <div class="game-card" data-game-id="${t.id}">
              <div class="game-card-icon">${t.icon}</div>
              <div class="game-card-info">
                <div class="game-card-title">${t.name}</div>
                <div class="game-card-subtitle">${t.subtitle}</div>
              </div>
              <div class="game-card-version">v${t.version}</div>
            </div>
          `).join("")}
        </div>
      </div>
    `,this.container.querySelectorAll(".game-card").forEach(t=>{t.addEventListener("click",()=>{const s=t.getAttribute("data-game-id");this.launchGame(s)})})}launchGame(e){const t=$.get(e);if(!t)return;this.cleanup(),this.container.setAttribute("data-game",e),this.container.style.setProperty("--game-accent",t.accentColor),this.currentMeta=t;const s=a=>{a.gameOver?this.currentRenderer.renderGameOverScreen(this.container,a,()=>this.currentGame.start(),()=>this.renderHub()):(this.currentRenderer.renderGameScreen(this.container,a,this.currentGame),this.addBackToHubButton(),this.addGameHeader())};this.currentGame=t.createGame(s),this.currentRenderer=t.createRenderer(),this.currentGame.start()}addGameHeader(){if(!this.currentMeta||this.container.querySelector(".game-header"))return;const e=document.createElement("div");e.className="game-header",e.innerHTML=`
      <span class="game-header-icon">${this.currentMeta.icon}</span>
      <span class="game-header-name">${this.currentMeta.name}</span>
      <span class="game-header-subtitle">${this.currentMeta.subtitle}</span>
    `;const t=this.container.querySelector(".back-to-hub");t?t.after(e):this.container.prepend(e)}addBackToHubButton(){if(this.container.querySelector(".back-to-hub"))return;const e=document.createElement("button");e.className="back-to-hub",e.textContent="← 게임 목록",e.addEventListener("click",()=>this.renderHub()),this.container.prepend(e)}cleanup(){this.currentRenderer?.cleanup?.(),this.currentGame=null,this.currentRenderer=null}}class T{prefix;constructor(e){this.prefix=`game_${e}_`}get(e){return localStorage.getItem(this.prefix+e)}set(e,t){localStorage.setItem(this.prefix+e,t)}remove(e){localStorage.removeItem(this.prefix+e)}}function H(){const h=[{old:"cycle_high_score",new:"game_random-workshop_high_score"},{old:"game_cycle_high_score",new:"game_random-workshop_high_score"}];for(const{old:e,new:t}of h){const s=localStorage.getItem(e);s!==null&&localStorage.getItem(t)===null&&(localStorage.setItem(t,s),localStorage.removeItem(e))}}const j={dungeon:{name:"던전",description:"위험하지만 보상이 있다"},workshop:{name:"정비소",description:"오염을 정화하고 스크랩을 현금화한다"},shop:{name:"상점",description:"소지금으로 장비를 구매한다"}},U={dungeon:10,workshop:2,shop:2},B=[{id:"flashlight",name:"손전등",description:"던전 전멸 확률 -5%",cost:50,purchased:!1},{id:"pollution_capacity",name:"정화 필터",description:"오염도 최대치 +50",cost:100,purchased:!1},{id:"lantern",name:"랜턴",description:"던전 전멸 확률 -10%",cost:150,purchased:!1},{id:"jackpot_chance",name:"행운의 부적",description:"대박 확률 +10% (오염 면제 & 스크랩 x2)",cost:150,purchased:!1},{id:"extra_choice",name:"정찰 드론",description:"선택지가 3개로 증가",cost:200,purchased:!1},{id:"antidote",name:"해독 주스",description:"사용 시 오염도 20% 감소 (최대 1개 소지)",cost:50,purchased:!1}],v={BASE_POLLUTION_MAX:100,WIPE_CHANCE_PER_DANGER:.05,BASE_JACKPOT_CHANCE:.1,STARTING_DANGER_LEVEL:1,MIN_DANGER:1,MAX_DANGER:5,POLLUTION_MIN_BASE:5,POLLUTION_MAX_BASE:12,POLLUTION_MAX_SCALE:8,SCRAP_MIN:20,SCRAP_MAX_BASE:20,SCRAP_MAX_SCALE:30};function x(h){const e=h.map(a=>U[a]),t=e.reduce((a,n)=>a+n,0);let s=Math.random()*t;for(let a=0;a<h.length;a++)if(s-=e[a],s<=0)return h[a];return h[0]}function E(h,e,t=new Set){const s=j[h];if(h==="dungeon"){const a=Math.max(e-1,v.MIN_DANGER),n=Math.min(e+1,v.MAX_DANGER),i=[];for(let r=a;r<=n;r++)t.has(r)||i.push(r);const o=i.length>0?i[Math.floor(Math.random()*i.length)]:Math.floor(Math.random()*(n-a+1))+a;return{type:"dungeon",name:s.name,description:s.description,danger:o,reward:o}}return{type:h,name:s.name,description:s.description}}function R(h){const{count:e,dangerLevel:t,forceDungeonOnly:s,pollution:a,previousChoices:n}=h,i=[],o=new Set,r=new Set;if(n)for(const u of n)r.add(u.type);if(s){for(let u=0;u<e;u++){const c=E("dungeon",t,o);c.type==="dungeon"&&o.add(c.danger),i.push(c)}return i}const l=["dungeon"];a>0&&!r.has("workshop")&&l.push("workshop");const d=new Set;for(let u=0;u<e;u++){const c=l.filter(k=>k==="dungeon"||!d.has(k)),p=c.length>0?c:["dungeon"],g=x(p);g!=="dungeon"&&d.add(g);const y=E(g,t,o);y.type==="dungeon"&&o.add(y.danger),i.push(y)}return i}class A{state;onStateChange;storage;constructor(e){this.onStateChange=e,this.storage=new T(this.getGameId()),this.state=this.createInitialState()}createInitialState(){const e=v.STARTING_DANGER_LEVEL,t=this.loadHighScore();return{money:0,pollution:0,maxPollution:v.BASE_POLLUTION_MAX,scrapValue:0,turn:1,highScore:t,isNewRecord:!1,gameOver:!1,choiceCount:2,currentChoices:R({count:2,dangerLevel:e,forceDungeonOnly:!0,pollution:0}),forceDungeonOnly:!0,dungeonOnlyStreak:0,jackpotChance:0,wipeChanceReduction:0,minDanger:e,antidoteCount:0,upgrades:B.map(s=>({...s})),showUpgradeScreen:!1}}checkGameOver(){return this.state.gameOver?{isOver:!0,reason:this.state.gameOverReason}:this.state.pollution>=this.state.maxPollution?{isOver:!0,reason:"오염도가 한계치를 초과했습니다..."}:{isOver:!1}}applyUpgradeEffect(e){switch(e){case"flashlight":this.state.wipeChanceReduction+=.05;break;case"lantern":this.state.wipeChanceReduction+=.1;break;case"pollution_capacity":this.state.maxPollution+=50;break;case"jackpot_chance":this.state.jackpotChance=.1;break;case"extra_choice":this.state.choiceCount=3;break;case"antidote":this.state.antidoteCount=1;break}}start(){this.state=this.createInitialState(),this.state.highScore=this.loadHighScore(),this.emitState()}getState(){return{...this.state}}selectNode(e){if(this.state.gameOver||e<0||e>=this.state.currentChoices.length)return;const t=this.state.currentChoices[e];switch(t.type){case"dungeon":this.processDungeon(t),this.state.dungeonOnlyStreak++,this.state.forceDungeonOnly=!1;break;case"workshop":this.processWorkshop(),this.state.dungeonOnlyStreak=0,this.state.forceDungeonOnly=!0,this.state.showUpgradeScreen=!0,this.emitState();return}this.state.gameOver?this.emitState():this.advanceTurn()}processDungeon(e){const t=e.danger*v.WIPE_CHANCE_PER_DANGER,s=Math.max(0,t-this.state.wipeChanceReduction);if(Math.random()<s){this.state.gameOver=!0,this.state.gameOverReason="던전에서 전멸했습니다...";return}const a=v.BASE_JACKPOT_CHANCE+this.state.jackpotChance,n=Math.random()<a,i=v.SCRAP_MIN,o=v.SCRAP_MAX_BASE+e.reward*v.SCRAP_MAX_SCALE;let r=Math.floor(Math.random()*(o-i+1))+i;if(n&&(r*=2),this.state.scrapValue+=r,!n){const l=e.danger*v.POLLUTION_MIN_BASE,d=e.danger*v.POLLUTION_MAX_SCALE+v.POLLUTION_MAX_BASE,u=Math.floor(Math.random()*(d-l+1))+l;this.state.pollution+=u,this.state.pollution>this.state.maxPollution&&(this.state.pollution=this.state.maxPollution)}}processWorkshop(){this.state.money+=this.state.scrapValue,this.state.scrapValue=0,this.state.pollution=0,this.state.minDanger<v.MAX_DANGER&&this.state.minDanger++}purchaseUpgrade(e){const t=this.state.upgrades.find(s=>s.id===e);if(!t||this.state.money<t.cost)return!1;if(e==="antidote"){if(this.state.antidoteCount>0)return!1}else if(t.purchased)return!1;return this.state.money-=t.cost,t.purchased=!0,this.applyUpgradeEffect(e),this.emitState(),!0}leaveWorkshop(){this.state.showUpgradeScreen=!1,this.advanceTurn()}useAntidote(){if(this.state.antidoteCount<=0||this.state.gameOver)return!1;this.state.antidoteCount--;const e=Math.floor(this.state.maxPollution*.2);return this.state.pollution=Math.max(0,this.state.pollution-e),this.emitState(),!0}advanceTurn(){this.state.turn++,this.updateHighScore();const e=this.state.currentChoices;this.state.currentChoices=R({count:this.state.choiceCount,dangerLevel:this.state.minDanger,forceDungeonOnly:this.state.forceDungeonOnly,dungeonOnlyStreak:this.state.dungeonOnlyStreak,pollution:this.state.pollution,money:this.state.money,previousChoices:e});const t=this.checkGameOver();t.isOver&&(this.state.gameOver=!0,this.state.gameOverReason=t.reason),this.emitState()}emitState(){this.onStateChange(this.getState())}loadHighScore(){const e=this.storage.get("high_score");return e?parseInt(e,10):0}saveHighScore(e){this.storage.set("high_score",e.toString())}updateHighScore(){this.state.turn>this.state.highScore?(this.state.highScore=this.state.turn,this.state.isNewRecord=!0,this.saveHighScore(this.state.turn)):this.state.isNewRecord=!1}}class W extends A{getGameId(){return"random-workshop"}}class O{getGameTitle(){return"GAME"}getGameSubtitle(){return"게임을 시작하세요"}renderStartScreen(e,t){e.innerHTML=`
      <div class="start-screen">
        <h1>${this.getGameTitle()}</h1>
        <p class="subtitle">${this.getGameSubtitle()}</p>
        <button class="start-btn">게임 시작</button>
      </div>
    `,e.querySelector(".start-btn").addEventListener("click",t)}renderGameScreen(e,t,s){if(t.showUpgradeScreen){this.renderUpgradeScreen(e,t,s);return}this.renderChoiceScreen(e,t,s)}renderGameOverScreen(e,t,s,a){const n=t.gameOverReason?.includes("전멸");if(n){document.body.classList.add("screen-shake");const o=document.createElement("div");o.className="death-flash",document.body.appendChild(o),setTimeout(()=>{document.body.classList.remove("screen-shake"),o.remove()},500)}const i=n?"wipe-death":"pollution-death";e.innerHTML=`
      <div class="gameover-screen ${i}">
        <div class="death-overlay"></div>
        <h1 class="gameover-title">GAME OVER</h1>
        <p class="gameover-reason">${t.gameOverReason}</p>
        <div class="gameover-stats">
          <div class="stat-row">
            <span>최종 턴</span>
            <span>${t.turn}</span>
          </div>
          <div class="stat-row">
            <span>최종 소지금</span>
            <span>${t.money.toLocaleString()}원</span>
          </div>
        </div>
        <div class="gameover-buttons">
          <button class="restart-btn">다시 시작</button>
          <button class="hub-btn">게임 목록</button>
        </div>
      </div>
    `,e.querySelector(".restart-btn").addEventListener("click",s),e.querySelector(".hub-btn").addEventListener("click",a)}renderChoiceScreen(e,t,s){const a=t.currentChoices.map((o,r)=>this.renderNodePanel(o,r,t)).join(""),n=t.antidoteCount>0?`
      <div class="antidote-container">
        <button class="antidote-btn">해독 주스 사용 (오염도 -20%)</button>
      </div>
    `:"";e.innerHTML=`
      <div class="game-screen">
        ${this.renderStatusBar(t)}
        ${n}
        <div class="choices-container">
          ${a}
        </div>
      </div>
    `;const i=e.querySelector(".antidote-btn");i&&i.addEventListener("click",()=>{s.useAntidote()}),e.querySelectorAll(".choice-panel").forEach(o=>{o.addEventListener("click",()=>{const r=parseInt(o.getAttribute("data-index"),10);s.selectNode(r)})})}renderUpgradeScreen(e,t,s){const a=t.upgrades.map(n=>{let i="",o="";if(n.id==="antidote"){const r=t.antidoteCount>0,l=t.money>=n.cost&&!r;i=r?"purchased":l?"available":"locked",o=r?`소지중 (${t.antidoteCount}개)`:`${n.cost}원`}else{const r=t.money>=n.cost&&!n.purchased;i=n.purchased?"purchased":r?"available":"locked",o=n.purchased?"구매완료":`${n.cost}원`}return`
          <div class="upgrade-item ${i}" data-id="${n.id}">
            <div class="upgrade-header">
              <span class="upgrade-name">${n.name}</span>
              <span class="upgrade-cost">${o}</span>
            </div>
            <div class="upgrade-desc">${n.description}</div>
          </div>
        `}).join("");e.innerHTML=`
      <div class="shop-screen">
        ${this.renderStatusBar(t)}
        <div class="shop-container">
          <div class="shop-header">
            <h2>🔧 정비소</h2>
          </div>
          <div class="upgrade-list">
            ${a}
          </div>
          <button class="leave-shop-btn">정비소 나가기</button>
        </div>
      </div>
    `,e.querySelectorAll(".upgrade-item.available").forEach(n=>{n.addEventListener("click",()=>{const i=n.getAttribute("data-id");s.purchaseUpgrade(i)})}),e.querySelector(".leave-shop-btn").addEventListener("click",()=>{s.leaveWorkshop()})}renderStatusBar(e){const t=e.pollution/e.maxPollution*100,s=t>=80?"danger":t>=50?"warning":"",a=e.isNewRecord?"new-record":"";return`
      <div class="status-bar ${a}">
        <div class="status-row">
          <div class="status-item turn-display ${a}">
            <span class="status-label">턴</span>
            <span class="status-value">${e.turn}</span>
            ${e.isNewRecord?'<span class="record-badge">NEW RECORD!</span>':""}
          </div>
          <div class="status-item">
            <span class="status-label">최고 기록</span>
            <span class="status-value high-score">${e.highScore}</span>
          </div>
          <div class="status-item">
            <span class="status-label">소지금</span>
            <span class="status-value">${e.money.toLocaleString()}원</span>
          </div>
          <div class="status-item">
            <span class="status-label">스크랩</span>
            <span class="status-value">${e.scrapValue.toLocaleString()}</span>
          </div>
        </div>
        <div class="pollution-container">
          <div class="pollution-label">
            <span>오염도</span>
            <span>${e.pollution} / ${e.maxPollution}</span>
          </div>
          <div class="pollution-bar">
            <div class="pollution-fill ${s}" style="width: ${t}%"></div>
          </div>
        </div>
      </div>
    `}renderNodePanel(e,t,s){const a=e.type==="dungeon",n=e;let i="";if(a){const r="💀".repeat(n.danger),l="💰".repeat(n.reward),d=n.danger*5,u=Math.round(s.wipeChanceReduction*100),c=Math.max(0,d-u);i=`
        <div class="panel-content">
          <div class="info-row">
            <span class="info-label">위험도</span>
            <span class="info-value danger">${r}</span>
          </div>
          <div class="info-row">
            <span class="info-label">보상도</span>
            <span class="info-value reward">${l}</span>
          </div>
          <div class="info-row warning-row">
            <span class="warning-text">⚠️ ${c}% 확률로 전멸</span>
          </div>
        </div>
      `}else i=`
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
      `;const o=e.type==="dungeon"?"⚔️":"🔧";return`
      <div class="choice-panel node-${e.type}" data-index="${t}">
        <div class="panel-header">
          <div class="panel-title">${o} ${e.name}</div>
        </div>
        ${i}
        <div class="panel-description">${e.description}</div>
      </div>
    `}}class X extends O{getGameTitle(){return"무작위 정비소"}getGameSubtitle(){return"최대한 오래 살아남아라"}}const V={id:"random-workshop",name:"무작위 정비소",subtitle:"최대한 오래 살아남아라",icon:"🔧",accentColor:"#8bf",version:"1.0.0",createGame:h=>new W(h),createRenderer:()=>new X};class F extends A{getGameId(){return"combo-dungeon"}createInitialState(){const e=super.createInitialState();return{...e,combo:0,maxCombo:0,startHighScore:e.highScore}}processDungeon(e){super.processDungeon(e),this.state.gameOver||(this.state.combo++,this.state.combo>this.state.maxCombo&&(this.state.maxCombo=this.state.combo))}processWorkshop(){super.processWorkshop(),this.state.combo=0}updateHighScore(){const e=this.state.highScore>this.state.startHighScore;this.state.maxCombo>this.state.highScore&&(this.state.highScore=this.state.maxCombo,this.saveHighScore(this.state.maxCombo)),this.state.isNewRecord=!e&&this.state.highScore>this.state.startHighScore}}class K extends O{getGameTitle(){return"콤보 던전"}getGameSubtitle(){return"연속 클리어로 최고 콤보를 달성하라"}renderStatusBar(e){const t=e.pollution/e.maxPollution*100,s=t>=80?"danger":t>=50?"warning":"",a=e.isNewRecord?"new-record":"";return`
      <div class="status-bar ${a}">
        <div class="status-row">
          <div class="status-item turn-display ${a}">
            <span class="status-label">콤보</span>
            <span class="status-value">${e.combo}</span>
            ${e.isNewRecord?'<span class="record-badge">NEW RECORD!</span>':""}
          </div>
          <div class="status-item">
            <span class="status-label">최고 콤보</span>
            <span class="status-value high-score">${e.highScore}</span>
          </div>
          <div class="status-item">
            <span class="status-label">소지금</span>
            <span class="status-value">${e.money.toLocaleString()}원</span>
          </div>
          <div class="status-item">
            <span class="status-label">스크랩</span>
            <span class="status-value">${e.scrapValue.toLocaleString()}</span>
          </div>
        </div>
        <div class="pollution-container">
          <div class="pollution-label">
            <span>오염도</span>
            <span>${e.pollution} / ${e.maxPollution}</span>
          </div>
          <div class="pollution-bar">
            <div class="pollution-fill ${s}" style="width: ${t}%"></div>
          </div>
        </div>
      </div>
    `}renderGameOverScreen(e,t,s,a){const n=t.gameOverReason?.includes("전멸");if(n){document.body.classList.add("screen-shake");const o=document.createElement("div");o.className="death-flash",document.body.appendChild(o),setTimeout(()=>{document.body.classList.remove("screen-shake"),o.remove()},500)}const i=n?"wipe-death":"pollution-death";e.innerHTML=`
      <div class="gameover-screen ${i}">
        <div class="death-overlay"></div>
        <h1 class="gameover-title">GAME OVER</h1>
        <p class="gameover-reason">${t.gameOverReason}</p>
        <div class="gameover-stats">
          <div class="stat-row combo-highlight">
            <span>최대 콤보</span>
            <span>${t.maxCombo}</span>
          </div>
          <div class="stat-row">
            <span>최종 턴</span>
            <span>${t.turn}</span>
          </div>
          <div class="stat-row">
            <span>최종 소지금</span>
            <span>${t.money.toLocaleString()}원</span>
          </div>
        </div>
        <div class="gameover-buttons">
          <button class="restart-btn">다시 시작</button>
          <button class="hub-btn">게임 목록</button>
        </div>
      </div>
    `,e.querySelector(".restart-btn").addEventListener("click",s),e.querySelector(".hub-btn").addEventListener("click",a)}}const J={id:"combo-dungeon",name:"콤보 던전",subtitle:"연속 클리어로 최고 콤보를 달성하라",icon:"🔥",accentColor:"#ff6b35",version:"1.0.0",createGame:h=>new F(h),createRenderer:()=>new K};class z extends A{getGameId(){return"area-conquest"}createInitialState(){const e=super.createInitialState(),t=Math.min(e.minDanger+1,v.MAX_DANGER),s={type:"dungeon",name:"보스 던전",description:`클리어 시 지역 ${e.minDanger+1}(으)로 진격`,danger:t,reward:t};return{...e,currentChoices:[...e.currentChoices,s],maxArea:e.minDanger,startHighScore:e.highScore}}processWorkshop(){this.state.money+=this.state.scrapValue,this.state.scrapValue=0,this.state.pollution=0}processDungeon(e){super.processDungeon(e),!this.state.gameOver&&e.name==="보스 던전"&&this.state.minDanger<v.MAX_DANGER&&(this.state.minDanger++,this.state.minDanger>this.state.maxArea&&(this.state.maxArea=this.state.minDanger))}advanceTurn(){this.state.turn++,this.updateHighScore();const e=this.state.currentChoices,t=R({count:this.state.choiceCount,dangerLevel:this.state.minDanger,forceDungeonOnly:this.state.forceDungeonOnly,dungeonOnlyStreak:this.state.dungeonOnlyStreak,pollution:this.state.pollution,money:this.state.money,previousChoices:e}),s=Math.min(this.state.minDanger+1,v.MAX_DANGER),n={type:"dungeon",name:"보스 던전",description:this.state.minDanger<v.MAX_DANGER?`클리어 시 지역 ${this.state.minDanger+1}(으)로 진격`:"최종 지역의 가장 위험한 던전",danger:s,reward:s};this.state.currentChoices=[...t,n];const i=this.checkGameOver();i.isOver&&(this.state.gameOver=!0,this.state.gameOverReason=i.reason),this.emitState()}updateHighScore(){const e=this.state.highScore>this.state.startHighScore;this.state.maxArea>this.state.highScore&&(this.state.highScore=this.state.maxArea,this.saveHighScore(this.state.maxArea)),this.state.isNewRecord=!e&&this.state.highScore>this.state.startHighScore}}class Q extends O{getGameTitle(){return"지역 정복"}getGameSubtitle(){return"보스를 처치하고 다음 지역으로 진격하라"}renderStatusBar(e){const t=e.pollution/e.maxPollution*100,s=t>=80?"danger":t>=50?"warning":"",a=e.isNewRecord?"new-record":"";return`
      <div class="status-bar ${a}">
        <div class="status-row">
          <div class="status-item turn-display ${a}">
            <span class="status-label">지역</span>
            <span class="status-value">${e.minDanger}</span>
            ${e.isNewRecord?'<span class="record-badge">NEW RECORD!</span>':""}
          </div>
          <div class="status-item">
            <span class="status-label">최고 지역</span>
            <span class="status-value high-score">${e.highScore}</span>
          </div>
          <div class="status-item">
            <span class="status-label">소지금</span>
            <span class="status-value">${e.money.toLocaleString()}원</span>
          </div>
          <div class="status-item">
            <span class="status-label">스크랩</span>
            <span class="status-value">${e.scrapValue.toLocaleString()}</span>
          </div>
        </div>
        <div class="pollution-container">
          <div class="pollution-label">
            <span>오염도</span>
            <span>${e.pollution} / ${e.maxPollution}</span>
          </div>
          <div class="pollution-bar">
            <div class="pollution-fill ${s}" style="width: ${t}%"></div>
          </div>
        </div>
      </div>
    `}renderNodePanel(e,t,s){if(e.type!=="dungeon"||e.name!=="보스 던전")return super.renderNodePanel(e,t,s);const a=e,n="💀".repeat(a.danger),i="💰".repeat(a.reward),o=a.danger*5,r=Math.round(s.wipeChanceReduction*100),l=Math.max(0,o-r),d=s.minDanger<v.MAX_DANGER;return`
      <div class="choice-panel node-dungeon boss-dungeon" data-index="${t}">
        <div class="panel-header">
          <div class="panel-title">⚔️ ${e.name}</div>
          ${d?`<div class="boss-badge">🚩 지역 ${s.minDanger+1} 진격</div>`:'<div class="boss-badge final">👑 최종 지역</div>'}
        </div>
        <div class="panel-content">
          <div class="info-row">
            <span class="info-label">위험도</span>
            <span class="info-value danger">${n}</span>
          </div>
          <div class="info-row">
            <span class="info-label">보상도</span>
            <span class="info-value reward">${i}</span>
          </div>
          <div class="info-row warning-row">
            <span class="warning-text">⚠️ ${l}% 확률로 전멸</span>
          </div>
        </div>
        <div class="panel-description">${e.description}</div>
      </div>
    `}renderGameOverScreen(e,t,s,a){const n=t.gameOverReason?.includes("전멸");if(n){document.body.classList.add("screen-shake");const o=document.createElement("div");o.className="death-flash",document.body.appendChild(o),setTimeout(()=>{document.body.classList.remove("screen-shake"),o.remove()},500)}const i=n?"wipe-death":"pollution-death";e.innerHTML=`
      <div class="gameover-screen ${i}">
        <div class="death-overlay"></div>
        <h1 class="gameover-title">GAME OVER</h1>
        <p class="gameover-reason">${t.gameOverReason}</p>
        <div class="gameover-stats">
          <div class="stat-row area-highlight">
            <span>최고 도달 지역</span>
            <span>${t.maxArea}</span>
          </div>
          <div class="stat-row">
            <span>최종 턴</span>
            <span>${t.turn}</span>
          </div>
          <div class="stat-row">
            <span>최종 소지금</span>
            <span>${t.money.toLocaleString()}원</span>
          </div>
        </div>
        <div class="gameover-buttons">
          <button class="restart-btn">다시 시작</button>
          <button class="hub-btn">게임 목록</button>
        </div>
      </div>
    `,e.querySelector(".restart-btn").addEventListener("click",s),e.querySelector(".hub-btn").addEventListener("click",a)}}const Y={id:"area-conquest",name:"지역 정복",subtitle:"보스를 처치하고 다음 지역으로 진격하라",icon:"🗺️",accentColor:"#4ade80",version:"1.0.0",createGame:h=>new z(h),createRenderer:()=>new Q},Z={1:["flashlight","antidote"],2:["pollution_capacity","jackpot_chance"],3:["lantern","extra_choice"]};function q(h){for(const[e,t]of Object.entries(Z))if(t.includes(h))return Number(e);return 1/0}class ee extends A{getGameId(){return"workshop-and-shop"}createInitialState(){return{...super.createInitialState(),workshopVisits:0}}processWorkshop(){super.processWorkshop(),this.state.workshopVisits++}selectNode(e){if(this.state.gameOver||e<0||e>=this.state.currentChoices.length)return;const t=this.state.currentChoices[e];switch(t.type){case"dungeon":this.processDungeon(t),this.state.dungeonOnlyStreak++,this.state.forceDungeonOnly=!1;break;case"workshop":this.processWorkshop(),this.state.dungeonOnlyStreak=0,this.state.forceDungeonOnly=!0;break;case"shop":this.state.dungeonOnlyStreak=0,this.state.forceDungeonOnly=!0,this.state.showUpgradeScreen=!0,this.emitState();return}this.state.gameOver?this.emitState():this.advanceTurn()}purchaseUpgrade(e){const t=q(e);return this.state.workshopVisits<t?!1:super.purchaseUpgrade(e)}advanceTurn(){this.state.turn++,this.updateHighScore();const e=this.state.currentChoices;this.state.currentChoices=this.generateChoicesWithShop(e);const t=this.checkGameOver();t.isOver&&(this.state.gameOver=!0,this.state.gameOverReason=t.reason),this.emitState()}generateChoicesWithShop(e){const{choiceCount:t,minDanger:s,forceDungeonOnly:a,pollution:n,money:i}=this.state,o=[],r=new Set;if(a){for(let c=0;c<t;c++){const p=E("dungeon",s,r);p.type==="dungeon"&&r.add(p.danger),o.push(p)}return o}const l=new Set;for(const c of e)l.add(c.type);const d=["dungeon"];n>0&&!l.has("workshop")&&d.push("workshop"),i>0&&!l.has("shop")&&d.push("shop");const u=new Set;for(let c=0;c<t;c++){const p=d.filter(D=>D==="dungeon"||!u.has(D)),g=p.length>0?p:["dungeon"],y=x(g);y!=="dungeon"&&u.add(y);const k=E(y,s,r);k.type==="dungeon"&&r.add(k.danger),o.push(k)}return o}}class te extends O{getGameTitle(){return"무작위 정비소 & 상점"}getGameSubtitle(){return"정비소와 상점을 활용해 살아남아라"}renderNodePanel(e,t,s){return e.type!=="shop"?super.renderNodePanel(e,t,s):`
      <div class="choice-panel node-shop" data-index="${t}">
        <div class="panel-header">
          <div class="panel-title">🛒 ${e.name}</div>
        </div>
        <div class="panel-content">
          <div class="info-row">
            <span class="info-label">효과</span>
            <span class="info-value">장비 구매</span>
          </div>
          <div class="info-row">
            <span class="info-label">소지금</span>
            <span class="info-value">${s.money.toLocaleString()}원</span>
          </div>
        </div>
        <div class="panel-description">${e.description}</div>
      </div>
    `}renderUpgradeScreen(e,t,s){const a=t.upgrades.map(n=>{const i=q(n.id),o=t.workshopVisits>=i;let r="",l="";if(!o)r="tier-locked",l=`🔒 정비소 ${i}회 방문 필요`;else if(n.id==="antidote"){const d=t.antidoteCount>0,u=t.money>=n.cost&&!d;r=d?"purchased":u?"available":"locked",l=d?`소지중 (${t.antidoteCount}개)`:`${n.cost}원`}else{const d=t.money>=n.cost&&!n.purchased;r=n.purchased?"purchased":d?"available":"locked",l=n.purchased?"구매완료":`${n.cost}원`}return`
          <div class="upgrade-item ${r}" data-id="${n.id}">
            <div class="upgrade-header">
              <span class="upgrade-name">${n.name}</span>
              <span class="upgrade-cost">${l}</span>
            </div>
            <div class="upgrade-desc">${n.description}</div>
          </div>
        `}).join("");e.innerHTML=`
      <div class="shop-screen">
        ${this.renderStatusBar(t)}
        <div class="shop-container">
          <div class="shop-header">
            <h2>🛒 상점</h2>
            <p class="shop-visits-info">정비소 방문: ${t.workshopVisits}회</p>
          </div>
          <div class="upgrade-list">
            ${a}
          </div>
          <button class="leave-shop-btn">상점 나가기</button>
        </div>
      </div>
    `,e.querySelectorAll(".upgrade-item.available").forEach(n=>{n.addEventListener("click",()=>{const i=n.getAttribute("data-id");s.purchaseUpgrade(i)})}),e.querySelector(".leave-shop-btn").addEventListener("click",()=>{s.leaveWorkshop()})}}const se={id:"workshop-and-shop",name:"무작위 정비소(상점 분리)",subtitle:"정비소와 상점을 활용해 살아남아라",icon:"🛒",accentColor:"#c084fc",version:"1.0.0",createGame:h=>new ee(h),createRenderer:()=>new te},m=["🗡️","🛡️","🔮","💎","🏺","📿","🗝️","🎭","🕯️","📜","🧪","🔔","🪙","🏅","🎲","🧲","🪶","📦","🎀","🧿","🪨","🌿","🍄","🦴","🕸️","🪸","💀","🐚","🪵","🧱"],M={flashlight:["🕯️","🪶"],pollution_capacity:["🧪","🌿"],lantern:["🕯️","🔮"],jackpot_chance:["🎲","🧿"],extra_choice:["📜","🗝️"],antidote:["🧪","🍄"]},L={1:{normalMin:2,normalMax:6,jackpotMin:5,jackpotMax:10},2:{normalMin:3,normalMax:8,jackpotMin:6,jackpotMax:12},3:{normalMin:4,normalMax:9,jackpotMin:7,jackpotMax:14},4:{normalMin:5,normalMax:10,jackpotMin:8,jackpotMax:15},5:{normalMin:6,normalMax:12,jackpotMin:9,jackpotMax:18}};function w(h){return L[h]||L[5]}function b(h){return Object.values(h).reduce((e,t)=>e+t,0)}function S(h){const e=Math.min(h+1,5);return w(e).normalMax*4}function I(h,e=[]){const t=m.filter(a=>!e.includes(a)),s=[];for(let a=0;a<h&&t.length>0;a++){const n=Math.floor(Math.random()*t.length);s.push(t[n]),t.splice(n,1)}return s}function f(h,e){const t={};for(const s of e)t[s]=(t[s]||0)+1;for(const[s,a]of Object.entries(t))if((h[s]||0)<a)return!1;return!0}function C(h,e){for(const t of e)h[t]&&(h[t]--,h[t]<=0&&delete h[t])}function N(){const h=new Set;for(const e of Object.values(M))for(const t of e)h.add(t);return h}function _(h,e,t){const s=[],a=[];for(const[o,r]of Object.entries(h))for(let l=0;l<r;l++)t.has(o)?a.push(o):s.push(o);const n=o=>{for(let r=o.length-1;r>0;r--){const l=Math.floor(Math.random()*(r+1));[o[r],o[l]]=[o[l],o[r]]}};n(s),n(a);const i=[];for(const o of s){if(i.length>=e)break;i.push(o)}for(const o of a){if(i.length>=e)break;i.push(o)}return i}class ne extends A{getGameId(){return"item-hunter"}createInitialState(){const e=super.createInitialState(),t=I(e.minDanger+1),s={type:"workshop",name:"정비소",description:"아이템 납품 및 장비 정비"};return{...e,money:0,scrapValue:0,inventory:{},discovered:[],requiredItems:t,area:e.minDanger,maxArea:e.minDanger,startHighScore:e.highScore,gameCleared:!1,lastRequiredFound:[],lastDungeonResult:null,lastItemCount:0,lastDungeonDanger:0,workshopSubmitted:!1,currentChoices:[...e.currentChoices,s]}}processDungeon(e){const t=new Set(this.state.requiredItems.filter(c=>(this.state.inventory[c]||0)===0)),s=e.danger*v.WIPE_CHANCE_PER_DANGER,a=Math.max(0,s-this.state.wipeChanceReduction);if(Math.random()<a){this.state.lastDungeonResult="fail",this.state.lastItemCount=0,this.state.lastDungeonDanger=e.danger,this.state.inventory={};const c=e.danger*v.POLLUTION_MIN_BASE+10,p=e.danger*v.POLLUTION_MAX_SCALE+v.POLLUTION_MAX_BASE+10,g=Math.floor(Math.random()*(p-c+1))+c;this.state.pollution+=g,this.state.pollution>this.state.maxPollution&&(this.state.pollution=this.state.maxPollution);return}const i=v.BASE_JACKPOT_CHANCE+this.state.jackpotChance,o=Math.random()<i;this.state.lastDungeonResult=o?"jackpot":"success";const r=w(e.danger),l=o?r.jackpotMin:r.normalMin,d=o?r.jackpotMax:r.normalMax,u=Math.floor(Math.random()*(d-l+1))+l;this.state.lastItemCount=u,this.state.lastDungeonDanger=e.danger;for(let c=0;c<u;c++){const p=m[Math.floor(Math.random()*m.length)];this.state.inventory[p]=(this.state.inventory[p]||0)+1,this.state.discovered.includes(p)||this.state.discovered.push(p)}if(o){const c=this.state.requiredItems.filter(p=>(this.state.inventory[p]||0)===0);if(c.length>0){const p=c[Math.floor(Math.random()*c.length)];this.state.inventory[p]=(this.state.inventory[p]||0)+1,this.state.discovered.includes(p)||this.state.discovered.push(p)}}if(this.state.lastRequiredFound=[...t].filter(c=>(this.state.inventory[c]||0)>0),this.state.discovered.length>=m.length){this.state.gameCleared=!0,this.state.gameOver=!0,this.state.gameOverReason="컬렉션을 완성했습니다!";return}if(!o){const c=e.danger*v.POLLUTION_MIN_BASE,p=e.danger*v.POLLUTION_MAX_SCALE+v.POLLUTION_MAX_BASE,g=Math.floor(Math.random()*(p-c+1))+c;this.state.pollution+=g,this.state.pollution>this.state.maxPollution&&(this.state.pollution=this.state.maxPollution)}}processWorkshop(){this.state.pollution=0,this.state.workshopSubmitted=!1}selectNode(e){if(this.state.gameOver||e<0||e>=this.state.currentChoices.length)return;this.state.lastRequiredFound=[],this.state.lastDungeonResult=null,this.state.lastItemCount=0,this.state.lastDungeonDanger=0;const t=this.state.currentChoices[e];switch(t.type){case"dungeon":this.processDungeon(t),this.state.dungeonOnlyStreak++,this.state.forceDungeonOnly=!1;break;case"workshop":this.processWorkshop(),this.state.dungeonOnlyStreak=0,this.state.forceDungeonOnly=!0,this.state.showUpgradeScreen=!0,this.emitState();return}this.state.gameOver?this.emitState():this.advanceTurn()}purchaseUpgrade(e){if(!this.state.workshopSubmitted)return!1;const t=this.state.upgrades.find(a=>a.id===e);if(!t)return!1;if(e==="antidote"){if(this.state.antidoteCount>0)return!1}else if(t.purchased)return!1;const s=M[e];return!s||!f(this.state.inventory,s)?!1:(C(this.state.inventory,s),t.purchased=!0,this.applyUpgradeEffect(e),this.emitState(),!0)}submitRequired(){this.state.workshopSubmitted||f(this.state.inventory,this.state.requiredItems)&&(C(this.state.inventory,this.state.requiredItems),this.state.workshopSubmitted=!0,this.emitState())}submitThreshold(){if(this.state.workshopSubmitted)return;const e=S(this.state.area);if(b(this.state.inventory)<e)return;const s=N(),a=_(this.state.inventory,e,s);C(this.state.inventory,a),this.state.workshopSubmitted=!0,this.emitState()}leaveWorkshop(){this.state.workshopSubmitted&&(this.state.inventory={},this.state.minDanger<v.MAX_DANGER&&this.state.minDanger++,this.state.area=this.state.minDanger,this.state.area>this.state.maxArea&&(this.state.maxArea=this.state.area),this.state.requiredItems=I(this.state.area+1),this.state.showUpgradeScreen=!1,this.advanceTurn())}advanceTurn(){this.state.turn++,this.updateHighScore();const e=this.state.currentChoices,t=R({count:this.state.choiceCount,dangerLevel:this.state.minDanger,forceDungeonOnly:!0,dungeonOnlyStreak:this.state.dungeonOnlyStreak,pollution:this.state.pollution,previousChoices:e}),s={type:"workshop",name:"정비소",description:"아이템 납품 및 장비 정비"};this.state.currentChoices=[...t,s];const a=this.checkGameOver();a.isOver&&(this.state.gameOver=!0,this.state.gameOverReason=a.reason),this.emitState()}updateHighScore(){const e=this.state.highScore>this.state.startHighScore;this.state.maxArea>this.state.highScore&&(this.state.highScore=this.state.maxArea,this.saveHighScore(this.state.maxArea)),this.state.isNewRecord=!e&&this.state.highScore>this.state.startHighScore}}class ae extends O{getGameTitle(){return"아이템 헌터"}getGameSubtitle(){return"필요한 아이템을 모아 납품하라"}renderStatusBar(e){const t=e.pollution/e.maxPollution*100,s=t>=80?"danger":t>=50?"warning":"",a=e.isNewRecord?"new-record":"",n=e.requiredItems.map(l=>{const d=(e.inventory[l]||0)>0;return`<span class="required-item ${d?"has":"missing"}">${l} ${d?"✓":"✗"}</span>`}).join(""),i=S(e.area),o=b(e.inventory),r=o>=i;return`
      <div class="status-bar ${a}">
        <div class="status-row">
          <div class="status-item turn-display ${a}">
            <span class="status-label">지역</span>
            <span class="status-value">${e.area}</span>
            ${e.isNewRecord?'<span class="record-badge">NEW RECORD!</span>':""}
          </div>
          <div class="status-item">
            <span class="status-label">최고 지역</span>
            <span class="status-value high-score">${e.highScore}</span>
          </div>
        </div>
        <div class="required-items-row">
          <span class="required-label">납품 조건</span>
          <div class="required-items">${n}</div>
          <span class="required-or">또는</span>
          <span class="required-threshold ${r?"has":"missing"}">📦 ${o}/${i}</span>
        </div>
        <div class="pollution-container">
          <div class="pollution-label">
            <span>오염도</span>
            <span>${e.pollution} / ${e.maxPollution}</span>
          </div>
          <div class="pollution-bar">
            <div class="pollution-fill ${s}" style="width: ${t}%"></div>
          </div>
        </div>
      </div>
    `}renderChoiceScreen(e,t,s){const a=t.currentChoices.map((u,c)=>this.renderNodePanel(u,c,t)).join(""),n=t.antidoteCount>0?`
      <div class="antidote-container">
        <button class="antidote-btn">해독 주스 사용 (오염도 -20%)</button>
      </div>
    `:"",i=t.lastRequiredFound.length>0?`<div class="required-found-banner">
          <span class="found-label">✨ 필수 아이템 획득!</span>
          <span class="found-items">${t.lastRequiredFound.join(" ")}</span>
        </div>`:"",o=this.renderDungeonToast(t);e.innerHTML=`
      <div class="game-screen ${t.lastRequiredFound.length>0?"found-flash":""}">
        ${o}
        ${i}
        ${this.renderStatusBar(t)}
        ${n}
        <div class="choices-container">
          ${a}
        </div>
        ${this.renderInventory(t)}
        ${this.renderCollection(t)}
      </div>
    `;const r=e.querySelector(".antidote-btn");r&&r.addEventListener("click",()=>{s.useAntidote()}),e.querySelectorAll(".choice-panel").forEach(u=>{u.classList.contains("workshop-disabled")||u.addEventListener("click",()=>{const c=parseInt(u.getAttribute("data-index"),10);s.selectNode(c)})});const l=e.querySelector(".collection-toggle"),d=e.querySelector(".collection-grid");l&&d&&l.addEventListener("click",()=>{d.classList.toggle("collapsed"),l.textContent=d.classList.contains("collapsed")?"컬렉션 펼치기":"컬렉션 접기"})}renderDungeonToast(e){const t=e.lastDungeonResult;if(!t)return"";const s={success:{icon:"✅",text:"탐색 성공!",cls:"toast-success"},jackpot:{icon:"🌟",text:"엄청난 결과!",cls:"toast-jackpot"},fail:{icon:"💥",text:"탐색 실패... 모든 아이템을 잃었다!",cls:"toast-fail"}},{icon:a,text:n,cls:i}=s[t];let o="";if(t!=="fail"&&e.lastItemCount>0){const r=w(e.lastDungeonDanger),l=t==="jackpot"?r.jackpotMin:r.normalMin,d=t==="jackpot"?r.jackpotMax:r.normalMax,u=(e.lastItemCount-l)/(d-l);o=`<span class="toast-count ${u>=.6?"count-high":u>=.3?"count-mid":"count-low"}">+${e.lastItemCount}개</span>`}return`
      <div class="dungeon-toast ${i}">
        <span class="toast-icon">${a}</span>
        <span class="toast-text">${n}</span>
        ${o}
      </div>
    `}renderNodePanel(e,t,s){return e.type==="workshop"?this.renderWorkshopPanel(e,t,s):e.type==="dungeon"?this.renderDungeonPanel(e,t,s):super.renderNodePanel(e,t,s)}renderDungeonPanel(e,t,s){const a="💀".repeat(e.danger),n=w(e.danger),i=n.normalMin,o=n.normalMax;return`
      <div class="choice-panel node-dungeon" data-index="${t}">
        <div class="panel-header">
          <div class="panel-title">⚔️ ${e.name}</div>
        </div>
        <div class="panel-content">
          <div class="info-row">
            <span class="info-label">위험도</span>
            <span class="info-value danger">${a}</span>
          </div>
          <div class="info-row">
            <span class="info-label">아이템</span>
            <span class="info-value reward">📦 ${i}~${o}개</span>
          </div>
        </div>
        <div class="panel-description">${e.description}</div>
      </div>
    `}renderWorkshopPanel(e,t,s){const a=f(s.inventory,s.requiredItems),n=S(s.area),i=b(s.inventory),o=i>=n,r=a||o,l=a?"workshop-ready":r?"workshop-alt-ready":"workshop-warning",d=r?"":"workshop-disabled";let u;a?u="납품 준비 완료!":o?u=`아이템 ${i}개 보유 (입장 가능)`:u=`아이템 부족 (${i}/${n})`;const c=s.requiredItems.map(p=>`<span class="ws-required-item ${(s.inventory[p]||0)>0?"has":"missing"}">${p}</span>`).join("");return`
      <div class="choice-panel node-workshop workshop-fixed ${l} ${d}" data-index="${t}">
        <div class="panel-header">
          <div class="panel-title">🔧 ${e.name}</div>
        </div>
        <div class="panel-content">
          <div class="info-row">
            <span class="info-label">효과</span>
            <span class="info-value">오염도 → 0</span>
          </div>
          <div class="info-row">
            <span class="info-label">납품</span>
            <span class="info-value ws-required-list">${c}</span>
          </div>
          <div class="info-row">
            <span class="info-label">또는</span>
            <span class="info-value">📦 ${i} / ${n}개</span>
          </div>
        </div>
        <div class="panel-description workshop-status">${u}</div>
      </div>
    `}renderInventory(e){const t=Object.entries(e.inventory).filter(([,a])=>a>0);return t.length===0?'<div class="inventory-panel"><span class="inventory-empty">인벤토리가 비어있습니다</span></div>':`
      <div class="inventory-panel">
        <div class="inventory-label">🎒 인벤토리</div>
        <div class="inventory-items">${t.map(([a,n])=>`<span class="inventory-item">${a}<span class="item-count">${n}</span></span>`).join("")}</div>
      </div>
    `}renderCollection(e){const t=m.map(a=>{if(e.discovered.includes(a)){const i=e.inventory[a]||0;return`<span class="collection-item discovered" title="${a}">${a}${i>0?`<span class="col-count">${i}</span>`:""}</span>`}return'<span class="collection-item undiscovered">?</span>'}).join("");return`
      <div class="collection-panel">
        <button class="collection-toggle">컬렉션 접기</button>
        <div class="collection-grid">
          <div class="collection-header">컬렉션 ${e.discovered.length} / ${m.length}</div>
          <div class="collection-items">${t}</div>
          <div class="collection-footer">🏆 모두 찾으면 승리!</div>
        </div>
      </div>
    `}renderUpgradeScreen(e,t,s){t.workshopSubmitted?this.renderUpgradePhase(e,t,s):this.renderSubmitPhase(e,t,s)}renderSubmitPhase(e,t,s){const a=f(t.inventory,t.requiredItems),n=S(t.area),i=b(t.inventory),o=i>=n,r=t.requiredItems.map(u=>{const c=(t.inventory[u]||0)>0;return`
        <div class="submit-item ${c?"has":"missing"}">
          <span class="submit-emoji">${u}</span>
          <span class="submit-status">${c?"✓ 보유":"✗ 미보유"}</span>
        </div>
      `}).join("");e.innerHTML=`
      <div class="shop-screen">
        ${this.renderStatusBar(t)}
        <div class="shop-container">
          <div class="shop-header">
            <h2>🔧 정비소 — 납품</h2>
          </div>

          <div class="submit-section">
            <h3>납품 방식을 선택하세요</h3>

            <div class="submit-option ${a?"submit-option-ready":"submit-option-locked"}">
              <div class="submit-option-header">📦 필수 아이템 납품</div>
              <div class="submit-items">${r}</div>
              <button class="submit-required-btn submit-btn ${a?"":"submit-disabled"}" ${a?"":"disabled"}>
                ${a?"✅ 필수 아이템 납품":"❌ 아이템 부족"}
              </button>
            </div>

            <div class="submit-divider">또는</div>

            <div class="submit-option ${o?"submit-option-ready submit-option-alt":"submit-option-locked"}">
              <div class="submit-option-header">📦 아이템 대량 납품</div>
              <div class="submit-option-desc">
                인벤토리에서 무작위 ${n}개를 납품합니다
                <span class="submit-option-note">(업그레이드 재료 우선 보호)</span>
              </div>
              <div class="submit-threshold-status">📦 ${i} / ${n}개</div>
              <button class="submit-threshold-btn submit-btn ${o?"submit-alt":"submit-disabled"}" ${o?"":"disabled"}>
                ${o?`✅ ${n}개 납품`:`❌ ${n-i}개 부족`}
              </button>
            </div>
          </div>

          ${this.renderInventory(t)}
        </div>
      </div>
    `;const l=e.querySelector(".submit-required-btn");l&&a&&l.addEventListener("click",()=>{s.submitRequired?.()});const d=e.querySelector(".submit-threshold-btn");d&&o&&d.addEventListener("click",()=>{s.submitThreshold?.()})}renderUpgradePhase(e,t,s){const a=t.upgrades.map(n=>{const i=M[n.id],o=i?i.map(d=>`<span class="recipe-item ${(t.inventory[d]||0)>0?"has":"missing"}">${d}</span>`).join(""):"";let r="";if(n.id==="antidote"){const d=t.antidoteCount>0,u=i?f(t.inventory,i)&&!d:!1;r=d?"purchased":u?"available":"locked"}else{const d=i?f(t.inventory,i)&&!n.purchased:!1;r=n.purchased?"purchased":d?"available":"locked"}const l=n.purchased?n.id==="antidote"&&t.antidoteCount>0?`소지중 (${t.antidoteCount}개)`:"구매완료":"";return`
        <div class="upgrade-item ${r}" data-id="${n.id}">
          <div class="upgrade-header">
            <span class="upgrade-name">${n.name}</span>
            <span class="upgrade-cost">${l||""}</span>
          </div>
          <div class="upgrade-desc">${n.description}</div>
          <div class="recipe-cost">${o}</div>
        </div>
      `}).join("");e.innerHTML=`
      <div class="shop-screen">
        ${this.renderStatusBar(t)}
        <div class="shop-container">
          <div class="shop-header">
            <h2>🔧 정비소 — 장비 업그레이드</h2>
          </div>

          <div class="submit-complete-banner">
            ✅ 납품 완료! 남은 아이템으로 업그레이드하세요.
          </div>

          <div class="upgrade-section">
            <h3>장비 업그레이드</h3>
            <div class="upgrade-list">${a}</div>
          </div>

          ${this.renderInventory(t)}

          <button class="leave-shop-btn submit-btn">🚶 출발하기(인벤토리 초기화)</button>
        </div>
      </div>
    `,e.querySelectorAll(".upgrade-item.available").forEach(n=>{n.addEventListener("click",()=>{const i=n.getAttribute("data-id");s.purchaseUpgrade(i)})}),e.querySelector(".leave-shop-btn").addEventListener("click",()=>{s.leaveWorkshop()})}renderGameOverScreen(e,t,s,a){if(t.gameCleared){this.renderClearScreen(e,t,s,a);return}const n=m.map(i=>{const o=t.discovered.includes(i);return`<span class="go-collection-item ${o?"discovered":"undiscovered"}">${o?i:"?"}</span>`}).join("");e.innerHTML=`
      <div class="gameover-screen pollution-death">
        <div class="death-overlay"></div>
        <h1 class="gameover-title">GAME OVER</h1>
        <p class="gameover-reason">${t.gameOverReason}</p>
        <div class="gameover-stats">
          <div class="stat-row area-highlight">
            <span>최고 도달 지역</span>
            <span>${t.maxArea}</span>
          </div>
          <div class="stat-row">
            <span>최종 턴</span>
            <span>${t.turn}</span>
          </div>
          <div class="stat-row">
            <span>발견한 아이템</span>
            <span>${t.discovered.length} / ${m.length}</span>
          </div>
        </div>
        <div class="gameover-collection">
          <div class="go-collection-label">수집 현황</div>
          <div class="go-collection-grid">${n}</div>
        </div>
        <div class="gameover-buttons">
          <button class="restart-btn">다시 시작</button>
          <button class="hub-btn">게임 목록</button>
        </div>
      </div>
    `,e.querySelector(".restart-btn").addEventListener("click",s),e.querySelector(".hub-btn").addEventListener("click",a)}renderClearScreen(e,t,s,a){const n=m.map(i=>`<span class="go-collection-item discovered">${i}</span>`).join("");e.innerHTML=`
      <div class="gameover-screen game-clear">
        <h1 class="clear-title">GAME CLEAR!</h1>
        <p class="clear-subtitle">🏆 모든 아이템을 수집했습니다!</p>
        <div class="gameover-stats">
          <div class="stat-row area-highlight">
            <span>최종 지역</span>
            <span>${t.area}</span>
          </div>
          <div class="stat-row">
            <span>최종 턴</span>
            <span>${t.turn}</span>
          </div>
        </div>
        <div class="gameover-collection">
          <div class="go-collection-label">컬렉션 완성! ${m.length} / ${m.length}</div>
          <div class="go-collection-grid">${n}</div>
        </div>
        <div class="gameover-buttons">
          <button class="restart-btn">다시 시작</button>
          <button class="hub-btn">게임 목록</button>
        </div>
      </div>
    `,e.querySelector(".restart-btn").addEventListener("click",s),e.querySelector(".hub-btn").addEventListener("click",a)}}const ie={id:"item-hunter",name:"아이템 헌터",subtitle:"필요한 아이템을 모아 납품하라",icon:"🎒",accentColor:"#fbbf24",version:"1.0.0",createGame:h=>new ne(h),createRenderer:()=>new ae};class oe extends A{getGameId(){return"item-hunter-shop"}createInitialState(){const e=super.createInitialState(),t=I(e.minDanger+1),s={type:"workshop",name:"정비소",description:"아이템 납품 및 장비 정비"};return{...e,money:0,scrapValue:0,inventory:{},discovered:[],requiredItems:t,area:e.minDanger,maxArea:e.minDanger,startHighScore:e.highScore,gameCleared:!1,lastRequiredFound:[],lastDungeonResult:null,lastItemCount:0,lastDungeonDanger:0,workshopSubmitted:!1,showShopScreen:!1,currentChoices:[...e.currentChoices,s]}}processDungeon(e){const t=new Set(this.state.requiredItems.filter(c=>(this.state.inventory[c]||0)===0)),s=e.danger*v.WIPE_CHANCE_PER_DANGER,a=Math.max(0,s-this.state.wipeChanceReduction);if(Math.random()<a){this.state.lastDungeonResult="fail",this.state.lastItemCount=0,this.state.lastDungeonDanger=e.danger,this.state.inventory={};const c=e.danger*v.POLLUTION_MIN_BASE+10,p=e.danger*v.POLLUTION_MAX_SCALE+v.POLLUTION_MAX_BASE+10,g=Math.floor(Math.random()*(p-c+1))+c;this.state.pollution+=g,this.state.pollution>this.state.maxPollution&&(this.state.pollution=this.state.maxPollution);return}const i=v.BASE_JACKPOT_CHANCE+this.state.jackpotChance,o=Math.random()<i;this.state.lastDungeonResult=o?"jackpot":"success";const r=w(e.danger),l=o?r.jackpotMin:r.normalMin,d=o?r.jackpotMax:r.normalMax,u=Math.floor(Math.random()*(d-l+1))+l;this.state.lastItemCount=u,this.state.lastDungeonDanger=e.danger;for(let c=0;c<u;c++){const p=m[Math.floor(Math.random()*m.length)];this.state.inventory[p]=(this.state.inventory[p]||0)+1,this.state.discovered.includes(p)||this.state.discovered.push(p)}if(o){const c=this.state.requiredItems.filter(p=>(this.state.inventory[p]||0)===0);if(c.length>0){const p=c[Math.floor(Math.random()*c.length)];this.state.inventory[p]=(this.state.inventory[p]||0)+1,this.state.discovered.includes(p)||this.state.discovered.push(p)}}if(this.state.lastRequiredFound=[...t].filter(c=>(this.state.inventory[c]||0)>0),this.state.discovered.length>=m.length){this.state.gameCleared=!0,this.state.gameOver=!0,this.state.gameOverReason="컬렉션을 완성했습니다!";return}if(!o){const c=e.danger*v.POLLUTION_MIN_BASE,p=e.danger*v.POLLUTION_MAX_SCALE+v.POLLUTION_MAX_BASE,g=Math.floor(Math.random()*(p-c+1))+c;this.state.pollution+=g,this.state.pollution>this.state.maxPollution&&(this.state.pollution=this.state.maxPollution)}}processWorkshop(){this.state.pollution=0,this.state.workshopSubmitted=!1}selectNode(e){if(this.state.gameOver||e<0||e>=this.state.currentChoices.length)return;this.state.lastRequiredFound=[],this.state.lastDungeonResult=null,this.state.lastItemCount=0,this.state.lastDungeonDanger=0;const t=this.state.currentChoices[e];switch(t.type){case"dungeon":this.processDungeon(t),this.state.dungeonOnlyStreak++,this.state.forceDungeonOnly=!1;break;case"workshop":this.processWorkshop(),this.state.dungeonOnlyStreak=0,this.state.forceDungeonOnly=!0,this.state.showUpgradeScreen=!0,this.emitState();return;case"shop":this.state.showShopScreen=!0,this.emitState();return}this.state.gameOver?this.emitState():this.advanceTurn()}purchaseUpgrade(e){const t=this.state.upgrades.find(a=>a.id===e);if(!t)return!1;if(e==="antidote"){if(this.state.antidoteCount>0)return!1}else if(t.purchased)return!1;const s=M[e];return!s||!f(this.state.inventory,s)?!1:(C(this.state.inventory,s),t.purchased=!0,this.applyUpgradeEffect(e),this.emitState(),!0)}submitRequired(){this.state.workshopSubmitted||f(this.state.inventory,this.state.requiredItems)&&(C(this.state.inventory,this.state.requiredItems),this.state.workshopSubmitted=!0,this.emitState())}submitThreshold(){if(this.state.workshopSubmitted)return;const e=S(this.state.area);if(b(this.state.inventory)<e)return;const s=N(),a=_(this.state.inventory,e,s);C(this.state.inventory,a),this.state.workshopSubmitted=!0,this.emitState()}leaveWorkshop(){this.state.workshopSubmitted&&(this.state.inventory={},this.state.minDanger<v.MAX_DANGER&&this.state.minDanger++,this.state.area=this.state.minDanger,this.state.area>this.state.maxArea&&(this.state.maxArea=this.state.area),this.state.requiredItems=I(this.state.area+1),this.state.showUpgradeScreen=!1,this.advanceTurn())}leaveShop(){this.state.showShopScreen=!1,this.advanceTurn()}advanceTurn(){this.state.turn++,this.updateHighScore();const e=[],t=new Set,a=b(this.state.inventory)>4;let n=!1;for(let r=0;r<this.state.choiceCount;r++)if(a&&!n&&Math.random()<1/6)e.push({type:"shop",name:"상점",description:"아이템으로 장비를 구매한다"}),n=!0;else{const l=E("dungeon",this.state.minDanger,t);l.type==="dungeon"&&t.add(l.danger),e.push(l)}const i={type:"workshop",name:"정비소",description:"아이템 납품 및 장비 정비"};this.state.currentChoices=[...e,i];const o=this.checkGameOver();o.isOver&&(this.state.gameOver=!0,this.state.gameOverReason=o.reason),this.emitState()}updateHighScore(){const e=this.state.highScore>this.state.startHighScore;this.state.maxArea>this.state.highScore&&(this.state.highScore=this.state.maxArea,this.saveHighScore(this.state.maxArea)),this.state.isNewRecord=!e&&this.state.highScore>this.state.startHighScore}}class re extends O{getGameTitle(){return"아이템 헌터 (상점 분리)"}getGameSubtitle(){return"상점과 정비소가 분리된 아이템 헌터"}renderGameScreen(e,t,s){if(t.showShopScreen){this.renderShopScreen(e,t,s);return}if(t.showUpgradeScreen){this.renderUpgradeScreen(e,t,s);return}this.renderChoiceScreen(e,t,s)}renderStatusBar(e){const t=e.pollution/e.maxPollution*100,s=t>=80?"danger":t>=50?"warning":"",a=e.isNewRecord?"new-record":"",n=e.requiredItems.map(l=>{const d=(e.inventory[l]||0)>0;return`<span class="required-item ${d?"has":"missing"}">${l} ${d?"✓":"✗"}</span>`}).join(""),i=S(e.area),o=b(e.inventory),r=o>=i;return`
      <div class="status-bar ${a}">
        <div class="status-row">
          <div class="status-item turn-display ${a}">
            <span class="status-label">지역</span>
            <span class="status-value">${e.area}</span>
            ${e.isNewRecord?'<span class="record-badge">NEW RECORD!</span>':""}
          </div>
          <div class="status-item">
            <span class="status-label">최고 지역</span>
            <span class="status-value high-score">${e.highScore}</span>
          </div>
        </div>
        <div class="required-items-row">
          <span class="required-label">납품 조건</span>
          <div class="required-items">${n}</div>
          <span class="required-or">또는</span>
          <span class="required-threshold ${r?"has":"missing"}">📦 ${o}/${i}</span>
        </div>
        <div class="pollution-container">
          <div class="pollution-label">
            <span>오염도</span>
            <span>${e.pollution} / ${e.maxPollution}</span>
          </div>
          <div class="pollution-bar">
            <div class="pollution-fill ${s}" style="width: ${t}%"></div>
          </div>
        </div>
      </div>
    `}renderChoiceScreen(e,t,s){const a=t.currentChoices.map((u,c)=>this.renderNodePanel(u,c,t)).join(""),n=t.antidoteCount>0?`
      <div class="antidote-container">
        <button class="antidote-btn">해독 주스 사용 (오염도 -20%)</button>
      </div>
    `:"",i=t.lastRequiredFound.length>0?`<div class="required-found-banner">
          <span class="found-label">✨ 필수 아이템 획득!</span>
          <span class="found-items">${t.lastRequiredFound.join(" ")}</span>
        </div>`:"",o=this.renderDungeonToast(t);e.innerHTML=`
      <div class="game-screen ${t.lastRequiredFound.length>0?"found-flash":""}">
        ${o}
        ${i}
        ${this.renderStatusBar(t)}
        ${n}
        <div class="choices-container">
          ${a}
        </div>
        ${this.renderInventory(t)}
        ${this.renderCollection(t)}
      </div>
    `;const r=e.querySelector(".antidote-btn");r&&r.addEventListener("click",()=>{s.useAntidote()}),e.querySelectorAll(".choice-panel").forEach(u=>{u.classList.contains("workshop-disabled")||u.addEventListener("click",()=>{const c=parseInt(u.getAttribute("data-index"),10);s.selectNode(c)})});const l=e.querySelector(".collection-toggle"),d=e.querySelector(".collection-grid");l&&d&&l.addEventListener("click",()=>{d.classList.toggle("collapsed"),l.textContent=d.classList.contains("collapsed")?"컬렉션 펼치기":"컬렉션 접기"})}renderDungeonToast(e){const t=e.lastDungeonResult;if(!t)return"";const s={success:{icon:"✅",text:"탐색 성공!",cls:"toast-success"},jackpot:{icon:"🌟",text:"엄청난 결과!",cls:"toast-jackpot"},fail:{icon:"💥",text:"탐색 실패... 모든 아이템을 잃었다!",cls:"toast-fail"}},{icon:a,text:n,cls:i}=s[t];let o="";if(t!=="fail"&&e.lastItemCount>0){const r=w(e.lastDungeonDanger),l=t==="jackpot"?r.jackpotMin:r.normalMin,d=t==="jackpot"?r.jackpotMax:r.normalMax,u=(e.lastItemCount-l)/(d-l);o=`<span class="toast-count ${u>=.6?"count-high":u>=.3?"count-mid":"count-low"}">+${e.lastItemCount}개</span>`}return`
      <div class="dungeon-toast ${i}">
        <span class="toast-icon">${a}</span>
        <span class="toast-text">${n}</span>
        ${o}
      </div>
    `}renderNodePanel(e,t,s){return e.type==="workshop"?this.renderWorkshopPanel(e,t,s):e.type==="dungeon"?this.renderDungeonPanel(e,t,s):e.type==="shop"?this.renderShopNodePanel(e,t):super.renderNodePanel(e,t,s)}renderDungeonPanel(e,t,s){const a="💀".repeat(e.danger),n=w(e.danger);return`
      <div class="choice-panel node-dungeon" data-index="${t}">
        <div class="panel-header">
          <div class="panel-title">⚔️ ${e.name}</div>
        </div>
        <div class="panel-content">
          <div class="info-row">
            <span class="info-label">위험도</span>
            <span class="info-value danger">${a}</span>
          </div>
          <div class="info-row">
            <span class="info-label">아이템</span>
            <span class="info-value reward">📦 ${n.normalMin}~${n.normalMax}개</span>
          </div>
        </div>
        <div class="panel-description">${e.description}</div>
      </div>
    `}renderShopNodePanel(e,t){return`
      <div class="choice-panel node-shop" data-index="${t}">
        <div class="panel-header">
          <div class="panel-title">🛒 ${e.name}</div>
        </div>
        <div class="panel-content">
          <div class="info-row">
            <span class="info-label">효과</span>
            <span class="info-value">아이템으로 장비 구매</span>
          </div>
        </div>
        <div class="panel-description">${e.description}</div>
      </div>
    `}renderWorkshopPanel(e,t,s){const a=f(s.inventory,s.requiredItems),n=S(s.area),i=b(s.inventory),o=i>=n,r=a||o,l=a?"workshop-ready":r?"workshop-alt-ready":"workshop-warning",d=r?"":"workshop-disabled";let u;a?u="납품 준비 완료!":o?u=`아이템 ${i}개 보유 (입장 가능)`:u=`아이템 부족 (${i}/${n})`;const c=s.requiredItems.map(p=>`<span class="ws-required-item ${(s.inventory[p]||0)>0?"has":"missing"}">${p}</span>`).join("");return`
      <div class="choice-panel node-workshop workshop-fixed ${l} ${d}" data-index="${t}">
        <div class="panel-header">
          <div class="panel-title">🔧 ${e.name}</div>
        </div>
        <div class="panel-content">
          <div class="info-row">
            <span class="info-label">효과</span>
            <span class="info-value">오염도 → 0</span>
          </div>
          <div class="info-row">
            <span class="info-label">납품</span>
            <span class="info-value ws-required-list">${c}</span>
          </div>
          <div class="info-row">
            <span class="info-label">또는</span>
            <span class="info-value">📦 ${i} / ${n}개</span>
          </div>
        </div>
        <div class="panel-description workshop-status">${u}</div>
      </div>
    `}renderInventory(e){const t=Object.entries(e.inventory).filter(([,a])=>a>0);return t.length===0?'<div class="inventory-panel"><span class="inventory-empty">인벤토리가 비어있습니다</span></div>':`
      <div class="inventory-panel">
        <div class="inventory-label">🎒 인벤토리</div>
        <div class="inventory-items">${t.map(([a,n])=>`<span class="inventory-item">${a}<span class="item-count">${n}</span></span>`).join("")}</div>
      </div>
    `}renderCollection(e){const t=m.map(a=>{if(e.discovered.includes(a)){const i=e.inventory[a]||0;return`<span class="collection-item discovered" title="${a}">${a}${i>0?`<span class="col-count">${i}</span>`:""}</span>`}return'<span class="collection-item undiscovered">?</span>'}).join("");return`
      <div class="collection-panel">
        <button class="collection-toggle">컬렉션 접기</button>
        <div class="collection-grid">
          <div class="collection-header">컬렉션 ${e.discovered.length} / ${m.length}</div>
          <div class="collection-items">${t}</div>
          <div class="collection-footer">🏆 모두 찾으면 승리!</div>
        </div>
      </div>
    `}renderUpgradeScreen(e,t,s){t.workshopSubmitted?this.renderWorkshopLeavePhase(e,t,s):this.renderSubmitPhase(e,t,s)}renderSubmitPhase(e,t,s){const a=f(t.inventory,t.requiredItems),n=S(t.area),i=b(t.inventory),o=i>=n,r=t.requiredItems.map(u=>{const c=(t.inventory[u]||0)>0;return`
        <div class="submit-item ${c?"has":"missing"}">
          <span class="submit-emoji">${u}</span>
          <span class="submit-status">${c?"✓ 보유":"✗ 미보유"}</span>
        </div>
      `}).join("");e.innerHTML=`
      <div class="shop-screen">
        ${this.renderStatusBar(t)}
        <div class="shop-container">
          <div class="shop-header">
            <h2>🔧 정비소 — 납품</h2>
          </div>

          <div class="submit-section">
            <h3>납품 방식을 선택하세요</h3>

            <div class="submit-option ${a?"submit-option-ready":"submit-option-locked"}">
              <div class="submit-option-header">📦 필수 아이템 납품</div>
              <div class="submit-items">${r}</div>
              <button class="submit-required-btn submit-btn ${a?"":"submit-disabled"}" ${a?"":"disabled"}>
                ${a?"✅ 필수 아이템 납품":"❌ 아이템 부족"}
              </button>
            </div>

            <div class="submit-divider">또는</div>

            <div class="submit-option ${o?"submit-option-ready submit-option-alt":"submit-option-locked"}">
              <div class="submit-option-header">📦 아이템 대량 납품</div>
              <div class="submit-option-desc">
                인벤토리에서 무작위 ${n}개를 납품합니다
                <span class="submit-option-note">(업그레이드 재료 우선 보호)</span>
              </div>
              <div class="submit-threshold-status">📦 ${i} / ${n}개</div>
              <button class="submit-threshold-btn submit-btn ${o?"submit-alt":"submit-disabled"}" ${o?"":"disabled"}>
                ${o?`✅ ${n}개 납품`:`❌ ${n-i}개 부족`}
              </button>
            </div>
          </div>

          ${this.renderInventory(t)}
        </div>
      </div>
    `;const l=e.querySelector(".submit-required-btn");l&&a&&l.addEventListener("click",()=>{s.submitRequired?.()});const d=e.querySelector(".submit-threshold-btn");d&&o&&d.addEventListener("click",()=>{s.submitThreshold?.()})}renderWorkshopLeavePhase(e,t,s){e.innerHTML=`
      <div class="shop-screen">
        ${this.renderStatusBar(t)}
        <div class="shop-container">
          <div class="shop-header">
            <h2>🔧 정비소</h2>
          </div>

          <div class="submit-complete-banner">
            ✅ 납품 완료! 다음 지역으로 출발하세요.
          </div>

          ${this.renderInventory(t)}

          <button class="leave-shop-btn submit-btn">🚶 출발하기 (인벤토리 초기화)</button>
        </div>
      </div>
    `,e.querySelector(".leave-shop-btn").addEventListener("click",()=>{s.leaveWorkshop()})}renderShopScreen(e,t,s){const a=t.upgrades.map(n=>{const i=M[n.id],o=i?i.map(c=>`<span class="recipe-item ${(t.inventory[c]||0)>0?"has":"missing"}">${c}</span>`).join(""):"";let r="";if(n.id==="antidote"){const c=t.antidoteCount>0,p=i?f(t.inventory,i)&&!c:!1;r=c?"purchased":p?"available":"locked"}else{const c=i?f(t.inventory,i)&&!n.purchased:!1;r=n.purchased?"purchased":c?"available":"locked"}const l=n.purchased?n.id==="antidote"&&t.antidoteCount>0?`소지중 (${t.antidoteCount}개)`:"구매완료":"",d=this.getUpgradeWarnings(n.id,t),u=d.length>0&&r==="available"?`<div class="upgrade-warnings">${d.map(c=>`<span class="upgrade-warning">⚠️ ${c}</span>`).join("")}</div>`:"";return`
        <div class="upgrade-item ${r}" data-id="${n.id}">
          <div class="upgrade-header">
            <span class="upgrade-name">${n.name}</span>
            <span class="upgrade-cost">${l||""}</span>
          </div>
          <div class="upgrade-desc">${n.description}</div>
          <div class="recipe-cost">${o}</div>
          ${u}
        </div>
      `}).join("");e.innerHTML=`
      <div class="shop-screen">
        ${this.renderStatusBar(t)}
        <div class="shop-container">
          <div class="shop-header">
            <h2>🛒 상점 — 장비 업그레이드</h2>
          </div>

          <div class="upgrade-section">
            <h3>장비 업그레이드</h3>
            <div class="upgrade-list">${a}</div>
          </div>

          ${this.renderInventory(t)}

          <button class="leave-shop-btn submit-btn">🚶 상점 나가기</button>
        </div>
      </div>
    `,e.querySelectorAll(".upgrade-item.available").forEach(n=>{n.addEventListener("click",()=>{const i=n.getAttribute("data-id");s.purchaseUpgrade(i)})}),e.querySelector(".leave-shop-btn").addEventListener("click",()=>{s.leaveShop?.()})}getUpgradeWarnings(e,t){const s=M[e];if(!s)return[];const a=[],n={};for(const[d,u]of Object.entries(t.inventory))n[d]=u;for(const d of s)n[d]&&(n[d]--,n[d]<=0&&delete n[d]);const i=t.requiredItems.filter(d=>(t.inventory[d]||0)>0&&(n[d]||0)===0);i.length>0&&a.push(`필수 납품 아이템 소모: ${i.join(" ")}`);const o=S(t.area),r=b(t.inventory),l=b(n);return r>=o&&l<o&&a.push(`대량 납품 기준(${o}개) 미달`),a}renderGameOverScreen(e,t,s,a){if(t.gameCleared){this.renderClearScreen(e,t,s,a);return}const n=m.map(i=>{const o=t.discovered.includes(i);return`<span class="go-collection-item ${o?"discovered":"undiscovered"}">${o?i:"?"}</span>`}).join("");e.innerHTML=`
      <div class="gameover-screen pollution-death">
        <div class="death-overlay"></div>
        <h1 class="gameover-title">GAME OVER</h1>
        <p class="gameover-reason">${t.gameOverReason}</p>
        <div class="gameover-stats">
          <div class="stat-row area-highlight">
            <span>최고 도달 지역</span>
            <span>${t.maxArea}</span>
          </div>
          <div class="stat-row">
            <span>최종 턴</span>
            <span>${t.turn}</span>
          </div>
          <div class="stat-row">
            <span>발견한 아이템</span>
            <span>${t.discovered.length} / ${m.length}</span>
          </div>
        </div>
        <div class="gameover-collection">
          <div class="go-collection-label">수집 현황</div>
          <div class="go-collection-grid">${n}</div>
        </div>
        <div class="gameover-buttons">
          <button class="restart-btn">다시 시작</button>
          <button class="hub-btn">게임 목록</button>
        </div>
      </div>
    `,e.querySelector(".restart-btn").addEventListener("click",s),e.querySelector(".hub-btn").addEventListener("click",a)}renderClearScreen(e,t,s,a){const n=m.map(i=>`<span class="go-collection-item discovered">${i}</span>`).join("");e.innerHTML=`
      <div class="gameover-screen game-clear">
        <h1 class="clear-title">GAME CLEAR!</h1>
        <p class="clear-subtitle">🏆 모든 아이템을 수집했습니다!</p>
        <div class="gameover-stats">
          <div class="stat-row area-highlight">
            <span>최종 지역</span>
            <span>${t.area}</span>
          </div>
          <div class="stat-row">
            <span>최종 턴</span>
            <span>${t.turn}</span>
          </div>
        </div>
        <div class="gameover-collection">
          <div class="go-collection-label">컬렉션 완성! ${m.length} / ${m.length}</div>
          <div class="go-collection-grid">${n}</div>
        </div>
        <div class="gameover-buttons">
          <button class="restart-btn">다시 시작</button>
          <button class="hub-btn">게임 목록</button>
        </div>
      </div>
    `,e.querySelector(".restart-btn").addEventListener("click",s),e.querySelector(".hub-btn").addEventListener("click",a)}}const ce={id:"item-hunter-shop",name:"아이템 헌터 (상점 분리)",subtitle:"상점과 정비소가 분리된 아이템 헌터",icon:"🛒",accentColor:"#a78bfa",version:"1.0.0",createGame:h=>new oe(h),createRenderer:()=>new re};$.register(V);$.register(J);$.register(Y);$.register(se);$.register(ie);$.register(ce);H();const le=document.querySelector("#app"),de=new G(le);de.renderHub();

import { renderBuilding } from '../art/buildings';
import { drawPortrait } from '../art/world';
import { BMAP, BUILDINGS, CATS, ROADS, RMAP, ZONES } from '../data/buildings';
import { CHARACTERS, CMAP, EMAP, EVENTS } from '../data/characters';
import { DAYS_PER_SEASON, MAP_H, MAP_W, REGION, REGIONS_X, SEASONS } from '../data/config';
import { LEVELS } from '../data/levels';
import { ACHIEVEMENTS, MAIN_BY_LEVEL, QMAP, QUESTS } from '../data/quests';
import { Game, MULT_APP, MULT_INC, MULT_RES, idx } from '../game/Game';
import { sfx } from '../game/sfx';
import type { CityScene, Mode } from '../scenes/CityScene';
import type { Quest, Cat, Zone } from '../types';
import { ICON } from './icons';

export interface Actions {
  save(reason: string, toast?: boolean): void; newGame(): void; exportSave(): void; importFile(f: File): void; backup(): void; restoreBackup(): void;
  hasSave(): Promise<boolean>; saveInfo(): Promise<string>;
}
const fmt = (n: number) => Math.round(n).toLocaleString('ru-RU');
const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const coin = `<i class="coin"></i>`;

type PanelId = 'build' | 'roads' | 'deco' | 'people' | 'econ' | 'quests' | 'ach' | 'events' | 'map' | 'settings';
const SIDE: { id: PanelId; name: string; icon: string }[] = [
  { id: 'build', name: 'Строительство', icon: 'build' }, { id: 'roads', name: 'Дороги', icon: 'road' }, { id: 'deco', name: 'Украшения', icon: 'deco' },
  { id: 'people', name: 'Население', icon: 'people' }, { id: 'econ', name: 'Экономика', icon: 'coin' }, { id: 'quests', name: 'Задания', icon: 'quest' },
  { id: 'ach', name: 'Достижения', icon: 'trophy' }, { id: 'events', name: 'События', icon: 'event' }, { id: 'map', name: 'Карта', icon: 'map' }, { id: 'settings', name: 'Настройки', icon: 'gear' },
];
const TITLES: Record<PanelId, string> = { build: 'Строительство', roads: 'Дороги и мосты', deco: 'Украшения города', people: 'Жители города', econ: 'Экономика', quests: 'Задания', ach: 'Журнал достижений', events: 'События и праздники', map: 'Карта и территории', settings: 'Меню и настройки' };

const TUT = [
  { t: '<b>Добро пожаловать, мэр!</b> Перетащите карту мышью, покрутите колёсико для масштаба. WASD или стрелки тоже двигают камеру.', sel: ['#zoombar'], next: true },
  { t: 'Откройте <b>«Строительство»</b> и выберите <b>«Небольшой дом»</b>. Затем щёлкните на карте — дом построен!', sel: ['[data-panel=build]', '[data-card=house_small]'], done: (g: Game) => (g.calcCache?.counts.house_small || 0) >= 1 },
  { t: 'Теперь проложите <b>дорогу</b>: «Дороги» → «Городская дорога», затем проведите мышью по карте рядом с домом (хотя бы 4 клетки).', sel: ['[data-panel=roads]', '[data-road=street]'], done: (g: Game) => g.roads.size >= 4 },
  { t: 'Откройте первое заведение: <b>«Строительство» → «Магазины» → «Пекарня»</b> или «Кофейня».', sel: ['[data-panel=build]', '[data-card=bakery]', '[data-card=coffee]'], done: (g: Game) => (g.calcCache?.catCounts.com || 0) >= 1 },
  { t: 'Отлично! Доход собирается <b>автоматически</b> в конце каждого игрового дня. Подождите немного или ускорьте время кнопкой ×3.', sel: ['#speedbar'], done: (g: Game) => g.dayInt >= 1 },
];

export class UI {
  panel: PanelId | null = null; buildCat: Cat = 'res'; questTab = 'main'; peopleTab = 0; selUid = 0;
  thumbs = new Map<string, string>(); dispMoney = 0; mode: Mode = { k: 'idle' }; ghostInfo: any = null; roadInfo: any = null;
  modalOpen = false; modalQ: (() => void)[] = []; tutStep = 0; paintZone: Zone | null | undefined; lastTop = '';

  constructor(public g: Game, public sc: () => CityScene, public A: Actions) {}

  // =========================================================== каркас
  init() {
    const ui = $('#ui');
    ui.innerHTML = `
      <div id="topbar">
        <div class="tb-city"><button id="cityName" title="Переименовать город"></button><div class="tb-sub" id="cityLevel"></div></div>
        <div class="tb-stat" id="statLevel" title="Уровень города"><div class="ring"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" class="rb"/><circle cx="18" cy="18" r="15" class="rf" id="ringFill"/></svg><span id="lvNum">1</span></div><div><small>Уровень</small><b id="lvGoals"></b></div></div>
        <div class="tb-stat" title="Население">${ICON.people}<div><small>Жители</small><b id="statPop">0</b></div></div>
        <div class="tb-stat money" title="Казна города">${coin}<div><small>Казна</small><b id="statMoney">0</b></div></div>
        <div class="tb-stat" title="Доход города за игровой день (после расходов)"><span class="ic-up">${ICON.up}</span><div><small>За день</small><b id="statInc">0</b></div></div>
        <div class="tb-stat" id="statHappy" title="Удовлетворённость жителей"><span id="happyIc">${ICON.smile}</span><div><small>Счастье</small><b id="statHappyV">100%</b></div></div>
        <div class="tb-stat" title="Игровой день и время суток"><span id="todIc">${ICON.sun}</span><div><small id="seasonName">Весна</small><b id="statDay">День 1</b></div></div>
        <div id="speedbar"><button data-speed="0" title="Пауза">${ICON.pause}</button><button data-speed="1" title="Обычная скорость">${ICON.play}</button><button data-speed="2" title="×2">${ICON.fast}</button><button data-speed="3" title="×3">${ICON.fast3}</button></div>
      </div>
      <div id="sidebar">${SIDE.map(s => `<button data-panel="${s.id}" title="${s.name}">${ICON[s.icon]}<span>${s.name}</span><i class="dot" id="dot-${s.id}"></i></button>`).join('')}</div>
      <div id="panel"><div class="ph"><h2 id="panelTitle"></h2><button class="x" id="panelClose">${ICON.close}</button></div><div class="pb" id="panelBody"></div></div>
      <div id="tracker"></div>
      <div id="minimapWrap"><canvas id="minimap" width="128" height="128"></canvas></div>
      <div id="zoombar"><button data-z="in" title="Приблизить">${ICON.plus}</button><button data-z="out" title="Отдалить">${ICON.minus}</button><button data-z="center" title="К центру города">${ICON.target}</button><div class="zsel"><button data-zp="1.5">Близко</button><button data-zp="0.9">Средне</button><button data-zp="0.5">Далеко</button></div></div>
      <div id="modebar" class="hidden"></div>
      <div id="infocard" class="hidden"></div>
      <div id="toasts"></div><div id="banner"></div><div id="bubble"></div><div id="tut" class="hidden"></div>
      <canvas id="confetti"></canvas>
      <div id="modalLayer" class="hidden"></div>`;
    this.dispMoney = this.g.money;
    this.bindDom(); this.bindBus(); this.updateTop(true); this.renderTracker();
    setInterval(() => this.tick(), 250); setInterval(() => this.slowTick(), 1000);
    this.setTutorial(this.g.tutorial);
  }

  bindDom() {
    $('#sidebar').addEventListener('click', e => { const b = (e.target as HTMLElement).closest('[data-panel]') as HTMLElement; if (b) { sfx.init(); sfx.play('click'); this.togglePanel(b.dataset.panel as PanelId); } });
    $('#panelClose').onclick = () => this.closePanel();
    $('#speedbar').addEventListener('click', e => { const b = (e.target as HTMLElement).closest('[data-speed]') as HTMLElement; if (!b) return; const s = +b.dataset.speed!; if (s === 0) this.g.paused = !this.g.paused; else { this.g.paused = false; this.g.speed = s; this.g.settings.speed = s; } sfx.play('click'); this.updateSpeed(); });
    $('#zoombar').addEventListener('click', e => { const b = (e.target as HTMLElement).closest('button') as HTMLElement; if (!b) return; const s = this.sc(); if (b.dataset.z === 'in') s.setZoom(s.tgt.z * 1.25); else if (b.dataset.z === 'out') s.setZoom(s.tgt.z / 1.25); else if (b.dataset.z === 'center') s.centerCity(); else if (b.dataset.zp) s.setZoom(+b.dataset.zp); });
    $('#cityName').onclick = () => this.renameDialog();
    $('#statLevel').onclick = () => { this.questTab = 'main'; this.openPanel('quests'); };
    $('#panelBody').addEventListener('click', e => this.panelClick(e)); $('#panelBody').addEventListener('input', e => this.panelInput(e)); $('#panelBody').addEventListener('change', e => this.panelInput(e));
    const mm = $<HTMLCanvasElement>('#minimap'); const go = (e: MouseEvent | Touch) => { const r = mm.getBoundingClientRect(); this.sc().centerOn(((e.clientX - r.left) / r.width) * MAP_W, ((e.clientY - r.top) / r.height) * MAP_H); };
    let md = false; mm.addEventListener('pointerdown', e => { md = true; go(e); mm.setPointerCapture(e.pointerId); }); mm.addEventListener('pointermove', e => { if (md) go(e); }); mm.addEventListener('pointerup', () => (md = false));
    $('#modebar').addEventListener('click', e => { const b = (e.target as HTMLElement).closest('[data-mb]') as HTMLElement; if (!b) return; const s = this.sc(); const a = b.dataset.mb; if (a === 'ok') { if (this.mode.k === 'road') s.commitRoad(); else s.confirmPlacement(); } else if (a === 'cancel') s.cancelMode(); else if (a === 'rot') s.flipGhost(); else if (a === 'zone-off') { s.setZonesVisible(!s.zonesVisible); this.renderModeBar(); } });
    $('#infocard').addEventListener('click', e => this.infoClick(e));
    $('#tut').addEventListener('click', e => { const b = (e.target as HTMLElement).closest('[data-tut]') as HTMLElement; if (!b) return; if (b.dataset.tut === 'next') this.setTutorial(this.tutStep + 1); if (b.dataset.tut === 'skip') this.setTutorial(99); });
    window.addEventListener('keydown', e => { if ((e.target as HTMLElement)?.tagName === 'INPUT') return; if (e.key === 'b' || e.key === 'B') this.togglePanel('build'); if (e.key === 'Enter' && (this.mode.k === 'build' || this.mode.k === 'move')) this.sc().confirmPlacement(); });
  }

  bindBus() {
    const b = this.g.bus;
    b.on('money', () => { this.refreshAfford(); });
    b.on('toast', (m: string, k?: string) => { this.toast(m, k || 'info'); if (k === 'warn') sfx.play('error'); });
    b.on('hint', (m: string) => this.toast('Подсказка: ' + m, 'info'));
    ['buildingAdded', 'buildingRemoved', 'buildingMoved', 'buildingUpgraded', 'roadsChanged'].forEach(e => b.on(e, () => { this.dirtyPanel = true; if (this.selUid) this.renderInfo(); }));
    b.on('questDone', (q: Quest, lines: string[]) => this.questDone(q, lines));
    b.on('levelUp', (lv: number, def: any, lines: string[], unlocked: string[], choice: boolean) => this.levelUpModal(lv, def, lines, unlocked, choice));
    b.on('request', (q: Quest, first: boolean) => this.requestPopup(q, first));
    b.on('achievement', (a: any) => { this.toast(`Достижение: «${a.name}» · +${fmt(a.coins)} монет`, 'good'); sfx.play('quest'); this.dot('ach'); });
    b.on('dayIncome', (inc: number, exp: number) => this.incomeBanner(inc, exp));
    b.on('eventStart', (e: any) => { this.toast(`Событие: ${e.name}! ${e.desc}`, 'good'); this.dot('events'); this.dirtyPanel = true; });
    b.on('eventEnd', (e: any, reward: number) => { this.toast(`${e.name} завершилось. Бонус за участие: +${fmt(reward)} монет`, 'good'); this.dirtyPanel = true; });
    b.on('select', (uid: number) => { this.selUid = uid; this.renderInfo(); });
    b.on('mode', (m: Mode) => { this.mode = m; this.renderModeBar(); this.updateTutHighlight(); });
    b.on('ghost', (gi: any) => { this.ghostInfo = gi; this.updateModeStatus(); });
    b.on('roadPreview', (ri: any) => { this.roadInfo = ri; this.updateModeStatus(); });
    b.on('regionClick', (r: number) => this.buyRegionDialog(r));
    b.on('demolishRequest', (uid: number) => this.demolishDialog(uid));
    b.on('giftTaken', (lines: string[]) => { this.toast('Подарок получен: ' + lines.join(', '), 'good'); sfx.play('coin'); });
    b.on('finished', () => this.finishedModal());
    b.on('placed', () => { this.dirtyPanel = true; });
    b.on('refund', (r: number) => { this.toast(`Возвращено ${fmt(r)} монет`, 'info'); });
    b.on('reset', () => { this.dirtyPanel = true; this.closeInfo(); });
  }
  dirtyPanel = false;

  // =========================================================== панели
  togglePanel(id: PanelId) { if (this.panel === id) this.closePanel(); else this.openPanel(id); }
  openPanel(id: PanelId) {
    this.panel = id; $('#panel').classList.add('open'); $('#panelTitle').textContent = TITLES[id];
    document.querySelectorAll('#sidebar button').forEach(b => b.classList.toggle('on', (b as HTMLElement).dataset.panel === id));
    $(`#dot-${id}`)?.classList.remove('on'); this.renderPanel(); this.updateTutHighlight();
  }
  closePanel() { this.panel = null; $('#panel').classList.remove('open'); document.querySelectorAll('#sidebar button').forEach(b => b.classList.remove('on')); this.updateTutHighlight(); }
  dot(id: PanelId) { if (this.panel !== id) $(`#dot-${id}`)?.classList.add('on'); }

  thumb(id: string, lvl = 1): string {
    const k = id + '_' + lvl; let u = this.thumbs.get(k);
    if (!u) {
      const d = BMAP[id]; const r = renderBuilding(d, lvl, 1); const W = 104, H = 84; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
      const sc = Math.min((W - 6) / r.c.width, (H - 4) / r.c.height, 1.15); const w = r.c.width * sc, h = r.c.height * sc; g.imageSmoothingQuality = 'high'; g.drawImage(r.c, (W - w) / 2, H - h - 1, w, h);
      u = c.toDataURL(); this.thumbs.set(k, u);
    }
    return u;
  }
  renderPanel() {
    const body = $('#panelBody'); const p = this.panel; if (!p) return; const sy = body.scrollTop;
    const map: Record<PanelId, () => string> = { build: () => this.pBuild(), roads: () => this.pRoads(), deco: () => this.pDeco(), people: () => this.pPeople(), econ: () => this.pEcon(), quests: () => this.pQuests(), ach: () => this.pAch(), events: () => this.pEvents(), map: () => this.pMap(), settings: () => this.pSettings() };
    body.innerHTML = map[p](); body.scrollTop = sy; if (p === 'econ') this.drawHistory(); if (p === 'people') this.drawPortraits(); if (p === 'settings') this.fillSaveInfo();
    this.drawRoadIcons(); this.updateTutHighlight();
  }
  cardHtml(id: string) {
    const g = this.g, d = BMAP[id], free = g.inventory[id] || 0, locked = !g.isUnlocked(d) && !free, cant = !locked && !free && g.money < d.cost;
    const inc = d.income ? `<span class="chip g">+${d.income}/день</span>` : d.residents ? `<span class="chip g">${d.residents} жит.</span>` : d.appeal && d.appeal > 0 ? `<span class="chip p">уют +${d.appeal}</span>` : d.svc ? `<span class="chip b">${this.svcName(d.svc)}</span>` : '';
    return `<div class="card ${locked ? 'locked' : ''} ${cant ? 'cant' : ''}" data-card="${id}" data-cost="${d.cost}" data-free="${free}"><img src="${this.thumb(id)}" alt=""><div class="ct"><b>${d.name}</b><p>${d.desc}</p><div class="cr">${free ? `<span class="chip f">Бесплатно ×${free}</span>` : `<span class="price">${coin}${fmt(d.cost)}</span>`}${inc}</div></div>${locked ? `<div class="lockv">${ICON.lock}<span>Уровень ${d.lvl}</span></div>` : ''}</div>`;
  }
  svcName(s: any) { const n: Record<string, string> = { shop: 'покупатели', edu: 'учёба', health: 'здоровье', green: 'зелень', police: 'безопасность', fire: 'пожарная', power: 'энергия', water: 'вода', transit: 'транспорт', waste: 'экология' }; return n[Object.keys(s)[0]] || ''; }
  pBuild() {
    const cats = CATS.filter(c => c.id !== 'dec'); const list = BUILDINGS.filter(b => b.cat === this.buildCat).sort((a, b) => a.lvl - b.lvl || a.cost - b.cost);
    const inv = Object.entries(this.g.inventory).filter(([, n]) => n > 0);
    return `<div class="tabs">${cats.map(c => `<button data-cat="${c.id}" class="${c.id === this.buildCat ? 'on' : ''}">${c.name}</button>`).join('')}</div>
      ${inv.length ? `<div class="gifts"><b>${ICON.gift} Подарки города:</b> ${inv.map(([id, n]) => `<button class="chip f" data-card-btn="${id}">${BMAP[id].name} ×${n}</button>`).join(' ')}</div>` : ''}
      <div class="grid">${list.map(b => this.cardHtml(b.id)).join('')}</div>`;
  }
  pDeco() {
    const list = BUILDINGS.filter(b => b.cat === 'dec').sort((a, b) => a.lvl - b.lvl);
    return `<p class="hint">Украшения повышают уют города и счастье жителей. Деревья делают воздух чище. Выберите предмет и щёлкайте по карте, чтобы ставить несколько штук подряд (Esc — выйти).</p><div class="grid">${list.map(b => this.cardHtml(b.id)).join('')}</div>`;
  }
  pRoads() {
    const g = this.g;
    return `<p class="hint">Выберите тип дороги и <b>проведите мышью</b> по карте. Дороги сами выбирают повороты и перекрёстки. Мосты строятся над водой: проведите линию с одного берега на другой — подъезды достроятся сами.</p>
      <div class="rlist">${ROADS.map(r => { const lock = r.lvl > g.level; return `<button class="road ${lock ? 'locked' : ''}" data-road="${r.id}"><canvas width="48" height="48" data-rc="${r.id}"></canvas><div><b>${r.name}</b><small>${r.desc}</small><span class="price">${coin}${r.cost} / клетка</span></div>${lock ? `<div class="lockv">${ICON.lock}<span>Уровень ${r.lvl}</span></div>` : ''}</button>`; }).join('')}</div>
      <button class="big danger" data-tool="demolish">${ICON.trash} Снос: дороги, здания, деревья</button>
      <p class="hint">Здания без дороги рядом приносят вдвое меньше дохода. Стоимость сноса возвращается наполовину.</p>`;
  }
  pPeople() {
    const g = this.g, c = g.calcCache; const happyIc = c.happy >= 75 ? 'smile' : c.happy >= 55 ? 'flat' : 'sad';
    const bar = (k: string, name: string) => { const v = c.ratios[k] ?? 1; return `<div class="bar"><span>${name}</span><div class="bt"><div class="bf ${v >= 0.85 ? 'ok' : v >= 0.5 ? 'mid' : 'low'}" style="width:${Math.round(v * 100)}%"></div></div></div>`; };
    const chars = CHARACTERS.map(ch => `<button class="chr ${g.charsMet.has(ch.id) ? '' : 'unk'}" data-char="${ch.id}"><canvas width="56" height="56" data-pc="${ch.id}"></canvas><b>${g.charsMet.has(ch.id) ? ch.name : '???'}</b><small>${g.charsMet.has(ch.id) ? ch.job : 'Пока не знакомы'}</small></button>`).join('');
    return `<div class="kpis"><div class="kpi"><small>Жителей</small><b>${fmt(g.pop)}</b><i>из ${fmt(c.popCap)} мест</i></div><div class="kpi"><small>Счастье</small><b>${ICON[happyIc]} ${c.happy}%</b></div><div class="kpi"><small>Рабочих мест</small><b>${fmt(c.jobs)}</b></div><div class="kpi"><small>Туристов в день</small><b>${fmt(c.tourists)}</b></div><div class="kpi"><small>Экология</small><b>${c.eco}</b></div><div class="kpi"><small>Репутация</small><b>${fmt(g.rep)}</b></div></div>
      <h3>Что нужно жителям</h3>${c.needs.length ? c.needs.slice(0, 4).map(n => `<div class="need">${ICON.info}<span>${n.text}</span></div>`).join('') : '<div class="need ok">Жители всем довольны. Так держать!</div>'}
      <h3>Показатели</h3>${bar('jobs', 'Работа')}${bar('shops', 'Магазины')}${bar('edu', 'Школы')}${bar('health', 'Здоровье')}${bar('green', 'Зелень')}${bar('comfort', 'Уют')}${bar('police', 'Безопасность')}${bar('fire', 'Пожарные')}${bar('power', 'Энергия')}${bar('water', 'Вода')}${bar('transit', 'Транспорт')}
      <h3>Знакомые жители</h3><div class="chrs">${chars}</div>`;
  }
  pEcon() {
    const g = this.g, c = g.calcCache; const kinds: [string, string][] = [['tax', 'Налоги жителей'], ['commerce', 'Торговля и кафе'], ['business', 'Бизнес и производство'], ['tourism', 'Туризм'], ['transport', 'Транспорт'], ['other', 'Прочее']];
    const mx = Math.max(1, ...Object.values(c.incomeBy)); const cats = Object.entries(c.byCat).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const catName = (id: string) => CATS.find(x => x.id === id)?.name || id; const mc = Math.max(1, ...cats.map(x => x[1]));
    const ev = g.eventActive();
    return `<div class="kpis"><div class="kpi"><small>Казна</small><b>${coin}${fmt(g.money)}</b></div><div class="kpi"><small>Доход за день</small><b class="gr">+${fmt(c.income)}</b></div><div class="kpi"><small>Расход за день</small><b class="rd">−${fmt(c.expense)}</b></div><div class="kpi"><small>Чистая прибыль</small><b class="${c.net >= 0 ? 'gr' : 'rd'}">${c.net >= 0 ? '+' : ''}${fmt(c.net)}</b></div></div>
      <p class="hint">${ICON.info} Деньги поступают <b>автоматически</b> в конце каждого игрового дня. Ничего собирать не нужно. Прогноз на завтра: <b>${fmt(g.money + c.net)}</b> монет${ev ? ` (идёт «${ev.name}» — доход выше)` : ''}.</p>
      <h3>Откуда деньги</h3>${kinds.map(([k, n]) => `<div class="bar"><span>${n}</span><div class="bt"><div class="bf ok" style="width:${(c.incomeBy[k] / mx) * 100}%"></div></div><em>${fmt(c.incomeBy[k])}</em></div>`).join('')}
      <h3>Какие здания приносят больше всего</h3>${cats.length ? cats.map(([k, v]) => `<div class="bar"><span>${k === 'res' ? 'Жильё (налоги)' : catName(k)}</span><div class="bt"><div class="bf mid" style="width:${(v / mc) * 100}%"></div></div><em>${fmt(v)}</em></div>`).join('') : '<p class="hint">Пока пусто — постройте дома и магазины.</p>'}
      <h3>История по дням</h3><canvas id="histChart" width="360" height="120"></canvas>
      <div class="legend"><i class="g"></i> доход <i class="r"></i> расход</div>
      <p class="hint">Если денег станет совсем мало, администрация выдаст небольшой грант — банкротства в игре нет. Бонус к доходу: <b>+${this.g.incomeBonus}%</b>.</p>`;
  }
  drawHistory() {
    const cv = document.getElementById('histChart') as HTMLCanvasElement | null; if (!cv) return; const x = cv.getContext('2d')!; const h = this.g.history.slice(-14);
    x.clearRect(0, 0, cv.width, cv.height); if (!h.length) { x.fillStyle = '#9a8a70'; x.font = '13px sans-serif'; x.fillText('Данные появятся после первого игрового дня', 40, 60); return; }
    const mx = Math.max(1, ...h.map(d => Math.max(d.i, d.e))); const bw = cv.width / 14;
    h.forEach((d, i) => { const hi = (d.i / mx) * 100, he = (d.e / mx) * 100; x.fillStyle = '#6fae5a'; x.fillRect(i * bw + 3, 110 - hi, bw / 2 - 3, hi); x.fillStyle = '#e07a5f'; x.fillRect(i * bw + bw / 2, 110 - he, bw / 2 - 3, he); x.fillStyle = '#8a7a60'; x.font = '9px sans-serif'; x.fillText(String(d.d), i * bw + 4, 119); });
  }
  qCard(q: Quest, track = false) {
    const g = this.g, p = g.questProgress(q.id), done = g.questsDone.has(q.id), ch = q.char ? CMAP[q.char] : null;
    const gifts = (q.gifts || []).map(r => r.t === 'item' ? `${BMAP[r.id].name}${r.n > 1 ? ' ×' + r.n : ''}` : r.t === 'coins' ? `+${fmt(r.n)}` : r.t === 'income' ? `+${r.n}% дохода` : r.t === 'rep' ? `+${r.n} реп.` : '').filter(Boolean);
    return `<div class="quest ${done ? 'done' : ''} ${q.kind}">${ch ? `<canvas width="44" height="44" data-pc="${ch.id}"></canvas>` : `<div class="qi">${q.kind === 'main' ? ICON.star : ICON.quest}</div>`}<div class="qb"><b>${q.title}</b>${ch ? `<em>${ch.name}</em>` : ''}<p>${q.desc}</p>${done ? '<span class="chip g">Выполнено</span>' : `<div class="pbar"><div style="width:${(p.v / p.n) * 100}%"></div><span>${fmt(p.v)} / ${fmt(p.n)}</span></div>`}<div class="rw">${coin}${fmt(q.coins)} ${gifts.map(x => `<span class="chip f">${x}</span>`).join('')}${ch && !done ? `<button class="mini" data-char="${ch.id}" data-q="${q.id}">Поговорить</button>` : ''}</div></div></div>` + (track ? '' : '');
  }
  pQuests() {
    const g = this.g; const tabs = [['main', 'Основные'], ['side', 'Дополнительные'], ['req', 'Просьбы'], ['hist', 'История']];
    let body = '';
    if (this.questTab === 'main') {
      const lv = LEVELS[Math.min(g.level, 20) - 1], nx = LEVELS[Math.min(g.level + 1, 20) - 1], pr = g.levelProgress();
      body = `<div class="lvhead"><div><small>Уровень ${g.level} из 20</small><h3>${lv.name}</h3><p>${lv.blurb}</p></div><div class="lvp">${pr.done}/${pr.total}</div></div>
        <p class="hint">${g.level >= 20 ? 'Выполните последние цели — и ваш город достигнет вершины!' : `Выполните цели — город перейдёт на уровень «${nx.name}» и получит подарки. Награды зачисляются автоматически.`}</p>
        ${MAIN_BY_LEVEL(g.level).map(q => this.qCard(q)).join('')}`;
    } else if (this.questTab === 'side') {
      const l = g.activeQuests('side'); body = `<p class="hint">Дополнительные задания не обязательны, но дают монеты и подарки. Награда приходит сама, когда условие выполнено.</p>${l.length ? l.map(q => this.qCard(q)).join('') : '<p class="hint">Все доступные задания выполнены. Новые откроются с ростом города.</p>'}`;
    } else if (this.questTab === 'req') {
      const l = g.activeQuests('req'); body = `<p class="hint">Жители города просят вас о помощи. За выполнение — монеты, подарки и репутация.</p>${l.length ? l.map(q => this.qCard(q)).join('') : '<p class="hint">Пока просьб нет. Развивайте город — жители сами придут к вам.</p>'}`;
    } else {
      const l = QUESTS.filter(q => g.questsDone.has(q.id)).reverse(); body = `<p class="hint">Выполнено заданий: <b>${l.length}</b> из ${QUESTS.length}.</p>${l.map(q => `<div class="hist"><span>${ICON.check}</span><b>${q.title}</b><em>${q.kind === 'main' ? 'основное' : q.kind === 'side' ? 'дополнительное' : CMAP[q.char!]?.name}</em></div>`).join('') || '<p class="hint">Пока ничего не выполнено.</p>'}`;
    }
    return `<div class="tabs">${tabs.map(([id, n]) => `<button data-qtab="${id}" class="${this.questTab === id ? 'on' : ''}">${n}${id === 'req' && g.activeQuests('req').length ? ` <i class="cnt">${g.activeQuests('req').length}</i>` : ''}</button>`).join('')}</div>${body}`;
  }
  pAch() {
    const g = this.g;
    return `<p class="hint">Получено достижений: <b>${g.achDone.size}</b> из ${ACHIEVEMENTS.length}. Награды зачисляются автоматически.</p><div class="achs">${ACHIEVEMENTS.map(a => { const d = g.achDone.has(a.id); return `<div class="ach ${d ? 'on' : ''}"><div class="ai">${d ? ICON.trophy : ICON.lock}</div><b>${a.name}</b><small>${a.desc}</small>${d ? '' : `<small>Награда: ${fmt(a.coins)}</small>`}</div>`; }).join('')}</div>
      <h3>Уровни города</h3>${LEVELS.map(l => `<div class="hist ${l.n <= g.level ? '' : 'dim'}"><span>${l.n <= g.level ? ICON.check : ICON.lock}</span><b>${l.n}. ${l.name}</b></div>`).join('')}`;
  }
  pEvents() {
    const g = this.g, ev = g.eventActive(), s = g.season, dl = DAYS_PER_SEASON - (g.dayInt % DAYS_PER_SEASON);
    return `<div class="evnow ${ev ? 'on' : ''}">${ev ? `<h3>${ev.name}</h3><p>${ev.desc}</p><p>Закончится через <b>${Math.max(0, g.activeEvent!.end - g.dayInt)}</b> дн. Доход торговли ×${ev.mult}, гостей +${ev.visitors}. Бонус за участие придёт автоматически.</p>` : `<h3>Сейчас без праздников</h3><p>Следующее событие случится через несколько дней. Город готовится!</p>`}</div>
      <h3>Время года</h3><p class="hint">Сейчас: <b>${SEASONS[s]}</b>. Смена времени года через ${dl} дн. Меняются цвета деревьев и окружение.</p>
      <h3>Все события</h3>${EVENTS.map(e => `<div class="hist"><span>${ICON.event}</span><b>${e.name}</b><em>${e.season === undefined ? 'круглый год' : SEASONS[e.season]}</em></div>`).join('')}
      <h3>Журнал</h3>${g.eventLog.length ? g.eventLog.slice().reverse().slice(0, 12).map(l => `<div class="hist"><span>${ICON.check}</span><b>${EMAP[l.id].name}</b><em>день ${l.day}</em></div>`).join('') : '<p class="hint">Пока событий не было. Участвовали: ' + g.stats.eventsAttended + '.</p>'}`;
  }
  pMap() {
    const g = this.g, nr = (MAP_W / REGION) * (MAP_H / REGION); const rows: string[] = [];
    for (let r = 0; r < nr; r++) { const own = g.regions.has(r), can = g.canBuyRegion(r); rows.push(`<button class="reg ${own ? 'own' : can ? 'can' : 'no'}" data-reg="${r}" title="${own ? 'Ваша земля' : can ? 'Можно купить' : 'Сначала купите соседний участок'}">${own ? ICON.home : can ? ICON.plus : ICON.lock}</button>`); }
    return `<h3>Территория города</h3><div class="regs" style="grid-template-columns:repeat(${MAP_W / REGION},1fr)">${rows.join('')}</div>
      <p class="hint">Куплено участков: <b>${g.regions.size}</b> из ${nr}. Следующий участок: ${g.landTokens > 0 ? '<b>бесплатно (подарок)</b>' : `${coin}<b>${fmt(g.regionCost())}</b>`}. Нажмите на зелёный участок, чтобы купить. Земля — это подарок за уровни.</p>
      <h3>Зонирование</h3><p class="hint">Раскрасьте землю кистью. На участке зоны можно строить только подходящие здания, а доход здания в «своей» зоне ×1.1. Без зоны можно строить что угодно.</p>
      <div class="zones">${ZONES.map(z => `<button data-zone="${z.id}" style="--zc:${z.color}"><i></i>${z.name}</button>`).join('')}<button data-zone="none" class="erase">Стереть зону</button></div>
      <label class="chk"><input type="checkbox" id="zoneVis" ${this.sc().zonesVisible ? 'checked' : ''}> Показывать зоны на карте</label>
      <h3>Масштаб обзора</h3><div class="zones"><button data-zp="1.5">Близко</button><button data-zp="0.9">Средне</button><button data-zp="0.5">Далеко</button><button data-zp="0.32">Вся карта</button></div>`;
  }
  pSettings() {
    const s = this.g.settings;
    return `<div class="setrow"><label>Название города</label><button class="mini" id="btnRename">Изменить</button></div>
      <label class="chk"><input type="checkbox" data-set="sound" ${s.sound ? 'checked' : ''}> Звуковые эффекты</label>
      <label class="chk"><input type="checkbox" data-set="music" ${s.music ? 'checked' : ''}> Фоновая музыка</label>
      <label class="chk"><input type="checkbox" data-set="daynight" ${s.daynight ? 'checked' : ''}> День и ночь</label>
      <div class="setrow"><label>Качество эффектов</label><select data-set="quality"><option value="high" ${s.quality === 'high' ? 'selected' : ''}>Высокое</option><option value="low" ${s.quality === 'low' ? 'selected' : ''}>Экономное</option></select></div>
      <h3>Сохранение</h3><p class="hint" id="saveInfo">…</p>
      <div class="btnrow"><button class="big" data-do="save">${ICON.save} Сохранить сейчас</button><button class="big" data-do="export">Экспорт в файл</button><button class="big" data-do="import">Импорт из файла</button><button class="big" data-do="backup">Создать резервную копию</button><button class="big" data-do="restore">Восстановить копию</button></div>
      <input type="file" id="importFile" accept=".json,application/json" hidden>
      <p class="hint">Игра сохраняется автоматически (каждые ${s.autosaveSec} сек., после строительства, наград, повышения уровня и заданий). Сохранение лежит в этом браузере и привязано к адресу сайта. <b>Для переноса на другое устройство используйте экспорт и импорт файла.</b></p>
      <h3>Помощь</h3><div class="btnrow"><button class="big" data-do="help">${ICON.help} Как играть</button><button class="big" data-do="tutorial">Повторить обучение</button><button class="big danger" data-do="newgame">Новая игра</button></div>`;
  }
  async fillSaveInfo() { const el = document.getElementById('saveInfo'); if (el) el.textContent = await this.A.saveInfo(); }
  pRegionsDummy() { return ''; }

  drawPortraits() {
    document.querySelectorAll<HTMLCanvasElement>('#panelBody canvas[data-pc]').forEach(cv => {
      const ch = CMAP[cv.dataset.pc!]; if (!ch) return; const p = drawPortrait(ch, cv.width); cv.getContext('2d')!.drawImage(p, 0, 0); if (!this.g.charsMet.has(ch.id) && cv.closest('.chr')) { const x = cv.getContext('2d')!; x.fillStyle = 'rgba(240,230,210,0.85)'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#9a8a70'; x.font = 'bold 28px sans-serif'; x.textAlign = 'center'; x.fillText('?', cv.width / 2, cv.height / 2 + 10); }
    });
    document.querySelectorAll<HTMLCanvasElement>('#panelBody canvas[data-rc]').forEach(cv => { /* заполняется в road panel */ });
  }

  panelClick(e: MouseEvent) {
    const t = e.target as HTMLElement, g = this.g, s = this.sc();
    const cat = t.closest('[data-cat]') as HTMLElement; if (cat) { this.buildCat = cat.dataset.cat as Cat; this.renderPanel(); return; }
    const card = (t.closest('[data-card]') || t.closest('[data-card-btn]')) as HTMLElement;
    if (card) {
      const id = card.dataset.card || card.dataset.cardBtn!; const d = BMAP[id]; const free = (g.inventory[id] || 0) > 0;
      if (!g.isUnlocked(d) && !free) { this.toast(`«${d.name}» откроется на уровне ${d.lvl}`, 'warn'); sfx.play('error'); return; }
      if (!free && g.money < d.cost) { this.toast('Не хватает монет — подождите дохода или постройте что-то дешёвое', 'warn'); sfx.play('error'); return; }
      sfx.play('click'); s.setMode({ k: 'build', id, flip: false }); this.closePanelIfSmall(); return;
    }
    const road = t.closest('[data-road]') as HTMLElement; if (road) { const r = RMAP[road.dataset.road!]; if (r.lvl > g.level) { this.toast(`«${r.name}» откроется на уровне ${r.lvl}`, 'warn'); return; } sfx.play('click'); s.setMode({ k: 'road', type: r.id }); this.closePanelIfSmall(); return; }
    const tool = t.closest('[data-tool]') as HTMLElement; if (tool) { s.setMode({ k: 'demolish' }); this.closePanelIfSmall(); return; }
    const qt = t.closest('[data-qtab]') as HTMLElement; if (qt) { this.questTab = qt.dataset.qtab!; this.renderPanel(); return; }
    const ch = t.closest('[data-char]') as HTMLElement; if (ch) { this.charDialog(ch.dataset.char!, ch.dataset.q); return; }
    const reg = t.closest('[data-reg]') as HTMLElement; if (reg) { const r = +reg.dataset.reg!; if (g.regions.has(r)) { s.centerOn((r % REGIONS_X) * REGION + 8, Math.floor(r / REGIONS_X) * REGION + 8); } else this.buyRegionDialog(r); return; }
    const zn = t.closest('[data-zone]') as HTMLElement; if (zn) { const z = zn.dataset.zone === 'none' ? null : (zn.dataset.zone as Zone); s.setMode({ k: 'zone', zone: z }); this.closePanelIfSmall(); return; }
    const zp = t.closest('[data-zp]') as HTMLElement; if (zp) { s.setZoom(+zp.dataset.zp!); return; }
    const dobtn = t.closest('[data-do]') as HTMLElement; if (dobtn) { this.doAction(dobtn.dataset.do!); return; }
    if (t.id === 'btnRename') this.renameDialog();
  }
  panelInput(e: Event) {
    const t = e.target as HTMLInputElement; const g = this.g;
    if (t.id === 'zoneVis') { this.sc().setZonesVisible(t.checked); return; }
    if (t.id === 'importFile') { const f = t.files?.[0]; if (f) this.A.importFile(f); t.value = ''; return; }
    const set = t.dataset.set; if (!set) return;
    if (set === 'quality') g.settings.quality = t.value as any; else (g.settings as any)[set] = t.checked;
    sfx.sound = g.settings.sound; sfx.music = g.settings.music; g.needSave = true;
  }
  doAction(a: string) {
    const A = this.A;
    if (a === 'save') A.save('manual', true); else if (a === 'export') A.exportSave(); else if (a === 'import') document.getElementById('importFile')!.click();
    else if (a === 'backup') A.backup(); else if (a === 'restore') this.confirm('Восстановить резервную копию?', 'Текущий город будет заменён сохранённой копией. Продолжить?', 'Восстановить', () => A.restoreBackup());
    else if (a === 'help') this.helpModal(); else if (a === 'tutorial') { this.g.tutorial = 0; this.setTutorial(0); this.closePanel(); }
    else if (a === 'newgame') this.newGameDialog();
  }
  closePanelIfSmall() { if (window.innerWidth < 900 || true) this.closePanel(); }

  // =========================================================== верхняя панель
  tick() {
    const g = this.g, c = g.calcCache; if (!c) return;
    this.dispMoney += (g.money - this.dispMoney) * 0.25; if (Math.abs(g.money - this.dispMoney) < 1) this.dispMoney = g.money;
    $('#statMoney').textContent = fmt(this.dispMoney);
    this.updateTop();
    this.drawMinimap();
    if (this.dirtyPanel && this.panel && !(this.panel === 'build' || this.panel === 'deco' || this.panel === 'roads')) { this.dirtyPanel = false; this.renderPanel(); }
    this.tutCheck();
  }
  slowTick() {
    if (this.panel && ['people', 'econ', 'quests', 'events', 'map'].includes(this.panel) && !this.modalOpen) this.renderPanel();
    if (this.panel === 'roads' || this.panel === 'build' || this.panel === 'deco') { this.dirtyPanel = false; this.drawRoadIcons(); }
    this.renderTracker();
  }
  drawRoadIcons() { /* миниатюры дорог */
    document.querySelectorAll<HTMLCanvasElement>('canvas[data-rc]').forEach(cv => { if (cv.dataset.done) return; cv.dataset.done = '1'; import('../art/world').then(m => { cv.getContext('2d')!.drawImage(m.drawRoad(cv.dataset.rc as any, 10, false), 0, 0); }); });
  }
  updateTop(force = false) {
    const g = this.g, c = g.calcCache; if (!c) return; const lv = LEVELS[g.level - 1], pr = g.levelProgress();
    $('#cityName').textContent = g.name; $('#cityLevel').textContent = lv.name; $('#lvNum').textContent = String(g.level);
    $('#lvGoals').textContent = g.level >= 20 && g.finished ? 'Максимум' : `${pr.done}/${pr.total} целей`;
    (document.getElementById('ringFill') as unknown as SVGElement).style.strokeDashoffset = String(94.2 * (1 - (pr.total ? pr.done / pr.total : 1)));
    $('#statPop').textContent = fmt(g.pop); const net = c.net; const si = $('#statInc'); si.textContent = (net >= 0 ? '+' : '') + fmt(net); si.className = net >= 0 ? 'gr' : 'rd';
    $('#statHappyV').textContent = c.happy + '%'; const hi = c.happy >= 75 ? 'smile' : c.happy >= 55 ? 'flat' : 'sad'; const key = hi + (g.tod > 0.25 && g.tod < 0.75 ? 'd' : 'n') + g.season;
    if (key !== this.lastTop || force) { this.lastTop = key; $('#happyIc').innerHTML = ICON[hi]; $('#todIc').innerHTML = g.tod > 0.22 && g.tod < 0.78 ? ICON.sun : ICON.moon; }
    $('#statDay').textContent = 'День ' + (g.dayInt + 1); $('#seasonName').textContent = SEASONS[g.season] + (g.eventActive() ? ' · праздник' : '');
    this.updateSpeed();
  }
  updateSpeed() { document.querySelectorAll('#speedbar button').forEach(b => { const s = +(b as HTMLElement).dataset.speed!; b.classList.toggle('on', s === 0 ? this.g.paused : !this.g.paused && this.g.speed === s); }); }
  renderTracker() {
    const g = this.g; const main = MAIN_BY_LEVEL(g.level).filter(q => !g.questsDone.has(q.id)); const rest = [...g.activeQuests('req'), ...g.activeQuests('side')];
    const list = [...main.slice(0, 3), ...rest.slice(0, Math.max(0, 4 - Math.min(3, main.length)))].slice(0, 4);
    const html = list.map(q => { const p = g.questProgress(q.id); return `<div class="tq ${q.kind}" data-q="${q.id}"><b>${q.title}</b><div class="pbar s"><div style="width:${(p.v / p.n) * 100}%"></div><span>${fmt(p.v)}/${fmt(p.n)}</span></div></div>`; }).join('');
    const el = $('#tracker'); const full = `<div class="th">${ICON.quest}<span>Цели</span></div>${html || '<div class="tq"><b>Все цели выполнены!</b></div>'}`; if (el.innerHTML !== full) el.innerHTML = full; el.onclick = () => { this.questTab = 'main'; this.openPanel('quests'); };
  }
  refreshAfford() {
    document.querySelectorAll<HTMLElement>('#panelBody [data-card]').forEach(c => { const cost = +c.dataset.cost!, free = +c.dataset.free!; c.classList.toggle('cant', !free && !c.classList.contains('locked') && this.g.money < cost); });
  }
  drawMinimap() {
    const cv = $<HTMLCanvasElement>('#minimap'), x = cv.getContext('2d')!, g = this.g, S = 2; if (!(this as any).mmBase) this.makeMinimapBase();
    if (this.mmT++ % 2 === 0) x.drawImage((this as any).mmBase, 0, 0);
    else return;
    g.regions.forEach(() => 0); for (let r = 0; r < 16; r++) if (!g.regions.has(r)) { x.fillStyle = 'rgba(30,50,40,0.55)'; x.fillRect((r % 4) * REGION * S, Math.floor(r / 4) * REGION * S, REGION * S, REGION * S); }
    g.roads.forEach((t, i) => { x.fillStyle = t === 'rail' ? '#6a5a4a' : t.startsWith('bridge') ? '#c8a878' : '#f4ecd0'; x.fillRect((i % MAP_W) * S, Math.floor(i / MAP_W) * S, S, S); });
    g.buildings.forEach(b => { const d = BMAP[b.id]; x.fillStyle = d.cat === 'res' ? '#e07a5f' : d.cat === 'com' ? '#4a90d9' : d.cat === 'dec' ? '#4a9a4a' : d.cat === 'pub' ? '#9a5ad0' : '#d9a441'; x.fillRect(b.x * S, b.y * S, d.w * S, d.h * S); });
    const v = this.sc().viewRect(); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.strokeRect(v.x * S, v.y * S, v.w * S, v.h * S);
  }
  mmT = 0;
  makeMinimapBase() {
    const g = this.g, c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d')!;
    for (let y = 0; y < MAP_H; y++) for (let xx = 0; xx < MAP_W; xx++) { const k = g.world.kind[idx(xx, y)]; x.fillStyle = k === 1 ? '#6fc0dc' : k === 2 ? '#e8d8a8' : '#a3d487'; x.fillRect(xx * 2, y * 2, 2, 2); }
    (this as any).mmBase = c;
  }

  // =========================================================== строительство: панели режимов
  renderModeBar() {
    const bar = $('#modebar'), m = this.mode; if (m.k === 'idle') { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden'); let title = '', btns = '', extra = '';
    if (m.k === 'build' || m.k === 'move') { const d = BMAP[m.k === 'build' ? m.id : this.g.buildings.get(m.uid)!.id]; title = (m.k === 'move' ? 'Перемещение: ' : 'Строим: ') + d.name; if (d.rot) btns += `<button data-mb="rot" title="Повернуть (R)">${ICON.rotate}<span>Повернуть</span></button>`; btns += `<button data-mb="ok" class="ok">${ICON.check}<span>${m.k === 'move' ? 'Поставить' : 'Построить'}</span></button>`; extra = `<span id="mbStatus"></span>`; }
    else if (m.k === 'road') { const r = RMAP[m.type]; title = r.name; btns = `<button data-mb="ok" class="ok">${ICON.check}<span>Готово</span></button>`; extra = `<span id="mbStatus">${r.bridge ? 'Проведите линию с берега на берег' : 'Проведите мышью по карте'}</span>`; }
    else if (m.k === 'demolish') { title = 'Снос'; extra = '<span id="mbStatus">Нажмите на здание, дерево или проведите по дороге</span>'; }
    else if (m.k === 'zone') { title = m.zone ? 'Зона: ' + ZONES.find(z => z.id === m.zone)!.name : 'Стирание зон'; extra = '<span id="mbStatus">Рисуйте мышью по карте</span>'; }
    bar.innerHTML = `<div class="mbt"><b>${title}</b>${extra}</div><div class="mbb">${btns}<button data-mb="cancel" class="no">${ICON.close}<span>Отмена</span></button></div>`;
    this.updateModeStatus();
  }
  updateModeStatus() {
    const el = document.getElementById('mbStatus'); if (!el) return; const m = this.mode;
    if (m.k === 'build' || m.k === 'move') { const gi = this.ghostInfo; if (!gi) return; const d = gi.def; const free = m.k === 'build' && (this.g.inventory[d.id] || 0) > 0; el.className = gi.ok ? 'ok' : 'bad'; el.innerHTML = gi.ok ? (m.k === 'move' ? 'Можно ставить' : free ? 'Бесплатно (подарок)' : `${coin}${fmt(d.cost)}`) : gi.reason; }
    else if (m.k === 'road') { const ri = this.roadInfo; if (ri) { el.className = ri.bad ? 'bad' : ri.enough ? 'ok' : 'bad'; el.innerHTML = `${ri.n} клеток · ${coin}${fmt(ri.cost)}${ri.enough ? '' : ' — не хватает монет'}`; } }
  }

  // =========================================================== карточка здания
  closeInfo() { this.selUid = 0; $('#infocard').classList.add('hidden'); }
  renderInfo() {
    const el = $('#infocard'), g = this.g; const b = g.buildings.get(this.selUid); if (!b) { el.classList.add('hidden'); return; }
    const d = BMAP[b.id], c = g.calcCache, p = c.perB.get(b.uid); el.classList.remove('hidden');
    const canUp = g.canUpgrade(b), upCost = g.upgradeCost(b), freeUp = g.upgradeTokens > 0;
    const next = canUp ? `Уровень ${b.lvl + 1}: доход ×${(MULT_INC[b.lvl + 1] / MULT_INC[b.lvl]).toFixed(1)}${d.residents ? `, жителей ×${(MULT_RES[b.lvl + 1] / MULT_RES[b.lvl]).toFixed(1)}` : ''}, уют ×${(MULT_APP[b.lvl + 1] / MULT_APP[b.lvl]).toFixed(1)}, новый облик` : '';
    el.innerHTML = `<div class="ic-top"><img src="${this.thumb(b.id, b.lvl)}" alt=""><div><h3>${d.name}</h3><div class="stars">${Array.from({ length: d.maxLvl || 1 }, (_, i) => `<i class="${i < b.lvl ? 'on' : ''}">${ICON.star}</i>`).join('')}</div><p>${d.desc}</p></div><button class="x" data-ic="close">${ICON.close}</button></div>
      <div class="ic-stats">${p?.res ? `<div><small>Жителей</small><b>${p.res}</b></div>` : ''}${p?.jobs ? `<div><small>Рабочих мест</small><b>${p.jobs}</b></div>` : ''}<div><small>Доход/день</small><b class="gr">+${fmt(p?.inc || 0)}</b></div><div><small>Расход/день</small><b class="rd">−${fmt(p?.exp || 0)}</b></div>${d.tourists ? `<div><small>Туристы</small><b>${Math.round(d.tourists * MULT_APP[b.lvl])}</b></div>` : ''}</div>
      ${p && !p.conn ? `<div class="warnline">${ICON.info} Рядом нет дороги — эффективность 50%. Проложите дорогу к зданию.</div>` : d.id === 'townhall' ? '' : ''}
      ${next ? `<p class="hint">${next}</p>` : ''}
      <div class="ic-btns">${canUp ? `<button data-ic="up" class="up">${ICON.up}<span>Улучшить</span><em>${freeUp ? 'бесплатно' : coin + fmt(upCost)}</em></button>` : ''}<button data-ic="move">${ICON.move}<span>Переместить</span></button>${d.rot ? `<button data-ic="flip">${ICON.rotate}<span>Повернуть</span></button>` : ''}<button data-ic="del" class="no">${ICON.trash}<span>Снести</span><em>+${fmt(g.refund(b))}</em></button></div>`;
  }
  infoClick(e: MouseEvent) {
    const b = (e.target as HTMLElement).closest('[data-ic]') as HTMLElement; if (!b) return; const a = b.dataset.ic, g = this.g, s = this.sc(), uid = this.selUid;
    if (a === 'close') { s.select(0); this.closeInfo(); }
    else if (a === 'up') { if (g.upgrade(uid)) { sfx.play('quest'); this.renderInfo(); } else sfx.play('error'); }
    else if (a === 'move') { const bl = g.buildings.get(uid)!; s.setMode({ k: 'move', uid, flip: bl.flip }); this.closeInfo(); }
    else if (a === 'flip') { const bl = g.buildings.get(uid)!; bl.flip = !bl.flip; s.refreshBuilding(uid); g.needSave = true; }
    else if (a === 'del') this.demolishDialog(uid);
  }

  // =========================================================== всплывающие элементы
  toast(msg: string, kind = 'info') {
    const box = $('#toasts'), t = document.createElement('div'); t.className = 'toast ' + kind; t.innerHTML = esc(msg); box.appendChild(t);
    while (box.children.length > 3) box.firstChild!.remove(); setTimeout(() => t.classList.add('out'), 4200); setTimeout(() => t.remove(), 4800);
  }
  incomeBanner(inc: number, exp: number) {
    const b = $('#banner'); b.innerHTML = `<div class="bn">${coin}<div><b>+${fmt(inc)} монет — ежедневный доход города</b><small>Расходы на содержание: −${fmt(exp)} · чистая прибыль ${inc - exp >= 0 ? '+' : ''}${fmt(inc - exp)}</small></div></div>`;
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); clearTimeout((this as any).bt); (this as any).bt = setTimeout(() => b.classList.remove('show'), 3600);
  }
  questDone(q: Quest, lines: string[]) {
    sfx.play('quest'); this.dot('quests'); this.dirtyPanel = true;
    this.toast(`Задание выполнено: «${q.title}» · ${lines.join(' · ')}`, 'good');
    if (q.kind === 'req' && q.char) this.bubble(q.char, q.thanks || 'Спасибо!', 'Жители благодарят вас');
    this.renderTracker();
  }
  bubble(charId: string, text: string, title: string) {
    const ch = CMAP[charId], box = $('#bubble'), el = document.createElement('div'); el.className = 'bub';
    el.innerHTML = `<canvas width="56" height="56"></canvas><div><small>${title}</small><b>${ch.name}</b><p>${esc(text)}</p></div>`; el.querySelector('canvas')!.getContext('2d')!.drawImage(drawPortrait(ch, 56), 0, 0); box.appendChild(el);
    setTimeout(() => el.classList.add('out'), 8000); setTimeout(() => el.remove(), 8600); el.onclick = () => el.remove();
  }
  requestPopup(q: Quest, first: boolean) {
    const ch = CMAP[q.char!]; this.dot('quests');
    if (first && this.g.tutorial >= 99 && this.g.level > 1) this.charDialog(q.char!, q.id, true);
    else if (first) this.bubble(q.char!, ch.hello, 'Новый житель');
    else this.bubble(q.char!, q.desc, 'Просьба мэру');
    sfx.play('quest');
  }

  // =========================================================== модальные окна
  modal(html: string, cls = '', closable = true): HTMLElement {
    const layer = $('#modalLayer'); const open = () => {
      this.modalOpen = true; layer.classList.remove('hidden'); layer.innerHTML = `<div class="modalbg"></div><div class="modal ${cls}">${closable ? `<button class="x" data-close>${ICON.close}</button>` : ''}${html}</div>`;
      layer.querySelector('[data-close]')?.addEventListener('click', () => this.closeModal()); if (closable) layer.querySelector('.modalbg')!.addEventListener('click', () => this.closeModal());
    };
    if (this.modalOpen) { this.modalQ.push(open); return layer; }
    open(); return layer;
  }
  closeModal() { const layer = $('#modalLayer'); layer.classList.add('hidden'); layer.innerHTML = ''; this.modalOpen = false; const n = this.modalQ.shift(); if (n) setTimeout(n, 250); }
  confirm(title: string, text: string, okLabel: string, onOk: () => void, danger = false) {
    const l = this.modal(`<h2>${title}</h2><p>${text}</p><div class="mbtns"><button class="big" data-x="no">Отмена</button><button class="big ${danger ? 'danger' : 'ok'}" data-x="ok">${okLabel}</button></div>`);
    l.onclick = e => { const b = (e.target as HTMLElement).closest('[data-x]') as HTMLElement; if (!b) return; this.closeModal(); if (b.dataset.x === 'ok') onOk(); };
  }
  demolishDialog(uid: number) {
    const g = this.g, b = g.buildings.get(uid); if (!b) return; const d = BMAP[b.id];
    if (d.cat === 'dec') { g.remove(uid); return; }
    this.confirm(`Снести «${d.name}»?`, `Здание будет разобрано, а вы получите обратно <b>${fmt(g.refund(b))} монет</b> (половина стоимости). Улучшения тоже учитываются.`, 'Снести', () => { g.remove(uid); this.closeInfo(); this.sc().select(0); }, true);
  }
  buyRegionDialog(r: number) {
    const g = this.g; if (g.regions.has(r)) return;
    if (!g.canBuyRegion(r)) { this.toast('Сначала купите соседний с этим участок', 'warn'); return; }
    const free = g.landTokens > 0, cost = g.regionCost();
    this.confirm('Купить участок земли?', free ? 'У вас есть подарочная земля — участок достанется бесплатно.' : `Новая территория 16×16 клеток за <b>${fmt(cost)} монет</b>. На ней можно строить дома, парки и дороги.`, 'Купить', () => { if (g.buyRegion(r)) sfx.play('quest'); });
  }
  renameDialog() {
    const l = this.modal(`<h2>Название города</h2><input id="nameIn" maxlength="28" value="${esc(this.g.name)}"><div class="mbtns"><button class="big ok" data-x="ok">Сохранить</button></div>`);
    const inp = l.querySelector('#nameIn') as HTMLInputElement; setTimeout(() => { inp.focus(); inp.select(); }, 50);
    const done = () => { this.g.renameCity(inp.value); this.closeModal(); this.updateTop(true); }; l.querySelector('[data-x]')!.addEventListener('click', done); inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(); });
  }
  newGameDialog() {
    this.confirm('Начать новую игру?', 'Весь текущий прогресс будет <b>стёрт навсегда</b>. Перед этим можно сделать резервную копию или экспортировать сохранение в файл (раздел «Меню и настройки»). Вы уверены?', 'Да, начать заново', () => this.A.newGame(), true);
  }
  helpModal() {
    this.modal(`<h2>Как играть</h2><div class="help"><div><b>Камера</b><p>Перетаскивайте карту левой кнопкой мыши (или правой/средней при строительстве), колёсико — масштаб, WASD/стрелки — движение. На телефоне: двигайте пальцем, щипок — масштаб. Миникарта справа внизу — нажмите, чтобы перейти.</p></div>
      <div><b>Строительство</b><p>«Строительство» → выберите здание → щёлкайте по карте. Зелёная подсветка — можно ставить. R — повернуть, Esc — выйти. Нажмите на здание, чтобы улучшить, переместить или снести.</p></div>
      <div><b>Дороги</b><p>«Дороги» → тип → проведите мышью. Здание без дороги рядом даёт вдвое меньше дохода. Через реку стройте мосты.</p></div>
      <div><b>Деньги</b><p>Налоги и прибыль приходят в казну <b>автоматически</b> каждый игровой день. Собирать ничего не нужно. Время можно ставить на паузу и ускорять (×2, ×3).</p></div>
      <div><b>Жители</b><p>Дома дают места, жители заселяются сами. Им нужны работа, магазины, школы, парки, уют. «Население» подскажет, чего не хватает.</p></div>
      <div><b>Уровни и задания</b><p>Выполняйте цели уровня — город растёт, получает подарки и новые здания. Награды зачисляются сами. Дополнительные задания и просьбы жителей — для бонусов.</p></div>
      <div><b>Сохранение</b><p>Игра сохраняется автоматически в вашем браузере. Для переноса на другое устройство — экспорт и импорт файла в «Меню и настройки».</p></div></div><div class="mbtns"><button class="big ok" data-x="ok">Понятно</button></div>`, 'wide').querySelector('[data-x]')!.addEventListener('click', () => this.closeModal());
  }
  charDialog(id: string, qid?: string, intro = false) {
    const ch = CMAP[id], g = this.g; const q = qid ? QMAP[qid] : g.activeQuests('req').find(r => r.char === id); this.g.charsMet.add(id);
    const react = g.pop > 1000 ? 'Какой огромный город! Я им горжусь.' : g.pop > 300 ? 'Город растёт — это здорово.' : 'Пока у нас уютно и тихо.';
    const l = this.modal(`<div class="chdlg"><canvas width="110" height="110"></canvas><div><small>${ch.job}</small><h2>${ch.name}</h2><em>${ch.trait}</em></div></div><p class="say">«${intro ? ch.hello : q && !g.questsDone.has(q.id) ? q.desc : react}»</p><p class="bio">${ch.bio}</p>${q && !g.questsDone.has(q.id) ? `<div class="reqbox"><b>Просьба:</b> ${q.title}<br><small>Награда: ${coin}${fmt(q.coins)} ${(q.gifts || []).map(x => (x.t === 'item' ? ' · ' + BMAP[x.id].name : '')).join('')}</small></div>` : ''}<div class="mbtns"><button class="big ok" data-x="ok">Хорошо, помогу!</button></div>`, 'char');
    l.querySelector('canvas')!.getContext('2d')!.drawImage(drawPortrait(ch, 110), 0, 0); l.querySelector('[data-x]')!.addEventListener('click', () => this.closeModal());
  }

  // =========================================================== повышение уровня
  levelUpModal(lv: number, def: any, lines: string[], unlocked: string[], choice: boolean) {
    sfx.play('levelup'); this.confetti();
    const nb = unlocked.map(id => `<div class="nb"><img src="${this.thumb(id)}" alt=""><span>${BMAP[id].name}</span></div>`).join('');
    const l = this.modal(`<div class="lvlup"><div class="giftbox"><div class="lid"></div><div class="box"></div><div class="glowring"></div></div><small>ПОЗДРАВЛЯЕМ!</small><h1>Ваш город достиг нового уровня!</h1><h2>Уровень ${lv}: ${def.name}</h2><p>${def.blurb}</p>
      <div class="gifts big"><b>${ICON.gift} Подарки городу:</b><ul>${lines.map((x, i) => `<li style="animation-delay:${0.4 + i * 0.18}s">${x}</li>`).join('')}</ul></div>
      ${unlocked.length ? `<div class="newb"><b>Открыто новое:</b><div>${nb}</div></div>` : ''}
      <div class="mbtns"><button class="big ok" data-x="ok">${choice ? 'Выбрать подарок' : 'Продолжить'}</button></div></div>`, 'lvl', false);
    l.querySelector('[data-x]')!.addEventListener('click', () => { this.closeModal(); if (choice) this.choiceModal(lv, def); });
    this.dot('build'); this.dirtyPanel = true; this.renderTracker();
  }
  choiceModal(lv: number, def: any) {
    const g = this.g;
    const l = this.modal(`<h2>Выберите подарок</h2><p>Город получает особый подарок — выберите один из трёх вариантов.</p><div class="choices">${def.choice.map((_: any, i: number) => `<button class="choice" data-pick="${i}">${ICON.gift}<b>${def.choiceLabels[i]}</b></button>`).join('')}</div>`, 'wide', false);
    l.onclick = e => { const b = (e.target as HTMLElement).closest('[data-pick]') as HTMLElement; if (!b) return; g.chooseGift(lv, +b.dataset.pick!); this.closeModal(); this.confetti(60); };
  }
  finishedModal() {
    sfx.play('levelup'); this.confetti(220);
    this.modal(`<div class="lvlup"><small>МЕЧТА СБЫЛАСЬ</small><h1>Город будущего построен!</h1><p>Вы прошли все 20 уровней. Продолжайте украшать город, выполняйте задания и наслаждайтесь жизнью мегаполиса.</p><div class="mbtns"><button class="big ok" data-x="ok">Продолжить играть</button></div></div>`, 'lvl').querySelector('[data-x]')!.addEventListener('click', () => this.closeModal());
  }
  confetti(n = 150) {
    const cv = $<HTMLCanvasElement>('#confetti'); cv.width = innerWidth; cv.height = innerHeight; cv.style.display = 'block'; const x = cv.getContext('2d')!;
    const cols = ['#f2c14e', '#e07a5f', '#6fae5a', '#7ab0e0', '#f08aa8', '#fff']; const P = Array.from({ length: n }, () => ({ x: innerWidth / 2 + (Math.random() - 0.5) * 200, y: innerHeight * 0.4, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6, c: cols[Math.floor(Math.random() * cols.length)], w: 6 + Math.random() * 6, h: 3 + Math.random() * 5, rot: Math.random() * 6 }));
    let t = 0; const f = () => { t++; x.clearRect(0, 0, cv.width, cv.height); for (const p of P) { p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.rot += 0.2; x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.fillStyle = p.c; x.globalAlpha = Math.max(0, 1 - t / 190); x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore(); } if (t < 190) requestAnimationFrame(f); else cv.style.display = 'none'; }; f();
  }

  // =========================================================== обучение
  setTutorial(n: number) {
    this.tutStep = n; this.g.tutorial = n; const el = $('#tut');
    if (n >= TUT.length) {
      el.classList.add('hidden'); document.querySelectorAll('.tut-glow').forEach(x => x.classList.remove('tut-glow'));
      if (n === TUT.length) { this.g.tutorial = 99; this.tutStep = 99; this.g.money += 500; this.g.bus.emit('money'); this.toast('Обучение пройдено! Бонус +500 монет', 'good'); sfx.play('levelup'); this.confetti(80); this.g.needSave = true; }
      return;
    }
    const s = TUT[n]; el.classList.remove('hidden'); el.innerHTML = `<div class="tb"><small>Обучение · шаг ${n + 1} из ${TUT.length}</small><p>${s.t}</p><div class="tbtn">${s.next ? '<button class="mini ok" data-tut="next">Дальше</button>' : ''}<button class="mini" data-tut="skip">Пропустить обучение</button></div></div>`;
    this.updateTutHighlight();
  }
  tutCheck() {
    if (this.tutStep >= TUT.length) return; const s = TUT[this.tutStep];
    if (this.tutStep === 0 && this.sc().moved && !this.tutMoved) { this.tutMoved = true; setTimeout(() => this.tutStep === 0 && this.setTutorial(1), 1200); }
    if (s.done && s.done(this.g)) this.setTutorial(this.tutStep + 1);
  }
  tutMoved = false;
  updateTutHighlight() {
    document.querySelectorAll('.tut-glow').forEach(x => x.classList.remove('tut-glow')); if (this.tutStep >= TUT.length) return;
    const s = TUT[this.tutStep]; let sels = s.sel;
    if (this.tutStep === 1 && this.panel !== 'build') sels = ['[data-panel=build]']; else if (this.tutStep === 1 && this.buildCat !== 'res') sels = ['[data-cat=res]']; else if (this.tutStep === 1) sels = ['[data-card=house_small]'];
    if (this.tutStep === 2) sels = this.panel !== 'roads' ? ['[data-panel=roads]'] : ['[data-road=street]'];
    if (this.tutStep === 3) sels = this.panel !== 'build' ? ['[data-panel=build]'] : this.buildCat !== 'com' ? ['[data-cat=com]'] : ['[data-card=bakery]', '[data-card=coffee]'];
    if (this.mode.k !== 'idle' && this.tutStep > 0 && this.tutStep < 4) sels = [];
    sels.forEach(q => document.querySelectorAll(q).forEach(x => x.classList.add('tut-glow')));
  }
}

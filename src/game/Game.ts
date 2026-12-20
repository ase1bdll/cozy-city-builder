import { BMAP, BUILDINGS, RMAP } from '../data/buildings';
import { CHARACTERS, EMAP, EVENTS } from '../data/characters';
import { DAYS_PER_SEASON, MAP_H, MAP_W, REGION, REGIONS_X, REGIONS_Y, SAVE_VERSION, START_MONEY, START_REGIONS, regionPrice, DAY_SECONDS } from '../data/config';
import { LEVELS } from '../data/levels';
import { ACHIEVEMENTS, MAIN_BY_LEVEL, QMAP, QUESTS } from '../data/quests';
import type { BDef, Building, Cond, Reward, RoadType, SaveData, Settings, Stats, Zone } from '../types';
import { generateWorld, WorldData } from './worldgen';

type Fn = (...a: any[]) => void;
export class Bus {
  private m = new Map<string, Fn[]>();
  on(e: string, f: Fn) { (this.m.get(e) || this.m.set(e, []).get(e)!).push(f); return () => this.off(e, f); }
  off(e: string, f: Fn) { const a = this.m.get(e); if (a) this.m.set(e, a.filter(x => x !== f)); }
  emit(e: string, ...a: any[]) { (this.m.get(e) || []).slice().forEach(f => { try { f(...a); } catch (err) { console.error('[bus]', e, err); } }); }
}

export const MULT_RES = [0, 1, 1.4, 1.9], MULT_INC = [0, 1, 1.5, 2.2], MULT_JOB = [0, 1, 1.4, 1.9], MULT_APP = [0, 1, 1.5, 2.2];
export const idx = (x: number, y: number) => y * MAP_W + x;
export const regionOf = (x: number, y: number) => Math.floor(y / REGION) * REGIONS_X + Math.floor(x / REGION);

export interface Calc {
  popCap: number; jobs: number; svc: Record<string, number>; appeal: number; tourists: number; eco: number; happy: number;
  ratios: Record<string, number>; needs: { key: string; text: string; ratio: number }[];
  incomeBy: Record<string, number>; income: number; expense: number; net: number; roadsCount: number; bridges: number;
  counts: Record<string, number>; catCounts: Record<string, number>; types: number; trees: number; decor: number; lamps: number;
  upgrades: number; upgrades3: number; perB: Map<number, { inc: number; exp: number; eff: number; conn: boolean; res: number; jobs: number }>;
  byCat: Record<string, number>; day: number;
}

export const defaultSettings = (): Settings => ({ music: true, sound: true, daynight: true, quality: 'high', speed: 1, autosaveSec: 20 });
export const defaultStats = (): Stats => ({ totalEarned: 0, built: 0, demolished: 0, eventsAttended: 0, daysPlayed: 0 });

export class Game {
  bus = new Bus();
  world!: WorldData;
  occ = new Int32Array(MAP_W * MAP_H);
  roads = new Map<number, RoadType>();
  zones = new Map<number, Zone>();
  buildings = new Map<number, Building>();
  regions = new Set<number>();
  removedTrees = new Set<string>();
  name = 'Уютный город';
  money = START_MONEY; day = 0; level = 1; rep = 0; pop = 0; nextUid = 1;
  inventory: Record<string, number> = {};
  upgradeTokens = 0; incomeBonus = 0; landTokens = 0;
  questsDone = new Set<string>(); achDone = new Set<string>();
  settings = defaultSettings(); stats = defaultStats();
  tutorial = 0; pendingChoices: number[] = [];
  eventLog: { id: string; day: number }[] = []; activeEvent: { id: string; end: number } | null = null; nextEventDay = 7;
  charsMet = new Set<string>(); lastGrant = -99; levelGoalsSeen = 0;
  history: { d: number; i: number; e: number }[] = [];
  speed = 1; paused = false; dirty = true; calcCache!: Calc; lastDayIncome = { income: 0, expense: 0, net: 0 };
  finished = false; announcedReq = new Set<string>(); dayInt = 0; lastBannerDay = -1;
  private calcT = 0; private questT = 0; private saveT = 0; needSave = false; startedAt = Date.now();

  constructor() { this.world = generateWorld(); }

  // ------------------------------------------------------------------ новая игра
  newGame() {
    this.occ.fill(0); this.roads.clear(); this.zones.clear(); this.buildings.clear(); this.regions = new Set(START_REGIONS); this.removedTrees.clear();
    this.name = 'Уютный город'; this.money = START_MONEY; this.day = 0; this.level = 1; this.rep = 0; this.pop = 0; this.nextUid = 1;
    this.inventory = {}; this.upgradeTokens = 0; this.incomeBonus = 0; this.landTokens = 0; this.questsDone = new Set(); this.achDone = new Set();
    this.settings = { ...this.settings, speed: 1 }; this.stats = defaultStats(); this.tutorial = 0; this.pendingChoices = []; this.eventLog = []; this.activeEvent = null; this.nextEventDay = 7;
    this.charsMet = new Set(); this.lastGrant = -99; this.history = []; this.speed = 1; this.paused = false; this.finished = false; this.announcedReq = new Set(); this.dayInt = 0;
    // стартовая ратуша
    this.placeRaw('townhall', 27, 19, false);
    this.dirty = true; this.bus.emit('reset'); this.needSave = true;
  }

  // ------------------------------------------------------------------ сохранение
  toSave(): SaveData {
    const zones: Record<string, string> = {}; this.zones.forEach((z, i) => (zones[i] = z));
    return {
      v: SAVE_VERSION, savedAt: Date.now(), name: this.name, money: Math.round(this.money), day: this.day, level: this.level, rep: this.rep, pop: this.pop,
      buildings: [...this.buildings.values()].map(b => ({ ...b })), roads: [...this.roads.entries()].map(([i, t]) => [i % MAP_W, Math.floor(i / MAP_W), t] as [number, number, RoadType]),
      zones, regions: [...this.regions], questsDone: [...this.questsDone], achDone: [...this.achDone], inventory: { ...this.inventory }, upgrades: this.upgradeTokens,
      incomeBonus: this.incomeBonus, landTokens: this.landTokens, removedTrees: [...this.removedTrees], nextUid: this.nextUid, tutorial: this.tutorial,
      settings: { ...this.settings }, pendingChoices: [...this.pendingChoices], stats: { ...this.stats }, eventLog: this.eventLog.slice(-30), activeEvent: this.activeEvent,
      charsMet: [...this.charsMet], lastGrant: this.lastGrant, levelGoalsSeen: this.levelGoalsSeen, history: this.history.slice(-30),
    };
  }
  fromSave(s: SaveData) {
    this.occ.fill(0); this.roads.clear(); this.zones.clear(); this.buildings.clear();
    this.name = s.name || 'Уютный город'; this.money = s.money; this.day = s.day; this.level = Math.max(1, Math.min(20, s.level)); this.rep = s.rep || 0; this.pop = s.pop || 0;
    this.regions = new Set(s.regions && s.regions.length ? s.regions : START_REGIONS);
    for (const b of s.buildings) { if (!BMAP[b.id]) continue; this.buildings.set(b.uid, { ...b }); this.markOcc(b, b.uid); }
    for (const [x, y, t] of s.roads) if (RMAP[t]) this.roads.set(idx(x, y), t);
    Object.entries(s.zones || {}).forEach(([i, z]) => this.zones.set(+i, z as Zone));
    this.questsDone = new Set(s.questsDone || []); this.achDone = new Set(s.achDone || []); this.inventory = { ...(s.inventory || {}) };
    this.upgradeTokens = s.upgrades || 0; this.incomeBonus = s.incomeBonus || 0; this.landTokens = s.landTokens || 0; this.removedTrees = new Set(s.removedTrees || []);
    this.nextUid = s.nextUid || Math.max(0, ...[...this.buildings.keys()]) + 1; this.tutorial = s.tutorial ?? 99;
    this.settings = { ...defaultSettings(), ...(s.settings || {}) }; this.stats = { ...defaultStats(), ...(s.stats || {}) };
    this.pendingChoices = s.pendingChoices || []; this.eventLog = s.eventLog || []; this.activeEvent = s.activeEvent || null; this.charsMet = new Set(s.charsMet || []);
    this.lastGrant = s.lastGrant ?? -99; this.levelGoalsSeen = s.levelGoalsSeen || 0; this.history = s.history || [];
    this.speed = this.settings.speed || 1; this.paused = false; this.dayInt = Math.floor(this.day); this.nextEventDay = this.dayInt + 5;
    this.announcedReq = new Set(); this.finished = this.level >= 20 && MAIN_BY_LEVEL(20).every(q => this.questsDone.has(q.id));
    this.dirty = true; this.bus.emit('reset');
  }

  // ------------------------------------------------------------------ время
  get season() { return Math.floor(this.day / DAYS_PER_SEASON) % 4; }
  /** фаза суток 0..1 (0 — полночь, .5 — полдень) */
  get tod() { const t = (this.day * 0.5 + 0.3) % 1; return t < 0 ? t + 1 : t; }
  get daylight() { return Math.max(0, Math.min(1, (-Math.cos(this.tod * Math.PI * 2) + 0.15) / 0.7)); }

  update(dt: number) {
    if (this.paused) { this.pump(dt); return; }
    const before = Math.floor(this.day);
    this.day += (dt * this.speed) / DAY_SECONDS;
    this.dayInt = Math.floor(this.day);
    if (this.dayInt > before) for (let d = before + 1; d <= this.dayInt; d++) this.endOfDay(d);
    this.pump(dt);
  }
  private pump(dt: number) {
    this.calcT += dt; this.questT += dt; this.saveT += dt;
    if (this.calcT > 1 || this.dirty) { this.calcT = 0; this.recalc(); }
    if (this.questT > 1.2) { this.questT = 0; this.checkProgress(); }
    if (this.saveT >= this.settings.autosaveSec) { this.saveT = 0; this.bus.emit('autosave', 'periodic'); }
    if (this.needSave) { this.needSave = false; this.bus.emit('autosave', 'event'); }
  }

  // ------------------------------------------------------------------ карта
  markOcc(b: Building, v: number) { const d = BMAP[b.id]; for (let yy = b.y; yy < b.y + d.h; yy++) for (let xx = b.x; xx < b.x + d.w; xx++) this.occ[idx(xx, yy)] = v; }
  terrain(x: number, y: number) { return x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? 1 : this.world.kind[idx(x, y)]; }
  isOwned(x: number, y: number) { return x >= 0 && y >= 0 && x < MAP_W && y < MAP_H && this.regions.has(regionOf(x, y)); }
  roadAt(x: number, y: number) { return this.roads.get(idx(x, y)); }
  bAt(x: number, y: number) { const u = x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? 0 : this.occ[idx(x, y)]; return u ? this.buildings.get(u) : undefined; }
  naturalTree(x: number, y: number) { return this.treeIndex.get(idx(x, y)); }
  private _ti?: Map<number, { x: number; y: number; k: number; s: number }>;
  get treeIndex() { if (!this._ti) { this._ti = new Map(); for (const t of this.world.trees) this._ti.set(idx(t.x, t.y), t); } return this._ti; }
  hasNaturalTree(x: number, y: number) { return !!this.treeIndex.get(idx(x, y)) && !this.removedTrees.has(x + ',' + y); }

  canPlace(def: BDef, x: number, y: number, ignoreUid = 0): { ok: boolean; reason: string } {
    if (x < 0 || y < 0 || x + def.w > MAP_W || y + def.h > MAP_H) return { ok: false, reason: 'За пределами карты' };
    let water = false;
    for (let yy = y; yy < y + def.h; yy++) for (let xx = x; xx < x + def.w; xx++) {
      const i = idx(xx, yy);
      if (!this.regions.has(regionOf(xx, yy))) return { ok: false, reason: 'Эта земля ещё не куплена' };
      if (this.world.kind[i] === 1) return { ok: false, reason: 'Здесь вода — нужен мост' };
      if (this.occ[i] && this.occ[i] !== ignoreUid) return { ok: false, reason: 'Место занято' };
      if (this.roads.has(i)) return { ok: false, reason: 'Здесь проходит дорога' };
      const z = this.zones.get(i);
      if (z && def.zone !== 'any' && z !== def.zone && def.cat !== 'dec') return { ok: false, reason: 'Участок отведён под другую зону' };
    }
    if (def.needWater) {
      for (let yy = y - 1; yy <= y + def.h; yy++) for (let xx = x - 1; xx <= x + def.w; xx++) if (this.terrain(xx, yy) === 1) water = true;
      if (!water) return { ok: false, reason: 'Нужно место у воды' };
    }
    return { ok: true, reason: '' };
  }

  private clearNaturalTrees(def: BDef, x: number, y: number) {
    for (let yy = y; yy < y + def.h; yy++) for (let xx = x; xx < x + def.w; xx++) if (this.hasNaturalTree(xx, yy)) { this.removedTrees.add(xx + ',' + yy); this.bus.emit('treeRemoved', xx, yy); }
  }
  private placeRaw(id: string, x: number, y: number, flip: boolean): Building {
    const def = BMAP[id]; this.clearNaturalTrees(def, x, y);
    const b: Building = { uid: this.nextUid++, id, x, y, lvl: 1, flip, born: this.day };
    this.buildings.set(b.uid, b); this.markOcc(b, b.uid); this.dirty = true; this.bus.emit('buildingAdded', b); return b;
  }
  /** Построить здание (стоимость или бесплатно из инвентаря). */
  place(id: string, x: number, y: number, flip = false): { ok: boolean; reason: string; b?: Building } {
    const def = BMAP[id]; const chk = this.canPlace(def, x, y); if (!chk.ok) return chk;
    const free = (this.inventory[id] || 0) > 0;
    if (!free && this.money < def.cost) return { ok: false, reason: 'Не хватает монет' };
    if (!this.isUnlocked(def) && !free) return { ok: false, reason: `Откроется на уровне ${def.lvl}` };
    if (free) { this.inventory[id]--; if (this.inventory[id] <= 0) delete this.inventory[id]; } else this.money -= def.cost;
    const b = this.placeRaw(id, x, y, flip); this.stats.built++;
    this.bus.emit('money'); this.bus.emit('placed', b, !free); this.needSave = true; this.checkProgress();
    return { ok: true, reason: '', b };
  }
  isUnlocked(def: BDef) { return def.lvl <= this.level; }
  refund(b: Building) { const d = BMAP[b.id]; let v = d.cost; for (let l = 1; l < b.lvl; l++) v += this.upgradeCost(b, l); return Math.round(v * 0.5); }
  remove(uid: number) {
    const b = this.buildings.get(uid); if (!b) return false;
    const r = this.refund(b); this.markOcc(b, 0); this.buildings.delete(uid); this.money += r; this.stats.demolished++;
    this.dirty = true; this.bus.emit('buildingRemoved', b); this.bus.emit('money'); this.bus.emit('refund', r, b); this.needSave = true; return true;
  }
  move(uid: number, x: number, y: number, flip: boolean) {
    const b = this.buildings.get(uid); if (!b) return { ok: false, reason: '' };
    const def = BMAP[b.id]; const chk = this.canPlace(def, x, y, uid); if (!chk.ok) return chk;
    this.markOcc(b, 0); this.clearNaturalTrees(def, x, y); b.x = x; b.y = y; b.flip = flip; this.markOcc(b, uid);
    this.dirty = true; this.bus.emit('buildingMoved', b); this.needSave = true; return { ok: true, reason: '' };
  }
  upgradeCost(b: Building, lvl = b.lvl) { const d = BMAP[b.id]; return Math.round((d.cost * 0.65 * lvl) / 10) * 10; }
  canUpgrade(b: Building) { const d = BMAP[b.id]; return (d.maxLvl || 1) > b.lvl; }
  upgrade(uid: number) {
    const b = this.buildings.get(uid); if (!b || !this.canUpgrade(b)) return false;
    const cost = this.upgradeCost(b);
    if (this.upgradeTokens > 0) this.upgradeTokens--; else if (this.money >= cost) this.money -= cost; else { this.bus.emit('toast', 'Не хватает монет для улучшения', 'warn'); return false; }
    b.lvl++; this.dirty = true; this.bus.emit('buildingUpgraded', b); this.bus.emit('money'); this.needSave = true; this.checkProgress(); return true;
  }

  // ------------------------------------------------------------------ дороги
  canRoad(type: RoadType, x: number, y: number): { ok: boolean; reason: string } {
    if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return { ok: false, reason: 'Вне карты' };
    if (!this.isOwned(x, y)) return { ok: false, reason: 'Земля не куплена' };
    const i = idx(x, y), t = this.world.kind[i], def = RMAP[type];
    if (this.occ[i]) return { ok: false, reason: 'Здание мешает' };
    if (def.bridge && t !== 1) return { ok: false, reason: 'Мосты строятся над водой' };
    if (!def.bridge && t === 1) return { ok: false, reason: 'Над водой нужен мост' };
    return { ok: true, reason: '' };
  }
  /** Построить набор клеток дороги, вернуть кол-во построенных */
  buildRoads(type: RoadType, tiles: [number, number][]): { built: number; cost: number; reason: string } {
    const def = RMAP[type]; let cost = 0; const todo: [number, number][] = []; let reason = '';
    for (const [x, y] of tiles) { const c = this.canRoad(type, x, y); if (!c.ok) { reason = c.reason; continue; } if (this.roads.get(idx(x, y)) === type) continue; todo.push([x, y]); cost += def.cost; }
    if (!todo.length) return { built: 0, cost: 0, reason };
    if (cost > this.money) return { built: 0, cost, reason: 'Не хватает монет' };
    this.money -= cost; for (const [x, y] of todo) { this.clearNaturalTree(x, y); this.roads.set(idx(x, y), type); }
    this.dirty = true; this.bus.emit('roadsChanged', todo); this.bus.emit('money'); this.needSave = true; this.checkProgress();
    return { built: todo.length, cost, reason };
  }
  private clearNaturalTree(x: number, y: number) { if (this.hasNaturalTree(x, y)) { this.removedTrees.add(x + ',' + y); this.bus.emit('treeRemoved', x, y); } }
  removeRoad(x: number, y: number) {
    const i = idx(x, y), t = this.roads.get(i); if (!t) return false;
    this.roads.delete(i); this.money += Math.round(RMAP[t].cost * 0.5); this.dirty = true; this.bus.emit('roadsChanged', [[x, y]]); this.bus.emit('money'); this.needSave = true; return true;
  }
  paintZone(x: number, y: number, z: Zone | null) {
    if (!this.isOwned(x, y) || this.world.kind[idx(x, y)] === 1) return;
    const i = idx(x, y); if (z) this.zones.set(i, z); else this.zones.delete(i); this.bus.emit('zonesChanged', x, y); this.needSave = true;
  }

  // ------------------------------------------------------------------ территория
  regionNeighbors(r: number) { const rx = r % REGIONS_X, ry = Math.floor(r / REGIONS_X), o: number[] = []; if (rx > 0) o.push(r - 1); if (rx < REGIONS_X - 1) o.push(r + 1); if (ry > 0) o.push(r - REGIONS_X); if (ry < REGIONS_Y - 1) o.push(r + REGIONS_X); return o; }
  canBuyRegion(r: number) { return !this.regions.has(r) && this.regionNeighbors(r).some(n => this.regions.has(n)); }
  regionCost() { return regionPrice(this.regions.size - START_REGIONS.length); }
  buyRegion(r: number) {
    if (!this.canBuyRegion(r)) return false;
    if (this.landTokens > 0) this.landTokens--; else { const c = this.regionCost(); if (this.money < c) { this.bus.emit('toast', 'Не хватает монет для покупки участка', 'warn'); return false; } this.money -= c; }
    this.regions.add(r); this.bus.emit('regionBought', r); this.bus.emit('money'); this.bus.emit('toast', 'Новая территория доступна', 'good'); this.needSave = true; this.checkProgress(); return true;
  }
  /** подарочная земля — разблокировка автоматически */
  private grantLand(): boolean {
    const cands: number[] = []; for (let r = 0; r < REGIONS_X * REGIONS_Y; r++) if (this.canBuyRegion(r)) cands.push(r);
    if (!cands.length) return false;
    const sc = (r: number) => { const cx = (r % REGIONS_X) * REGION + 8, cy = Math.floor(r / REGIONS_X) * REGION + 8; let land = 0; for (let y = cy - 8; y < cy + 8; y++) for (let x = cx - 8; x < cx + 8; x++) if (this.terrain(x, y) !== 1) land++; return land - Math.hypot(cx - 32, cy - 24) * 2; };
    cands.sort((a, b) => sc(b) - sc(a)); this.regions.add(cands[0]); this.bus.emit('regionBought', cands[0]); this.bus.emit('toast', 'Новая территория доступна', 'good'); return true;
  }

  // ------------------------------------------------------------------ расчёты
  eventActive() { return this.activeEvent ? EMAP[this.activeEvent.id] : null; }
  recalc(): Calc {
    this.dirty = false;
    const c: Calc = {
      popCap: 0, jobs: 0, svc: {}, appeal: 0, tourists: 0, eco: 0, happy: 100, ratios: {}, needs: [], incomeBy: { tax: 0, commerce: 0, business: 0, tourism: 0, transport: 0, other: 0 },
      income: 0, expense: 0, net: 0, roadsCount: 0, bridges: 0, counts: {}, catCounts: {}, types: 0, trees: 0, decor: 0, lamps: 0, upgrades: 0, upgrades3: 0, perB: new Map(), byCat: {}, day: this.dayInt,
    };
    const ev = this.eventActive();
    // дороги
    this.roads.forEach(t => { c.roadsCount++; if (RMAP[t].bridge) c.bridges++; });
    const connected = (b: Building) => {
      const d = BMAP[b.id];
      for (let yy = b.y - 1; yy <= b.y + d.h; yy++) for (let xx = b.x - 1; xx <= b.x + d.w; xx++) { const t = this.roads.get(idx(xx, yy)); if (t && t !== 'rail') return true; }
      return false;
    };
    const types = new Set<string>();
    const tmp: { b: Building; d: BDef; conn: boolean; eff: number }[] = [];
    this.buildings.forEach(b => {
      const d = BMAP[b.id]; types.add(b.id);
      c.counts[b.id] = (c.counts[b.id] || 0) + 1; c.catCounts[d.cat] = (c.catCounts[d.cat] || 0) + 1;
      if (b.lvl >= 2) c.upgrades++; if (b.lvl >= 3 || (d.maxLvl && b.lvl >= d.maxLvl && d.maxLvl > 1)) c.upgrades3++;
      if (d.cat === 'dec') { c.decor++; if (b.id.startsWith('tree_') || b.id === 'bush') c.trees++; if (b.id === 'lamp') c.lamps++; }
      const conn = d.cat === 'dec' || connected(b); const eff = conn ? 1 : 0.5;
      tmp.push({ b, d, conn, eff });
    });
    c.types = types.size;
    // природные деревья как часть эко-показателя
    let natTrees = 0; for (const t of this.world.trees) if (!this.removedTrees.has(t.x + ',' + t.y) && this.regions.has(regionOf(t.x, t.y))) natTrees++;
    for (const { b, d, eff } of tmp) {
      const l = b.lvl;
      if (d.residents) c.popCap += d.residents * MULT_RES[l] * eff;
      if (d.jobs) c.jobs += d.jobs * MULT_JOB[l] * eff;
      c.appeal += (d.appeal || 0) * MULT_APP[l];
      c.tourists += (d.tourists || 0) * MULT_APP[l] * eff;
      if (d.svc) for (const [k, v] of Object.entries(d.svc)) c.svc[k] = (c.svc[k] || 0) + v! * (k === 'green' && d.cat === 'dec' ? 1 : MULT_APP[l]) * (d.cat === 'dec' ? 1 : eff);
    }
    const pop = this.pop;
    if (ev) c.tourists += ev.visitors;
    // коэффициенты удовлетворённости
    const R = c.ratios; const cl = (v: number) => Math.max(0, Math.min(1, v));
    const need = (key: string, text: string, ratio: number, active: boolean) => { R[key] = active ? cl(ratio) : 1; if (active && ratio < 0.85) c.needs.push({ key, text, ratio: cl(ratio) }); };
    const green = (c.svc.green || 0) + natTrees * 0.02;
    need('jobs', 'Жителям нужны рабочие места', c.jobs / Math.max(1, pop * 0.5), pop >= 20);
    need('shops', 'Жителям не хватает магазинов и кафе', (c.svc.shop || 0) / Math.max(1, pop * 0.8), pop >= 15);
    need('edu', 'Нужны детский сад и школы', (c.svc.edu || 0) / Math.max(1, pop * 0.16), pop >= 60);
    need('health', 'Нужна поликлиника или аптека', (c.svc.health || 0) / Math.max(1, pop * 0.5), pop >= 90);
    need('green', 'Не хватает парков и деревьев', green / (3 + pop * 0.05), pop >= 30);
    need('police', 'Нужен полицейский участок', (c.svc.police || 0) / Math.max(1, pop * 1.2), pop >= 150);
    need('fire', 'Нужна пожарная станция', (c.svc.fire || 0) / Math.max(1, pop * 1.5), pop >= 250);
    need('power', 'Не хватает электроэнергии', (c.svc.power || 0) / Math.max(1, pop * 1.1), pop >= 120);
    need('water', 'Не хватает чистой воды', (c.svc.water || 0) / Math.max(1, pop * 1.1), pop >= 120);
    need('transit', 'Нужны остановки и транспорт', (c.svc.transit || 0) / Math.max(1, pop * 0.35), pop >= 200);
    need('comfort', 'Городу не хватает уюта: клумб, фонарей, скамеек', c.appeal / (4 + pop * 0.04), pop >= 25);
    const w = { jobs: 0.14, shops: 0.14, edu: 0.1, health: 0.1, green: 0.12, police: 0.05, fire: 0.05, power: 0.06, water: 0.06, transit: 0.06, comfort: 0.12 };
    let h = 0; for (const [k, v] of Object.entries(w)) h += (R[k] ?? 1) * v;
    c.happy = Math.round(45 + 55 * h);
    c.needs.sort((a, b) => a.ratio - b.ratio);
    // экология
    const ind = tmp.filter(t => t.d.zone === 'ind' && t.d.cat !== 'inf' || t.d.id === 'power').length;
    c.eco = Math.round(Math.max(0, Math.min(100, 30 + Math.min(40, (green / (3 + pop * 0.04)) * 20) + Math.min(15, ((c.svc.waste || 0) / Math.max(1, pop * 0.9)) * 15) + (pop < 120 ? 10 : 10 * Math.min(1, (c.svc.water || 0) / Math.max(1, pop * 1.1))) - ind * 1.5)));
    // доходы
    const happyK = 0.8 + 0.4 * ((c.happy - 45) / 55);
    const bonus = 1 + this.incomeBonus / 100;
    const evMult = ev ? ev.mult : 1;
    const demand = (pop + c.tourists * 3) / Math.max(1, c.svc.shop || 1);
    const comK = demand >= 1 ? Math.min(1.25, 1 + (demand - 1) * 0.1) : 0.35 + 0.65 * demand;
    const occ = c.popCap > 0 ? Math.min(1, pop / c.popCap) : 0;
    c.incomeBy.tax = pop * 6 * happyK * bonus;
    let upkeep = 0;
    for (const { b, d, conn, eff } of tmp) {
      const l = b.lvl; let inc = 0;
      if (d.income) {
        const base = d.income * MULT_INC[l] * eff * bonus;
        switch (d.ikind) {
          case 'commerce': inc = base * comK * evMult; break;
          case 'tourism': inc = base * (0.7 + 0.3 * Math.min(1, (c.tourists + pop * 0.1) / 40)) * happyK * evMult; break;
          case 'business': inc = base * (0.5 + 0.5 * Math.min(1, pop / Math.max(1, c.jobs * 0.9))); break;
          default: inc = base;
        }
        if (d.zone !== 'any' && this.zones.get(idx(b.x, b.y)) === d.zone) inc *= 1.1;
        c.incomeBy[d.ikind || 'other'] += inc;
      }
      const exp = (d.upkeep || 0) * (1 + 0.3 * (l - 1)); upkeep += exp;
      c.byCat[d.cat] = (c.byCat[d.cat] || 0) + inc;
      c.perB.set(b.uid, { inc, exp, eff, conn, res: d.residents ? Math.round(d.residents * MULT_RES[l] * eff * occ) : 0, jobs: d.jobs ? Math.round(d.jobs * MULT_JOB[l] * eff) : 0 });
    }
    c.byCat.res = (c.byCat.res || 0) + c.incomeBy.tax;
    const roadUp = c.roadsCount * 0.25; c.expense = Math.round(upkeep + roadUp);
    c.income = Math.round(Object.values(c.incomeBy).reduce((a, b) => a + b, 0)); c.net = c.income - c.expense;
    this.calcCache = c; return c;
  }
  get stats_() { return this.calcCache || this.recalc(); }

  // ------------------------------------------------------------------ конец дня
  private endOfDay(d: number) {
    const c = this.recalc();
    // население
    const target = c.popCap * (0.5 + 0.5 * ((c.happy - 45) / 55));
    if (this.pop < target) this.pop = Math.min(Math.round(target), this.pop + Math.max(2, Math.round((target - this.pop) * 0.16)));
    else if (this.pop > target) this.pop = Math.max(Math.floor(target), this.pop - Math.max(1, Math.round((this.pop - target) * 0.1)));
    this.dirty = true; const c2 = this.recalc();
    let income = c2.income, expense = c2.expense;
    if (this.money + income - expense < 0) expense = Math.max(0, this.money + income);
    this.money += income - expense; this.stats.totalEarned += income; this.stats.daysPlayed++;
    this.lastDayIncome = { income, expense, net: income - expense };
    this.history.push({ d, i: income, e: expense }); if (this.history.length > 30) this.history.shift();
    if (this.buildings.size > 1 || this.roads.size > 0) this.bus.emit('dayIncome', income, expense, d);
    this.bus.emit('money'); this.bus.emit('day', d);
    // спасательная субсидия
    if (this.money < 160 && c2.net < 80 && d - this.lastGrant >= 4) {
      this.lastGrant = d; this.money += 1500; this.bus.emit('toast', 'Администрация выделила городу грант +1 500 монет', 'good'); this.bus.emit('money');
    }
    this.eventTick(d);
    if (d % 5 === 0 && c2.needs.length && this.pop > 20) this.bus.emit('hint', c2.needs[0].text);
    this.needSave = true; this.checkProgress();
  }
  private eventTick(d: number) {
    const ae = this.activeEvent;
    if (ae && d >= ae.end) {
      const e = EMAP[ae.id]; const reward = e.reward + Math.round(this.pop * 0.5);
      this.money += reward; this.stats.eventsAttended++; this.eventLog.push({ id: ae.id, day: d }); this.activeEvent = null;
      this.bus.emit('eventEnd', e, reward); this.bus.emit('money'); this.nextEventDay = d + 8 + Math.floor(Math.random() * 6);
    } else if (!ae && d >= this.nextEventDay && this.buildings.size >= 3 && this.level >= 2) {
      const season = this.season; const last = this.eventLog[this.eventLog.length - 1]?.id;
      const cand = EVENTS.filter(e => (e.season === undefined || e.season === season) && e.id !== last && (e.id !== 'mall_open' || (this.calcCache.counts.mall || 0) > 0));
      const e = cand[Math.floor(Math.random() * cand.length)];
      if (e) { this.activeEvent = { id: e.id, end: d + e.days }; this.bus.emit('eventStart', e); this.dirty = true; }
    }
  }
  forceEvent(id: string) { const e = EMAP[id]; if (e) { this.activeEvent = { id, end: this.dayInt + e.days }; this.bus.emit('eventStart', e); this.dirty = true; } }

  // ------------------------------------------------------------------ задания
  condValue(cond: Cond): number {
    const c = this.calcCache || this.recalc();
    switch (cond.t) {
      case 'bcount': return cond.id ? c.counts[cond.id] || 0 : cond.cat ? c.catCounts[cond.cat] || 0 : 0;
      case 'pop': return this.pop; case 'roads': return c.roadsCount; case 'bridges': return c.bridges; case 'trees': return c.trees; case 'decor': return c.decor;
      case 'lamps': return c.lamps; case 'income': return Math.max(c.income, this.lastDayIncome.income); case 'happy': return this.pop >= 20 ? c.happy : 0; case 'money': return Math.floor(this.money);
      case 'territories': return this.regions.size; case 'upgrades': return c.upgrades; case 'upgrades3': return c.upgrades3; case 'tourists': return Math.round(c.tourists);
      case 'level': return this.level; case 'day': return this.dayInt; case 'types': return c.types; case 'quests': return this.questsDone.size; case 'jobs': return Math.round(c.jobs);
      case 'eco': return c.eco; case 'events': return this.stats.eventsAttended;
    }
  }
  questAvailable(id: string) {
    const q = QMAP[id]; if (!q || this.questsDone.has(id)) return false;
    if (q.kind === 'main') return q.lvl === this.level;
    if (q.lvl > this.level) return false;
    if (q.after && !this.questsDone.has(q.after)) return false;
    return true;
  }
  activeQuests(kind?: string) { return QUESTS.filter(q => (!kind || q.kind === kind) && this.questAvailable(q.id)); }
  questProgress(id: string) { const q = QMAP[id]; const v = this.condValue(q.cond); return { v: Math.min(v, q.cond.n), n: q.cond.n, done: v >= q.cond.n }; }

  private applyReward(r: Reward, silent = false): string {
    switch (r.t) {
      case 'coins': this.money += r.n; this.bus.emit('money'); return `+${r.n.toLocaleString('ru')} монет`;
      case 'item': this.inventory[r.id] = (this.inventory[r.id] || 0) + r.n; return `${BMAP[r.id].name}${r.n > 1 ? ' ×' + r.n : ''} бесплатно`;
      case 'land': if (!this.grantLand()) { this.money += 3000; return '+3 000 монет (вся земля открыта)'; } return 'Новый участок земли';
      case 'income': this.incomeBonus += r.n; this.dirty = true; return `Бонус к доходу +${r.n}%`;
      case 'upgrade': this.upgradeTokens += r.n; return `Бесплатное улучшение ×${r.n}`;
      case 'rep': this.rep += r.n; return `+${r.n} репутации`;
    }
    void silent;
  }

  private doneQuest(id: string) {
    const q = QMAP[id]; this.questsDone.add(id);
    this.money += q.coins; this.rep += q.rep; const lines = [`+${q.coins.toLocaleString('ru')} монет`];
    (q.gifts || []).forEach(g => lines.push(this.applyReward(g)));
    this.bus.emit('questDone', q, lines); this.bus.emit('money'); this.needSave = true;
  }
  checkProgress() {
    this.recalc();
    // задания
    let guard = 0, changed = true;
    while (changed && guard++ < 6) {
      changed = false;
      for (const q of QUESTS) if (this.questAvailable(q.id) && this.condValue(q.cond) >= q.cond.n) { this.doneQuest(q.id); changed = true; this.dirty = true; this.recalc(); }
    }
    // новые просьбы жителей
    for (const q of QUESTS) if (q.kind === 'req' && this.questAvailable(q.id) && !this.announcedReq.has(q.id)) {
      this.announcedReq.add(q.id);
      const first = !this.charsMet.has(q.char!); if (first) this.charsMet.add(q.char!);
      this.bus.emit('request', q, first);
    }
    // достижения
    for (const a of ACHIEVEMENTS) if (!this.achDone.has(a.id) && this.condValue(a.cond) >= a.cond.n) { this.achDone.add(a.id); this.money += a.coins; this.bus.emit('achievement', a); this.bus.emit('money'); this.needSave = true; }
    // уровень
    if (this.pendingChoices.length === 0) {
      const goals = MAIN_BY_LEVEL(this.level);
      if (goals.length && goals.every(g => this.questsDone.has(g.id))) {
        if (this.level < 20) this.levelUp(); else if (!this.finished) { this.finished = true; this.bus.emit('finished'); this.needSave = true; }
      }
    }
  }
  levelUp() {
    const done = LEVELS[this.level - 1]; this.level++; const nl = LEVELS[this.level - 1];
    const lines: string[] = [];
    for (const r of nl.rewards) lines.push(this.applyReward(r));
    const unlocked = BUILDINGS.filter(b => b.lvl === this.level).map(b => b.id);
    this.dirty = true; this.bus.emit('levelUp', this.level, nl, lines, unlocked, !!nl.choice);
    if (nl.choice) this.pendingChoices.push(this.level);
    void done; this.needSave = true; this.bus.emit('money'); this.recalc();
  }
  chooseGift(level: number, i: number) {
    const nl = LEVELS[level - 1]; if (!nl.choice) return; const lines = nl.choice[i].map(r => this.applyReward(r));
    this.pendingChoices = this.pendingChoices.filter(l => l !== level); this.bus.emit('giftTaken', lines); this.bus.emit('money'); this.needSave = true; this.checkProgress();
  }

  // ------------------------------------------------------------------ вспомогательное
  levelProgress() { const g = MAIN_BY_LEVEL(this.level); const d = g.filter(q => this.questsDone.has(q.id)).length; return { done: d, total: g.length }; }
  renameCity(n: string) { this.name = n.trim().slice(0, 28) || 'Уютный город'; this.needSave = true; this.bus.emit('rename'); }
}
export const characters = CHARACTERS;
void MAP_H;

import Phaser from 'phaser';
import { BMAP, RMAP } from '../data/buildings';
import { EMAP } from '../data/characters';
import { MAP_H, MAP_W, REGION, REGIONS_X } from '../data/config';
import { renderBuilding, seasonKey } from '../art/buildings';
import { T, mk, ell } from '../art/draw';
import { treeCanvas, TreeKind } from '../art/nature';
import { CarKind, drawCar, drawPerson, drawRoad, drawTerrainChunk, drawTrain, hash, PERSON_TYPES } from '../art/world';
import { Game, idx, regionOf } from '../game/Game';
import { sfx } from '../game/sfx';
import type { BDef, Building, RoadType, Zone } from '../types';

export type Mode =
  | { k: 'idle' }
  | { k: 'build'; id: string; flip: boolean }
  | { k: 'move'; uid: number; flip: boolean }
  | { k: 'road'; type: RoadType }
  | { k: 'demolish' }
  | { k: 'zone'; zone: Zone | null };

const WORLD_W = MAP_W * T, WORLD_H = MAP_H * T;
const CH = 16;
const TREE_KINDS: TreeKind[] = ['oak', 'pine', 'birch', 'oak'];
const ZONE_COL: Record<string, number> = { res: 0xf2a65a, com: 0x5aa9f2, pub: 0xb36af2, ind: 0x9a9a9a, park: 0x4fc46a, trn: 0xf2d65a };

interface BView { b: Building; img: Phaser.GameObjects.Image; glow?: Phaser.GameObjects.Image; meta: any; }
interface Veh { s: Phaser.GameObjects.Image; kind: string; x: number; y: number; nx: number; ny: number; px: number; py: number; t: number; sp: number; dx: number; dy: number; variant: number; vertical: boolean; }
interface Ped { s: Phaser.GameObjects.Image; type: string; variant: number; x: number; y: number; nx: number; ny: number; t: number; sp: number; life: number; ox: number; oy: number; dx: number; dy: number; fade: number; ph: number; }

export class CityScene extends Phaser.Scene {
  game_!: Game;
  mode: Mode = { k: 'idle' };
  views = new Map<number, BView>();
  roadImgs = new Map<number, Phaser.GameObjects.Image>();
  roadLamps = new Map<number, Phaser.GameObjects.GameObject[]>();
  treeImgs = new Map<number, Phaser.GameObjects.Image>();
  chunks: Phaser.GameObjects.Image[] = [];
  vehicles: Veh[] = []; peds: Ped[] = []; trains: any[] = [];
  overlay!: Phaser.GameObjects.Rectangle;
  hl!: Phaser.GameObjects.Graphics; zoneG!: Phaser.GameObjects.Graphics; fogG!: Phaser.GameObjects.Graphics; selG!: Phaser.GameObjects.Graphics;
  ghost?: Phaser.GameObjects.Image; ghostGlow?: Phaser.GameObjects.Image; roadGhosts: Phaser.GameObjects.Image[] = [];
  ghostTile = { x: 0, y: 0 }; ghostFixed = false; ghostValid = false;
  selected = 0;
  regionLabels: Phaser.GameObjects.Text[] = [];
  sparkles: Phaser.GameObjects.Image[] = [];
  eventDeco: Phaser.GameObjects.Image[] = [];
  tgt = { x: 32 * T, y: 24 * T, z: 0.9 };
  cur = { x: 32 * T, y: 24 * T, z: 0.9 };
  keys!: Record<string, Phaser.Input.Keyboard.Key>;
  drag: { sx: number; sy: number; cx: number; cy: number; moved: boolean; mode: string; ghost: boolean } | null = null;
  pinch: { d: number; z: number } | null = null;
  roadPath: [number, number][] = []; lastRoadTile: [number, number] | null = null;
  texSeason = -1; hlDirty = true; hlKey = ''; elapsed = 0; moved = false;
  weather?: Phaser.GameObjects.Particles.ParticleEmitter; weatherSeason = -1;
  smokeT = 0; planeT = 20; cityClock = 0;

  constructor() { super('city'); }

  // =========================================================== создание
  create() {
    const g = (window as any).__cozy as Game; this.game_ = g;
    this.cameras.main.setBackgroundColor('#5fb8d6');
    this.makeStaticTextures();
    this.input.addPointer(2);
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,ESC,R,PLUS,MINUS') as any;
    this.overlay = this.add.rectangle(0, 0, 4000, 4000, 0xffffff).setOrigin(0).setScrollFactor(0).setDepth(900000).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.hl = this.add.graphics().setDepth(-3); this.zoneG = this.add.graphics().setDepth(-4); this.fogG = this.add.graphics().setDepth(850000); this.selG = this.add.graphics().setDepth(800000);
    this.buildSparkles();
    this.bind(); this.rebuildAll();
    this.applyView(true);
    this.scale.on('resize', () => this.resize()); this.resize();
    document.addEventListener('visibilitychange', () => { /* пауза рендера браузером */ });
  }

  private makeStaticTextures() {
    const dot = (key: string, col: string, r = 3) => { const { c, g } = mk(r * 2 + 2, r * 2 + 2); ell(g, r + 1, r + 1, r, r, col); this.textures.addCanvas(key, c); };
    dot('dot_white', '#ffffff'); dot('dot_pink', '#ffc4d8'); dot('dot_orange', '#e8883a', 3); dot('dot_gold', '#ffe08a', 2);
    const p = mk(24, 24); const gr = p.g.createRadialGradient(12, 12, 1, 12, 12, 12); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); p.g.fillStyle = gr; p.g.fillRect(0, 0, 24, 24); this.textures.addCanvas('puff', p.c);
    // гирлянды событий
    const deco = (key: string, cols: string[], kind: string) => {
      const { c, g } = mk(T, 26); g.strokeStyle = 'rgba(70,50,40,0.8)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 3); g.quadraticCurveTo(T / 2, 14, T, 3); g.stroke();
      for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6, x = T * t, y = 3 * (1 - t) * (1 - t) + 2 * 14 * t * (1 - t) + 3 * t * t; g.fillStyle = cols[i % cols.length];
        if (kind === 'flags') { g.beginPath(); g.moveTo(x - 3.5, y); g.lineTo(x + 3.5, y); g.lineTo(x, y + 9); g.fill(); }
        else if (kind === 'balloons') { ell(g, x, y + 9, 3.6, 4.6, cols[i % cols.length]); g.strokeStyle = '#888'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 5); g.stroke(); }
        else if (kind === 'lanterns') { g.fillRect(x - 2.5, y + 1, 5, 7); g.fillStyle = '#ffe9a0'; g.fillRect(x - 1.2, y + 2.5, 2.4, 4); }
        else { ell(g, x, y + 3, 3.4, 3.4, cols[i % cols.length]); ell(g, x, y + 3, 1.2, 1.2, '#ffe9a0'); } }
      this.textures.addCanvas(key, c);
    };
    deco('deco_flags', ['#e0603f', '#f2c14e', '#3a8fb0', '#6fae5a', '#e58aa8'], 'flags'); deco('deco_balloons', ['#e0603f', '#f2c14e', '#7ad0f0', '#c58af0'], 'balloons');
    deco('deco_lanterns', ['#e8883a', '#d9453a', '#f2c14e'], 'lanterns'); deco('deco_flowers', ['#f08aa8', '#ffd05a', '#fff', '#c58af0'], 'flowers');
    // самолёт
    const pl = mk(120, 60); const g2 = pl.g; g2.translate(60, 30); g2.fillStyle = '#fafafa'; g2.strokeStyle = 'rgba(70,48,36,0.5)'; g2.lineWidth = 1.2; g2.beginPath(); g2.ellipse(0, 0, 40, 6, 0, 0, 7); g2.fill(); g2.stroke();
    g2.fillStyle = '#d8dcdf'; g2.beginPath(); g2.moveTo(-6, 0); g2.lineTo(-18, -26); g2.lineTo(-8, -26); g2.lineTo(8, 0); g2.fill(); g2.beginPath(); g2.moveTo(-6, 0); g2.lineTo(-18, 26); g2.lineTo(-8, 26); g2.lineTo(8, 0); g2.fill();
    g2.fillStyle = '#e0603f'; g2.beginPath(); g2.moveTo(-34, -3); g2.lineTo(-44, -14); g2.lineTo(-38, -3); g2.fill(); this.textures.addCanvas('plane', pl.c);
    const bs = mk(32, 22); ell(bs.g, 16, 11, 14, 8, 'rgba(255,255,255,0.7)'); this.textures.addCanvas('cloud', bs.c);
  }

  // =========================================================== текстуры по требованию
  bTex(def: BDef, lvl: number) {
    const season = this.game_.season, sk = seasonKey(def, season), key = `b_${def.id}_${lvl}_${sk}`;
    if (!this.textures.exists(key)) {
      const r = renderBuilding(def, lvl, season);
      this.textures.addCanvas(key, r.c); if (r.glow) this.textures.addCanvas(key + '_g', r.glow);
      this.metaCache.set(key, r.meta);
    }
    return { key, glow: this.textures.exists(key + '_g') ? key + '_g' : '', meta: this.metaCache.get(key) };
  }
  metaCache = new Map<string, any>();
  rTex(type: RoadType, mask: number, cw: boolean) {
    const key = `r_${type}_${mask}_${cw ? 1 : 0}`; if (!this.textures.exists(key)) this.textures.addCanvas(key, drawRoad(type, mask, cw)); return key;
  }
  tTex(kind: TreeKind, season: number, seed = 1) { const key = `tr_${kind}_${season}_${seed % 3}`; if (!this.textures.exists(key)) this.textures.addCanvas(key, treeCanvas(kind, season, seed % 3 + 1)); return key; }
  vTex(kind: string, variant: number, vertical: boolean) { const key = `v_${kind}_${variant % 6}_${vertical ? 'v' : 'h'}`; if (!this.textures.exists(key)) this.textures.addCanvas(key, drawCar(kind as CarKind, variant, vertical)); return key; }
  pTex(type: string, variant: number, step: number) { const key = `p_${type}_${variant % 3}_${step}`; if (!this.textures.exists(key)) this.textures.addCanvas(key, drawPerson(type, variant, step)); return key; }

  // =========================================================== подписки
  bind() {
    const g = this.game_, b = g.bus;
    b.on('reset', () => { this.rebuildAll(); this.centerCity(true); });
    b.on('buildingAdded', (bl: Building) => this.addBuilding(bl, true));
    b.on('buildingRemoved', (bl: Building) => this.removeBuildingView(bl.uid, true));
    b.on('buildingMoved', (bl: Building) => this.refreshBuilding(bl.uid));
    b.on('buildingUpgraded', (bl: Building) => { this.refreshBuilding(bl.uid); this.puffAt(bl.x * T + BMAP[bl.id].w * T / 2, (bl.y + BMAP[bl.id].h) * T - 20); });
    b.on('treeRemoved', (x: number, y: number) => { const i = idx(x, y), im = this.treeImgs.get(i); if (im) { this.tweens.add({ targets: im, alpha: 0, duration: 250, onComplete: () => im.destroy() }); this.treeImgs.delete(i); } });
    b.on('roadsChanged', (tiles: [number, number][]) => this.updateRoadTiles(tiles));
    b.on('zonesChanged', () => this.drawZones());
    b.on('regionBought', () => { this.drawFog(); this.hlDirty = true; });
    b.on('dayIncome', (inc: number, exp: number) => this.incomeFx(inc, exp));
    b.on('eventStart', () => this.refreshEventDeco()); b.on('eventEnd', () => this.refreshEventDeco());
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onDown(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onMove(p));
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.onUp(p));
    this.input.on('wheel', (p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => this.zoomAt(p.x, p.y, dy > 0 ? 0.88 : 1.14));
    this.input.mouse?.disableContextMenu();
    this.events.on('shutdown', () => { /* ничего */ });
  }

  // =========================================================== построение мира
  rebuildAll() {
    const g = this.game_;
    this.chunks.forEach(c => { c.destroy(); }); this.chunks = [];
    this.views.forEach(v => { v.img.destroy(); v.glow?.destroy(); }); this.views.clear();
    this.roadImgs.forEach(i => i.destroy()); this.roadImgs.clear(); this.roadLamps.forEach(a => a.forEach(o => o.destroy())); this.roadLamps.clear();
    this.treeImgs.forEach(i => i.destroy()); this.treeImgs.clear();
    this.vehicles.forEach(v => v.s.destroy()); this.vehicles = []; this.peds.forEach(p => p.s.destroy()); this.peds = [];
    this.trains.forEach(t => t.s.destroy()); this.trains = [];
    this.texSeason = g.season; this.buildTerrain();
    for (const t of g.world.trees) if (!g.removedTrees.has(t.x + ',' + t.y)) this.addNaturalTree(t);
    g.buildings.forEach(b => this.addBuilding(b, false));
    const all: [number, number][] = []; g.roads.forEach((_, i) => all.push([i % MAP_W, Math.floor(i / MAP_W)])); this.updateRoadTiles(all);
    this.drawFog(); this.drawZones(); this.refreshEventDeco(); this.hlDirty = true;
  }
  buildTerrain() {
    const g = this.game_, s = g.season;
    for (let cy = 0; cy < MAP_H / CH; cy++) for (let cx = 0; cx < MAP_W / CH; cx++) {
      const key = `ter_${cx}_${cy}_${s}`;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, drawTerrainChunk(cx, cy, CH, s, (x, y) => g.world.kind[idx(x, y)], MAP_W, MAP_H));
      this.chunks.push(this.add.image(cx * CH * T, cy * CH * T, key).setOrigin(0).setDepth(-100));
    }
  }
  addNaturalTree(t: { x: number; y: number; k: number; s: number }) {
    const kind = t.k === 3 ? (this.game_.season === 0 ? 'sakura' : 'oak') : TREE_KINDS[t.k];
    const im = this.add.image(t.x * T + T / 2, t.y * T + T - 4, this.tTex(kind as TreeKind, this.game_.season, t.s)).setOrigin(0.5, 1).setDepth(t.y * T + T);
    (im as any).nk = t.k; (im as any).ns = t.s; this.treeImgs.set(idx(t.x, t.y), im);
  }
  refreshSeasonTextures() {
    const g = this.game_, s = g.season; if (s === this.texSeason) return; this.texSeason = s;
    this.chunks.forEach(c => c.destroy()); this.chunks = []; this.buildTerrain();
    this.treeImgs.forEach(im => { const k = (im as any).nk as number; const kind = k === 3 ? (s === 0 ? 'sakura' : 'oak') : TREE_KINDS[k]; im.setTexture(this.tTex(kind as TreeKind, s, (im as any).ns)); });
    g.buildings.forEach(b => this.refreshBuilding(b.uid)); this.updateWeather();
  }

  // =========================================================== здания
  addBuilding(b: Building, anim: boolean) {
    const def = BMAP[b.id], tx = this.bTex(def, b.lvl);
    const x = b.x * T + (def.w * T) / 2, y = (b.y + def.h) * T;
    const img = this.add.image(x, y, tx.key).setOrigin(0.5, 1).setDepth(y).setFlipX(b.flip && !!def.rot);
    let glow: Phaser.GameObjects.Image | undefined;
    if (tx.glow) glow = this.add.image(x, y, tx.glow).setOrigin(0.5, 1).setDepth(y + 0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setFlipX(b.flip && !!def.rot);
    this.views.set(b.uid, { b, img, glow, meta: tx.meta });
    if (anim) { img.setScale(1, 0.2).setAlpha(0.2); this.tweens.add({ targets: img, scaleY: 1, alpha: 1, duration: 380, ease: 'Back.easeOut' }); this.puffAt(x, y - 8); this.floatText(x, y - 30, def.cost ? '' : ''); sfx.play('build'); }
    this.hlDirty = true;
  }
  removeBuildingView(uid: number, fx: boolean) {
    const v = this.views.get(uid); if (!v) return; const { img, glow } = v; this.views.delete(uid);
    if (fx) { this.puffAt(img.x, img.y - 10); sfx.play('remove'); this.tweens.add({ targets: [img, glow].filter(Boolean), alpha: 0, scaleY: 0.3, duration: 260, onComplete: () => { img.destroy(); glow?.destroy(); } }); }
    else { img.destroy(); glow?.destroy(); }
    if (this.selected === uid) this.select(0);
    this.hlDirty = true;
  }
  refreshBuilding(uid: number) {
    const b = this.game_.buildings.get(uid); const old = this.views.get(uid); if (!b) return;
    if (old) { old.img.destroy(); old.glow?.destroy(); this.views.delete(uid); }
    this.addBuilding(b, false);
  }
  puffAt(x: number, y: number) {
    for (let i = 0; i < 7; i++) { const p = this.add.image(x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 12, 'puff').setDepth(850001).setScale(0.6).setAlpha(0.8).setTint(0xfff4d8);
      this.tweens.add({ targets: p, y: p.y - 22 - Math.random() * 14, scale: 1.7, alpha: 0, duration: 650 + Math.random() * 300, onComplete: () => p.destroy() }); }
  }
  floatText(x: number, y: number, s: string, color = '#fff6d0') {
    if (!s) return; const t = this.add.text(x, y, s, { fontFamily: '"Trebuchet MS", sans-serif', fontSize: '17px', fontStyle: 'bold', color, stroke: '#5a3a1a', strokeThickness: 4 }).setOrigin(0.5).setDepth(850002);
    this.tweens.add({ targets: t, y: y - 40, alpha: 0, duration: 1600, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
  }
  incomeFx(inc: number, _exp: number) {
    const g = this.game_, c = g.calcCache; const cam = this.cameras.main; const wv = cam.worldView;
    const list = [...g.buildings.values()].filter(b => { const p = c.perB.get(b.uid); const d = BMAP[b.id]; const cx = b.x * T + d.w * T / 2, cy = b.y * T; return p && p.inc > 0 && cx > wv.x && cx < wv.right && cy > wv.y && cy < wv.bottom; });
    list.sort((a, b) => (c.perB.get(b.uid)!.inc) - (c.perB.get(a.uid)!.inc));
    list.slice(0, 9).forEach((b, i) => { const d = BMAP[b.id]; this.time.delayedCall(i * 140, () => { const v = this.views.get(b.uid); if (v) this.floatText(b.x * T + d.w * T / 2, v.img.y - v.img.height - 6, `+${Math.round(c.perB.get(b.uid)!.inc)}`, '#ffe27a'); }); });
    if (inc > 0) sfx.play('coin');
  }

  // =========================================================== дороги
  compat(a: RoadType, b: RoadType) { return (a === 'rail') === (b === 'rail'); }
  maskAt(x: number, y: number, extra?: Map<number, RoadType>): number {
    const g = this.game_; const t = extra?.get(idx(x, y)) || g.roads.get(idx(x, y)); if (!t) return 0; let m = 0;
    const nb = (dx: number, dy: number) => { const nx = x + dx, ny = y + dy; return extra?.get(idx(nx, ny)) || g.roads.get(idx(nx, ny)); };
    const n = nb(0, -1), e = nb(1, 0), s = nb(0, 1), w = nb(-1, 0);
    if (n && this.compat(t, n)) m |= 1; if (e && this.compat(t, e)) m |= 2; if (s && this.compat(t, s)) m |= 4; if (w && this.compat(t, w)) m |= 8; return m;
  }
  updateRoadTiles(tiles: [number, number][]) {
    const set = new Set<number>();
    for (const [x, y] of tiles) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < MAP_W && ny < MAP_H) set.add(idx(nx, ny)); }
    set.forEach(i => this.drawRoadTile(i % MAP_W, Math.floor(i / MAP_W)));
    this.hlDirty = true;
  }
  drawRoadTile(x: number, y: number) {
    const g = this.game_, i = idx(x, y), t = g.roads.get(i);
    const old = this.roadImgs.get(i); const lamps = this.roadLamps.get(i);
    if (!t) { old?.destroy(); this.roadImgs.delete(i); lamps?.forEach(o => o.destroy()); this.roadLamps.delete(i); return; }
    let m = this.maskAt(x, y); if (m === 0 && t.startsWith('bridge')) m = 5;
    const cw = (m === 5 || m === 10) && (t === 'street' || t === 'wide') && hash(x, y, 91) < 0.22;
    const key = this.rTex(t, m, cw);
    if (old) old.setTexture(key); else { const im = this.add.image(x * T, y * T, key).setOrigin(0).setDepth(t.startsWith('bridge') ? -1 : -6); this.roadImgs.set(i, im); }
    lamps?.forEach(o => o.destroy()); this.roadLamps.delete(i);
    if ((t === 'street' || t === 'wide') && (m === 5 || m === 10) && ((x * 3 + y * 5) % 6 === 0)) {
      const lx = x * T + (m === 5 ? T / 2 + 17 : T / 2 + 6), ly = y * T + (m === 5 ? T / 2 + 14 : T / 2 + 20);
      const lk = this.lampTex(); const l = this.add.image(lx, ly, lk).setOrigin(0.5, 1).setDepth(ly + 1);
      const gl = this.add.image(lx, ly - 22, 'puff').setScale(2.2).setTint(0xffd68a).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setDepth(850000 + 1); (gl as any).lamp = true;
      this.roadLamps.set(i, [l, gl]);
    }
  }
  lampTex() { if (!this.textures.exists('lamp_auto')) { const { c, g } = mk(14, 34); g.fillStyle = '#4a4f52'; g.fillRect(6, 8, 2, 26); g.fillStyle = '#ffe9a8'; g.strokeStyle = '#4a4f52'; g.fillRect(3.5, 2, 7, 7); g.strokeRect(3.5, 2, 7, 7); g.fillStyle = '#4a4f52'; g.fillRect(2, 0, 10, 3); ell(g, 7, 33, 3, 1.5, 'rgba(0,0,0,0.25)'); this.textures.addCanvas('lamp_auto', c); } return 'lamp_auto'; }

  // =========================================================== зоны, туман территории
  drawZones() {
    const g = this.game_, gr = this.zoneG; gr.clear();
    g.zones.forEach((z, i) => { gr.fillStyle(ZONE_COL[z] || 0xffffff, 0.26); gr.fillRect((i % MAP_W) * T + 2, Math.floor(i / MAP_W) * T + 2, T - 4, T - 4); });
    gr.setVisible(this.zonesVisible || this.mode.k === 'zone' || (this.mode.k === 'build'));
  }
  zonesVisible = false;
  setZonesVisible(v: boolean) { this.zonesVisible = v; this.zoneG.setVisible(v || this.mode.k === 'zone' || this.mode.k === 'build'); }
  drawFog() {
    const g = this.game_, gr = this.fogG; gr.clear(); this.regionLabels.forEach(t => t.destroy()); this.regionLabels = [];
    const nr = (MAP_W / REGION) * (MAP_H / REGION);
    for (let r = 0; r < nr; r++) {
      if (g.regions.has(r)) continue; const rx = (r % REGIONS_X) * REGION * T, ry = Math.floor(r / REGIONS_X) * REGION * T, S = REGION * T;
      const buyable = g.canBuyRegion(r);
      gr.fillStyle(buyable ? 0x3d5e4a : 0x2a3f3a, buyable ? 0.42 : 0.62); gr.fillRect(rx, ry, S, S);
      gr.lineStyle(3, 0xffffff, buyable ? 0.55 : 0.18); for (let d = 0; d < S; d += 28) { gr.lineBetween(rx + d, ry + 2, rx + Math.min(d + 14, S), ry + 2); gr.lineBetween(rx + d, ry + S - 2, rx + Math.min(d + 14, S), ry + S - 2); gr.lineBetween(rx + 2, ry + d, rx + 2, ry + Math.min(d + 14, S)); gr.lineBetween(rx + S - 2, ry + d, rx + S - 2, ry + Math.min(d + 14, S)); }
      if (buyable) {
        const cost = g.landTokens > 0 ? 'бесплатно' : g.regionCost().toLocaleString('ru') + ' монет';
        const t = this.add.text(rx + S / 2, ry + S / 2, `Участок земли\n${cost}\nнажмите, чтобы купить`, { fontFamily: '"Trebuchet MS", sans-serif', fontSize: '22px', fontStyle: 'bold', color: '#fff8e0', stroke: '#2a3f30', strokeThickness: 6, align: 'center' }).setOrigin(0.5).setDepth(850010); this.regionLabels.push(t);
      }
    }
  }

  // =========================================================== украшения событий и блики воды
  refreshEventDeco() {
    this.eventDeco.forEach(d => d.destroy()); this.eventDeco = []; const g = this.game_, ev = g.eventActive(); if (!ev) return;
    const key = 'deco_' + ev.deco; let n = 0;
    g.roads.forEach((t, i) => { if (n > 90 || (t !== 'street' && t !== 'wide')) return; const x = i % MAP_W, y = Math.floor(i / MAP_W), m = this.maskAt(x, y);
      if (m === 10 && (x + y * 2) % 3 === 0) { const im = this.add.image(x * T, y * T + 2, key).setOrigin(0).setDepth(y * T + 70); this.eventDeco.push(im); n++; } });
  }
  buildSparkles() {
    const g = this.game_; const { c, g: c2 } = mk(8, 8); c2.fillStyle = '#fff'; c2.fillRect(3, 0, 2, 8); c2.fillRect(0, 3, 8, 2); this.textures.addCanvas('spark', c);
    let n = 0;
    for (let y = 0; y < MAP_H && n < 280; y += 1) for (let x = 0; x < MAP_W && n < 280; x++) if (g.world.kind[idx(x, y)] === 1 && hash(x, y, 200) < 0.16) { const s = this.add.image(x * T + hash(x, y, 201) * T, y * T + hash(x, y, 202) * T, 'spark').setDepth(-50).setAlpha(0).setScale(0.8); (s as any).ph = hash(x, y, 203) * 6.28; this.sparkles.push(s); n++; }
  }

  // =========================================================== режимы
  setMode(m: Mode) {
    this.mode = m; this.ghostFixed = false; this.clearGhost(); this.clearRoadPreview(); this.roadPath = []; this.lastRoadTile = null; this.hlDirty = true;
    this.zoneG.setVisible(this.zonesVisible || m.k === 'zone' || m.k === 'build');
    if (m.k === 'build' || m.k === 'move') { this.select(0); const id = m.k === 'build' ? m.id : this.game_.buildings.get(m.uid)!.id; this.makeGhost(BMAP[id], m.flip); }
    this.game_.bus.emit('mode', m);
  }
  cancelMode() { if (this.mode.k !== 'idle') this.setMode({ k: 'idle' }); }
  makeGhost(def: BDef, flip: boolean) {
    const lvl = this.mode.k === 'move' ? this.game_.buildings.get((this.mode as any).uid)!.lvl : 1, tx = this.bTex(def, lvl);
    this.ghost = this.add.image(0, 0, tx.key).setOrigin(0.5, 1).setDepth(800100).setAlpha(0.72).setFlipX(flip && !!def.rot);
    const c = this.cameras.main.getWorldPoint(this.scale.width / 2, this.scale.height / 2);
    this.placeGhostAt(Math.floor(c.x / T) - Math.floor(def.w / 2), Math.floor(c.y / T) - Math.floor(def.h / 2));
  }
  clearGhost() { this.ghost?.destroy(); this.ghost = undefined; this.ghostGlow?.destroy(); this.ghostGlow = undefined; }
  curDef(): BDef | null { const m = this.mode; if (m.k === 'build') return BMAP[m.id]; if (m.k === 'move') return BMAP[this.game_.buildings.get(m.uid)?.id || '']; return null; }
  placeGhostAt(x: number, y: number) {
    const def = this.curDef(); if (!def || !this.ghost) return;
    x = Math.max(0, Math.min(MAP_W - def.w, x)); y = Math.max(0, Math.min(MAP_H - def.h, y)); this.ghostTile = { x, y };
    this.ghost.setPosition(x * T + (def.w * T) / 2, (y + def.h) * T);
    const uid = this.mode.k === 'move' ? this.mode.uid : 0; const chk = this.game_.canPlace(def, x, y, uid);
    let ok = chk.ok; let reason = chk.reason;
    if (ok && this.mode.k === 'build') { const free = (this.game_.inventory[def.id] || 0) > 0; if (!free && this.game_.money < def.cost) { ok = false; reason = 'Не хватает монет'; } if (!free && !this.game_.isUnlocked(def)) { ok = false; reason = `Откроется на уровне ${def.lvl}`; } }
    this.ghostValid = ok; this.ghost.setTint(ok ? 0xbfffbf : 0xff9a9a); this.hlDirty = true;
    this.game_.bus.emit('ghost', { ok, reason, x, y, def });
  }
  flipGhost() {
    const m = this.mode; if (m.k !== 'build' && m.k !== 'move') return; const def = this.curDef()!; if (!def.rot) return;
    m.flip = !m.flip; this.ghost?.setFlipX(m.flip); this.game_.bus.emit('mode', m);
  }
  confirmPlacement(): boolean {
    const m = this.mode, g = this.game_; if ((m.k !== 'build' && m.k !== 'move') || !this.ghost) return false;
    const { x, y } = this.ghostTile;
    if (m.k === 'build') {
      const res = g.place(m.id, x, y, m.flip);
      if (!res.ok) { g.bus.emit('toast', res.reason, 'warn'); sfx.play('error'); return false; }
      const def = BMAP[m.id]; this.floatText(x * T + def.w * T / 2, y * T, (g.inventory[m.id] !== undefined || def.cost === 0) ? '' : `−${def.cost}`, '#ffd0c0');
      if (def.cost > g.money && !(g.inventory[m.id] > 0)) this.cancelMode(); else this.placeGhostAt(x, y);
      this.hlDirty = true; return true;
    } else {
      const res = g.move(m.uid, x, y, m.flip); if (!res.ok) { g.bus.emit('toast', res.reason, 'warn'); sfx.play('error'); return false; }
      sfx.play('build'); this.setMode({ k: 'idle' }); return true;
    }
  }

  // =========================================================== выбор / ввод
  select(uid: number) { this.selected = uid; this.game_.bus.emit('select', uid); }
  tileAt(p: Phaser.Input.Pointer): [number, number] { const w = this.cameras.main.getWorldPoint(p.x, p.y); return [Math.floor(w.x / T), Math.floor(w.y / T)]; }

  onDown(p: Phaser.Input.Pointer) {
    sfx.init();
    if (this.input.pointer1.isDown && this.input.pointer2.isDown) { // щипок
      const a = this.input.pointer1, b = this.input.pointer2; this.pinch = { d: Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y), z: this.tgt.z }; this.drag = null; this.clearRoadPreview(); return;
    }
    const touch = p.wasTouch; const [tx, ty] = this.tileAt(p); const m = this.mode;
    const panBtn = p.rightButtonDown() || p.middleButtonDown();
    let dm = 'pan', ghost = false;
    if (!panBtn) {
      if (m.k === 'road' || m.k === 'zone' || m.k === 'demolish') dm = 'brush';
      if ((m.k === 'build' || m.k === 'move')) { if (!touch) dm = 'ghost'; else { const def = this.curDef()!; const gx = this.ghostTile.x, gy = this.ghostTile.y; if (tx >= gx - 1 && tx <= gx + def.w && ty >= gy - 1 && ty <= gy + def.h) { dm = 'ghost'; ghost = true; } } }
    }
    this.drag = { sx: p.x, sy: p.y, cx: this.tgt.x, cy: this.tgt.y, moved: false, mode: dm, ghost };
    if (dm === 'brush') this.brush(tx, ty, true);
    if (dm === 'ghost' && !touch) this.placeGhostAt(tx - Math.floor(this.curDef()!.w / 2), ty - Math.floor(this.curDef()!.h / 2));
  }
  onMove(p: Phaser.Input.Pointer) {
    if (this.pinch && this.input.pointer1.isDown && this.input.pointer2.isDown) {
      const a = this.input.pointer1, b = this.input.pointer2, d = Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y);
      this.tgt.z = Phaser.Math.Clamp(this.pinch.z * (d / this.pinch.d), 0.3, 2.4); this.cur.z = this.tgt.z; this.applyView(true); return;
    }
    const [tx, ty] = this.tileAt(p), m = this.mode;
    if (!this.drag) { // hover
      if ((m.k === 'build' || m.k === 'move') && !p.wasTouch) { const def = this.curDef()!; this.placeGhostAt(tx - Math.floor(def.w / 2), ty - Math.floor(def.h / 2)); }
      if (m.k === 'road' && !p.wasTouch) { /* подсветка клетки */ }
      return;
    }
    const d = this.drag; if (!p.isDown) return;
    const dist = Phaser.Math.Distance.Between(p.x, p.y, d.sx, d.sy); if (dist > 6) d.moved = true;
    if (d.mode === 'pan') { if (d.moved) { this.tgt.x = d.cx - (p.x - d.sx) / this.cur.z; this.tgt.y = d.cy - (p.y - d.sy) / this.cur.z; this.cur.x = this.tgt.x; this.cur.y = this.tgt.y; this.clampCam(); this.applyView(); this.moved = true; } }
    else if (d.mode === 'brush') this.brush(tx, ty, false);
    else if (d.mode === 'ghost') { const def = this.curDef()!; if (!p.wasTouch || d.ghost) this.placeGhostAt(tx - Math.floor(def.w / 2), ty - Math.floor(def.h / 2)); }
  }
  onUp(p: Phaser.Input.Pointer) {
    if (this.pinch) { if (!this.input.pointer1.isDown || !this.input.pointer2.isDown) { this.pinch = null; this.drag = null; } return; }
    const d = this.drag; this.drag = null; if (!d) return;
    const [tx, ty] = this.tileAt(p), m = this.mode, g = this.game_;
    if (d.mode === 'brush' && m.k === 'road') { this.commitRoad(); return; }
    if (d.mode === 'brush' && m.k === 'demolish' && !d.moved) { this.demolishAt(tx, ty); return; }
    if (d.moved) return;
    // нажатие без перетаскивания
    const touch = p.wasTouch;
    if (d.mode === 'ghost' || ((m.k === 'build' || m.k === 'move') && d.mode === 'pan')) {
      const def = this.curDef()!;
      if (!touch) { this.placeGhostAt(tx - Math.floor(def.w / 2), ty - Math.floor(def.h / 2)); this.confirmPlacement(); }
      else if (!d.ghost) this.placeGhostAt(tx - Math.floor(def.w / 2), ty - Math.floor(def.h / 2));
      return;
    }
    if (m.k === 'idle') {
      const r = regionOf(tx, ty);
      if (tx >= 0 && ty >= 0 && tx < MAP_W && ty < MAP_H && !g.regions.has(r)) { g.bus.emit('regionClick', r); return; }
      const b = g.bAt(tx, ty); this.select(b ? b.uid : 0); if (b) sfx.play('click');
    }
  }
  brush(tx: number, ty: number, first: boolean) {
    const m = this.mode, g = this.game_;
    if (m.k === 'road') {
      const t: [number, number] = [tx, ty];
      if (first || !this.lastRoadTile) { this.roadPath = [t]; this.lastRoadTile = t; }
      else {
        const [lx, ly] = this.lastRoadTile; let x = lx, y = ly; const dx = Math.abs(tx - lx), dy = Math.abs(ty - ly), sx = lx < tx ? 1 : -1, sy = ly < ty ? 1 : -1; let err = dx - dy;
        for (let n = 0; n < 200; n++) { if (x === tx && y === ty) break; const e2 = 2 * err; if (e2 > -dy) { err -= dy; x += sx; } else if (e2 < dx) { err += dx; y += sy; } else break; if (!this.roadPath.some(p => p[0] === x && p[1] === y)) this.roadPath.push([x, y]); }
        this.lastRoadTile = t;
      }
      this.previewRoad();
    } else if (m.k === 'zone') { for (const [x, y] of [[tx, ty]]) g.paintZone(x, y, m.zone); }
    else if (m.k === 'demolish') { if (this.roadAt(tx, ty)) { if (g.removeRoad(tx, ty)) sfx.play('remove'); } }
  }
  roadAt(x: number, y: number) { return this.game_.roads.get(idx(x, y)); }
  demolishAt(tx: number, ty: number) {
    const g = this.game_; const r = g.roads.get(idx(tx, ty));
    if (r) { g.removeRoad(tx, ty); sfx.play('remove'); return; }
    const b = g.bAt(tx, ty); if (b) g.bus.emit('demolishRequest', b.uid);
    else if (g.hasNaturalTree(tx, ty)) { g.removedTrees.add(tx + ',' + ty); g.bus.emit('treeRemoved', tx, ty); g.needSave = true; sfx.play('remove'); }
  }
  /** Расчёт плана дороги (с автодобавлением берегов у мостов). */
  planRoad(): { tiles: [number, number][]; types: RoadType[]; cost: number } {
    const m = this.mode as { k: 'road'; type: RoadType }, def = RMAP[m.type], g = this.game_;
    const tiles: [number, number][] = [], types: RoadType[] = []; let cost = 0;
    for (const [x, y] of this.roadPath) {
      const water = g.terrain(x, y) === 1;
      let t: RoadType = m.type;
      if (def.bridge && !water) t = def.car ? 'street' : 'footpath'; // подъезд к мосту
      else if (!def.bridge && water) { tiles.push([x, y]); types.push(t); continue; }
      tiles.push([x, y]); types.push(t); if (g.roads.get(idx(x, y)) !== t) cost += RMAP[t].cost;
    }
    return { tiles, types, cost };
  }
  clearRoadPreview() { this.roadGhosts.forEach(i => i.destroy()); this.roadGhosts = []; this.game_.bus.emit('roadPreview', null); }
  previewRoad() {
    this.roadGhosts.forEach(i => i.destroy()); this.roadGhosts = []; const g = this.game_;
    const plan = this.planRoad(); const extra = new Map<number, RoadType>(); plan.tiles.forEach(([x, y], i) => extra.set(idx(x, y), plan.types[i]));
    let bad = 0;
    plan.tiles.forEach(([x, y], i) => {
      const t = plan.types[i], ok = g.canRoad(t, x, y).ok; if (!ok) bad++;
      const im = this.add.image(x * T, y * T, this.rTex(t, this.maskAt(x, y, extra) || (t.startsWith('bridge') ? 5 : 0), false)).setOrigin(0).setDepth(800050).setAlpha(0.8); if (!ok) im.setTint(0xff7a7a); this.roadGhosts.push(im);
    });
    g.bus.emit('roadPreview', { n: plan.tiles.length, cost: plan.cost, bad, enough: plan.cost <= g.money });
  }
  commitRoad() {
    const g = this.game_; const plan = this.planRoad(); this.roadGhosts.forEach(i => i.destroy()); this.roadGhosts = []; this.roadPath = []; this.lastRoadTile = null;
    if (!plan.tiles.length) { g.bus.emit('roadPreview', null); return; }
    // группируем по типам
    const by = new Map<RoadType, [number, number][]>(); plan.tiles.forEach((t, i) => { const k = plan.types[i]; (by.get(k) || by.set(k, []).get(k)!).push(t); });
    if (plan.cost > g.money) { g.bus.emit('toast', 'Не хватает монет на дорогу', 'warn'); sfx.play('error'); g.bus.emit('roadPreview', null); return; }
    let built = 0, reason = ''; by.forEach((arr, t) => { const r = g.buildRoads(t, arr); built += r.built; if (r.reason) reason = r.reason; });
    if (built > 0) { sfx.play('build'); } else if (reason) { g.bus.emit('toast', reason, 'warn'); sfx.play('error'); }
    g.bus.emit('roadPreview', null);
  }

  // =========================================================== камера
  resize() {
    const w = this.scale.width, h = this.scale.height; this.overlay.setSize(w + 10, h + 10); this.cameras.main.setSize(w, h); this.applyView(true);
  }
  clampCam() {
    const hw = this.scale.width / 2 / this.cur.z, hh = this.scale.height / 2 / this.cur.z, mx = 6 * T;
    this.tgt.x = Phaser.Math.Clamp(this.tgt.x, Math.min(hw - mx, WORLD_W / 2), Math.max(WORLD_W - hw + mx, WORLD_W / 2));
    this.tgt.y = Phaser.Math.Clamp(this.tgt.y, Math.min(hh - mx, WORLD_H / 2), Math.max(WORLD_H - hh + mx, WORLD_H / 2));
    this.cur.x = Phaser.Math.Clamp(this.cur.x, Math.min(hw - mx, WORLD_W / 2), Math.max(WORLD_W - hw + mx, WORLD_W / 2)); this.cur.y = Phaser.Math.Clamp(this.cur.y, Math.min(hh - mx, WORLD_H / 2), Math.max(WORLD_H - hh + mx, WORLD_H / 2));
  }
  applyView(force = false) {
    const cam = this.cameras.main; cam.setZoom(this.cur.z); cam.centerOn(this.cur.x, this.cur.y); void force; this.hlDirty = true;
  }
  zoomAt(sx: number, sy: number, f: number) {
    const cam = this.cameras.main, before = cam.getWorldPoint(sx, sy);
    this.tgt.z = Phaser.Math.Clamp(this.tgt.z * f, 0.3, 2.4);
    // сохраняем точку под курсором неподвижной
    const nz = this.tgt.z; const cx = before.x - (sx - this.scale.width / 2) / nz, cy = before.y - (sy - this.scale.height / 2) / nz;
    this.tgt.x = cx; this.tgt.y = cy; this.moved = true;
  }
  setZoom(z: number) { this.tgt.z = Phaser.Math.Clamp(z, 0.3, 2.4); this.moved = true; }
  centerOn(tx: number, ty: number) { this.tgt.x = tx * T; this.tgt.y = ty * T; this.moved = true; }
  centerCity(instant = false) {
    const g = this.game_; let sx = 0, sy = 0, n = 0; g.buildings.forEach(b => { sx += b.x; sy += b.y; n++; });
    const cx = n ? sx / n : 27, cy = n ? sy / n : 21; this.tgt.x = cx * T; this.tgt.y = cy * T; if (instant) { this.cur.x = this.tgt.x; this.cur.y = this.tgt.y; this.cur.z = this.tgt.z; this.clampCam(); this.applyView(); }
  }
  viewRect() { const w = this.cameras.main.worldView; return { x: w.x / T, y: w.y / T, w: w.width / T, h: w.height / T }; }

  // =========================================================== подсветка допустимых мест
  drawHighlight() {
    const g = this.game_, gr = this.hl; gr.clear(); const m = this.mode; if (m.k !== 'build' && m.k !== 'move') return;
    const def = this.curDef()!, wv = this.cameras.main.worldView;
    const x0 = Math.max(0, Math.floor(wv.x / T)), x1 = Math.min(MAP_W - 1, Math.ceil(wv.right / T)), y0 = Math.max(0, Math.floor(wv.y / T)), y1 = Math.min(MAP_H - 1, Math.ceil(wv.bottom / T));
    if ((x1 - x0) * (y1 - y0) > 4200) return; const uid = m.k === 'move' ? m.uid : 0;
    gr.fillStyle(0x7be07b, 0.2);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = idx(x, y); if (!g.regions.has(regionOf(x, y)) || g.world.kind[i] === 1 || (g.occ[i] && g.occ[i] !== uid) || g.roads.has(i)) continue;
      const z = g.zones.get(i); if (z && def.zone !== 'any' && z !== def.zone && def.cat !== 'dec') continue;
      gr.fillRect(x * T + 3, y * T + 3, T - 6, T - 6);
    }
    // контур призрака
    if (this.ghost) { const { x, y } = this.ghostTile; gr.lineStyle(3, this.ghostValid ? 0x3fbf3f : 0xe04040, 0.95); gr.strokeRect(x * T + 1, y * T + 1, def.w * T - 2, def.h * T - 2); gr.fillStyle(this.ghostValid ? 0x3fbf3f : 0xe04040, 0.14); gr.fillRect(x * T, y * T, def.w * T, def.h * T);
      // зона доступа (радиус дороги)
    }
  }

  // =========================================================== движение транспорта и людей
  roadCar(t?: RoadType) { return !!t && RMAP[t].car; }
  roadPed(t?: RoadType) { return !!t && RMAP[t].ped; }
  neighbors(x: number, y: number, kind: 'car' | 'ped' | 'rail'): [number, number][] {
    const g = this.game_, t = g.roads.get(idx(x, y)), out: [number, number][] = []; if (!t) return out;
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const n = g.roads.get(idx(x + dx, y + dy)); if (!n) continue;
      if (kind === 'car' ? this.roadCar(t) && this.roadCar(n) : kind === 'ped' ? this.roadPed(t) && this.roadPed(n) : t === 'rail' && n === 'rail') out.push([x + dx, y + dy]); }
    return out;
  }
  carTiles: number[] = []; pedTiles: number[] = []; railTiles: number[] = []; lastTileRefresh = -1;
  refreshTileLists() {
    const g = this.game_; if (this.lastTileRefresh === g.roads.size + g.buildings.size * 1000) return; this.lastTileRefresh = g.roads.size + g.buildings.size * 1000;
    this.carTiles = []; this.pedTiles = []; this.railTiles = [];
    g.roads.forEach((t, i) => { if (this.roadCar(t)) this.carTiles.push(i); if (this.roadPed(t)) this.pedTiles.push(i); if (t === 'rail') this.railTiles.push(i); });
  }
  vehOffset(dx: number, dy: number, t: RoadType | undefined) {
    const o = t === 'wide' || t === 'bridge_l' || t === 'bridge_d' ? 10 : t === 'highway' ? 11 : 6;
    return { ox: dy !== 0 ? (dy > 0 ? -o : o) : 0, oy: dx !== 0 ? (dx > 0 ? o : -o) : 0 };
  }
  spawnVehicle() {
    const g = this.game_, c = g.calcCache; if (!this.carTiles.length) return;
    const i = this.carTiles[Math.floor(Math.random() * this.carTiles.length)], x = i % MAP_W, y = Math.floor(i / MAP_W);
    const nb = this.neighbors(x, y, 'car'); if (!nb.length) return;
    const [nx, ny] = nb[Math.floor(Math.random() * nb.length)];
    const r = Math.random(); let kind = 'sedan';
    const hasBus = (c.counts.busstop || 0) + (c.counts.busdepot || 0) + (c.counts.busterm || 0) > 0;
    if (hasBus && r < 0.14) kind = 'bus'; else if (r < 0.26) kind = 'taxi'; else if (r < 0.34 && ((c.counts.factory || 0) + (c.counts.workshop || 0) + (c.counts.supermarket || 0) + (c.counts.mall || 0) > 0)) kind = 'truck';
    else if (r < 0.40) { const s: string[] = []; if (c.counts.police) s.push('police'); if (c.counts.fire) s.push('fire'); if (c.catCounts.med) s.push('ambulance'); if (s.length) kind = s[Math.floor(Math.random() * s.length)]; }
    const variant = Math.floor(Math.random() * 6), dx = nx - x, dy = ny - y, vertical = dx === 0;
    const s = this.add.image(0, 0, this.vTex(kind, variant, vertical)).setOrigin(0.5, 0.6);
    const v: Veh = { s, kind, x, y, nx, ny, px: x, py: y, t: 0, sp: (kind === 'bus' ? 62 : kind === 'truck' ? 66 : 78) * (0.85 + Math.random() * 0.3), dx, dy, variant, vertical };
    this.vehicles.push(v); this.placeVeh(v);
  }
  placeVeh(v: Veh) {
    const g = this.game_, t = g.roads.get(idx(v.x, v.y)); const { ox, oy } = this.vehOffset(v.dx, v.dy, t);
    const px = (v.x + (v.nx - v.x) * v.t) * T + T / 2 + ox, py = (v.y + (v.ny - v.y) * v.t) * T + T / 2 + oy;
    v.s.setPosition(px, py).setDepth(py + 8);
    const vert = v.dx === 0; if (vert !== v.vertical) { v.vertical = vert; v.s.setTexture(this.vTex(v.kind, v.variant, vert)); }
    v.s.setFlipX(!vert && v.dx < 0).setFlipY(vert && v.dy < 0);
  }
  stepVeh(v: Veh, dt: number): boolean {
    const g = this.game_; if (!g.roads.has(idx(v.x, v.y)) || !g.roads.has(idx(v.nx, v.ny))) return false;
    const t0 = g.roads.get(idx(v.x, v.y)); const sp = v.sp * (t0 === 'highway' ? 1.5 : 1) * (g.speed > 0 && !g.paused ? Math.min(2, Math.sqrt(g.speed)) : 0.0001);
    v.t += (sp * dt) / T;
    while (v.t >= 1) {
      v.t -= 1; const px = v.x, py = v.y; v.px = px; v.py = py; v.x = v.nx; v.y = v.ny;
      let nb = this.neighbors(v.x, v.y, 'car').filter(([x, y]) => !(x === px && y === py)); if (!nb.length) nb = this.neighbors(v.x, v.y, 'car'); if (!nb.length) return false;
      const straight = nb.find(([x, y]) => x - v.x === v.dx && y - v.y === v.dy);
      const pick = straight && Math.random() < 0.72 ? straight : nb[Math.floor(Math.random() * nb.length)]; v.nx = pick[0]; v.ny = pick[1]; v.dx = v.nx - v.x; v.dy = v.ny - v.y;
    }
    this.placeVeh(v); return true;
  }
  spawnPed() {
    const g = this.game_; if (!this.pedTiles.length) return;
    const bl = [...g.buildings.values()].filter(b => g.calcCache.perB.get(b.uid)?.conn && BMAP[b.id].cat !== 'dec'); let i: number;
    if (bl.length && Math.random() < 0.7) { const b = bl[Math.floor(Math.random() * bl.length)], d = BMAP[b.id]; const cand: number[] = [];
      for (let xx = b.x; xx < b.x + d.w; xx++) { cand.push(idx(xx, b.y + d.h)); cand.push(idx(xx, b.y - 1)); } for (let yy = b.y; yy < b.y + d.h; yy++) { cand.push(idx(b.x - 1, yy)); cand.push(idx(b.x + d.w, yy)); }
      const ok = cand.filter(c => this.roadPed(g.roads.get(c))); i = ok.length ? ok[Math.floor(Math.random() * ok.length)] : this.pedTiles[Math.floor(Math.random() * this.pedTiles.length)];
    } else i = this.pedTiles[Math.floor(Math.random() * this.pedTiles.length)];
    const x = i % MAP_W, y = Math.floor(i / MAP_W), nb = this.neighbors(x, y, 'ped'); const [nx, ny] = nb.length ? nb[Math.floor(Math.random() * nb.length)] : [x, y];
    const type = PERSON_TYPES[Math.floor(Math.random() * 4)], variant = Math.floor(Math.random() * 3);
    const s = this.add.image(0, 0, this.pTex(type, variant, 0)).setOrigin(0.5, 1).setAlpha(0);
    const p: Ped = { s, type, variant, x, y, nx, ny, t: 0, sp: 15 + Math.random() * 10, life: 14 + Math.random() * 30, ox: (Math.random() - 0.5) * 20, oy: (Math.random() - 0.5) * 20, dx: nx - x, dy: ny - y, fade: 0, ph: Math.random() * 6 };
    this.peds.push(p); this.placePed(p, 0);
  }
  placePed(p: Ped, time: number) {
    const g = this.game_, t = g.roads.get(idx(p.x, p.y)); const sw = t === 'footpath' || t === 'bridge_p' || t === 'bike' ? 0 : 1;
    let ox = p.ox * (sw ? 0 : 0.35), oy = p.oy * (sw ? 0 : 0.35);
    if (sw) { const side = t === 'wide' || t === 'bridge_l' ? 22 : 15; if (p.dx !== 0) { oy = p.ph > 3 ? side : -side; ox = 0; } else { ox = p.ph > 3 ? side : -side; oy = 0; } }
    const px = (p.x + (p.nx - p.x) * p.t) * T + T / 2 + ox, py = (p.y + (p.ny - p.y) * p.t) * T + T / 2 + oy + 6;
    const bob = Math.abs(Math.sin(time * 9 + p.ph)) * 1.6; p.s.setPosition(px, py - bob).setDepth(py).setFlipX(p.dx < 0);
    p.s.setTexture(this.pTex(p.type, p.variant, Math.floor(time * 4 + p.ph) % 2));
  }
  stepPed(p: Ped, dt: number, time: number): boolean {
    const g = this.game_; p.life -= dt; const ev = g.eventActive();
    if (!g.roads.has(idx(p.x, p.y))) return false;
    if (p.life > 0 && p.fade < 1) p.fade = Math.min(1, p.fade + dt * 2.5); else if (p.life <= 0) { p.fade -= dt * 2.5; if (p.fade <= 0) return false; }
    p.s.setAlpha(Math.max(0, p.fade));
    if (!g.paused) p.t += (p.sp * dt * (ev ? 1.2 : 1)) / T;
    while (p.t >= 1) {
      p.t -= 1; const px = p.x, py = p.y; p.x = p.nx; p.y = p.ny; let nb = this.neighbors(p.x, p.y, 'ped').filter(([x, y]) => !(x === px && y === py)); if (!nb.length) nb = this.neighbors(p.x, p.y, 'ped'); if (!nb.length) return false;
      const st = nb.find(([x, y]) => x - p.x === p.dx && y - p.y === p.dy); const pk = st && Math.random() < 0.8 ? st : nb[Math.floor(Math.random() * nb.length)]; p.nx = pk[0]; p.ny = pk[1]; p.dx = p.nx - p.x; p.dy = p.ny - p.y;
    }
    this.placePed(p, time); return true;
  }
  updateTraffic(dt: number) {
    const g = this.game_, c = g.calcCache; if (!c) return; this.refreshTileLists();
    const q = g.settings.quality === 'low' ? 0.5 : 1;
    const wantV = Math.min(Math.round(30 * q), Math.floor(this.carTiles.length / 6 + g.pop / 45)), ev = g.eventActive();
    const wantP = Math.min(Math.round(70 * q), Math.floor((this.pedTiles.length / 5 + g.pop / 14 + (c.counts.park_small || 0) * 2) * (ev ? 1 + ev.ped * 0.5 : 1)));
    if (this.vehicles.length < wantV && Math.random() < 0.08 + dt * 3) this.spawnVehicle();
    if (this.peds.length < wantP && Math.random() < 0.1 + dt * 4) this.spawnPed();
    for (let i = this.vehicles.length - 1; i >= 0; i--) { const v = this.vehicles[i]; if (!this.stepVeh(v, dt) || (this.vehicles.length > wantV + 4 && Math.random() < 0.01)) { v.s.destroy(); this.vehicles.splice(i, 1); } }
    for (let i = this.peds.length - 1; i >= 0; i--) { const p = this.peds[i]; if (!this.stepPed(p, dt, this.elapsed)) { p.s.destroy(); this.peds.splice(i, 1); } }
    // поезда
    if (this.railTiles.length >= 8 && this.trains.length < 1 && Math.random() < 0.01) this.spawnTrain();
    for (let i = this.trains.length - 1; i >= 0; i--) { const t = this.trains[i]; if (!this.stepTrain(t, dt)) { t.s.destroy(); this.trains.splice(i, 1); } }
  }
  spawnTrain() {
    const i = this.railTiles[Math.floor(Math.random() * this.railTiles.length)], x = i % MAP_W, y = Math.floor(i / MAP_W), nb = this.neighbors(x, y, 'rail'); if (!nb.length) return;
    const [nx, ny] = nb[Math.floor(Math.random() * nb.length)]; const s = this.add.image(0, 0, this.trainTex(nx === x)).setOrigin(0.5, 0.55);
    this.trains.push({ s, x, y, nx, ny, t: 0, dx: nx - x, dy: ny - y, vertical: nx === x, life: 0 });
  }
  trainTex(v: boolean) { const k = 'train_' + (v ? 'v' : 'h'); if (!this.textures.exists(k)) this.textures.addCanvas(k, drawTrain(v)); return k; }
  stepTrain(t: any, dt: number) {
    const g = this.game_; if (!g.roads.has(idx(t.x, t.y)) || !g.roads.has(idx(t.nx, t.ny))) return false;
    t.t += (88 * dt) / T; t.life += dt;
    while (t.t >= 1) { t.t -= 1; const px = t.x, py = t.y; t.x = t.nx; t.y = t.ny; let nb = this.neighbors(t.x, t.y, 'rail').filter(([x, y]) => !(x === px && y === py)); if (!nb.length) { return t.life > 4 ? false : (nb = this.neighbors(t.x, t.y, 'rail'), nb.length ? ((t.nx = px), (t.ny = py), (t.dx = px - t.x), (t.dy = py - t.y), true) : false); } t.nx = nb[0][0]; t.ny = nb[0][1]; t.dx = t.nx - t.x; t.dy = t.ny - t.y; }
    const vert = t.dx === 0; if (vert !== t.vertical) { t.vertical = vert; t.s.setTexture(this.trainTex(vert)); }
    const px = (t.x + (t.nx - t.x) * t.t) * T + T / 2, py = (t.y + (t.ny - t.y) * t.t) * T + T / 2; t.s.setPosition(px, py).setDepth(py + 6).setFlipX(!vert && t.dx < 0).setFlipY(vert && t.dy < 0); return true;
  }

  // =========================================================== погода, свет, обновление
  updateWeather() {
    const s = this.game_.season; if (this.weatherSeason === s) return; this.weatherSeason = s; this.weather?.destroy(); this.weather = undefined;
    const tex = s === 3 ? 'dot_white' : s === 0 ? 'dot_pink' : s === 2 ? 'dot_orange' : ''; if (!tex || this.game_.settings.quality === 'low') return;
    const w = this.scale.width;
    this.weather = this.add.particles(0, -10, tex, { x: { min: 0, max: Math.max(w, 1200) }, lifespan: 9000, speedY: { min: 25, max: s === 3 ? 60 : 40 }, speedX: { min: -25, max: 25 }, scale: { min: 0.35, max: s === 3 ? 0.9 : 0.8 }, alpha: { start: 0.9, end: 0.2 }, frequency: s === 3 ? 90 : 220, quantity: 1 }).setScrollFactor(0).setDepth(860000);
  }
  updateLight() {
    const g = this.game_; let dayf = 1;
    if (g.settings.daynight) { const raw = -Math.cos(g.tod * Math.PI * 2); dayf = Phaser.Math.Clamp((raw + 0.15) / 0.7, 0, 1); }
    const night = Phaser.Display.Color.ValueToColor(0x56639e), dusk = Phaser.Display.Color.ValueToColor(0xffc79a), white = Phaser.Display.Color.ValueToColor(0xffffff);
    let col: Phaser.Types.Display.ColorObject;
    if (dayf < 0.45) col = Phaser.Display.Color.Interpolate.ColorWithColor(night, dusk, 100, Math.round((dayf / 0.45) * 100)); else col = Phaser.Display.Color.Interpolate.ColorWithColor(dusk, white, 100, Math.round(((dayf - 0.45) / 0.45) * 100 > 100 ? 100 : ((dayf - 0.45) / 0.45) * 100));
    this.overlay.setFillStyle(Phaser.Display.Color.GetColor(col.r, col.g, col.b), 1);
    const glowA = Phaser.Math.Clamp((0.72 - dayf) * 1.7, 0, 1);
    this.views.forEach(v => { if (v.glow) v.glow.setAlpha(glowA * 0.9); });
    this.roadLamps.forEach(a => (a[1] as Phaser.GameObjects.Image).setAlpha(glowA * 0.55));
    this.lastGlow = glowA;
  }
  lastGlow = 0;

  update(_t: number, dms: number) {
    const dt = Math.min(0.1, dms / 1000); this.elapsed += dt; const g = this.game_; if (!g) return;
    // клавиатура
    const k = this.keys; let ax = 0, ay = 0;
    if (k.A.isDown || k.LEFT.isDown) ax -= 1; if (k.D.isDown || k.RIGHT.isDown) ax += 1; if (k.W.isDown || k.UP.isDown) ay -= 1; if (k.S.isDown || k.DOWN.isDown) ay += 1;
    const typing = document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName);
    if ((ax || ay) && !typing) { const sp = 720 / this.cur.z; this.tgt.x += ax * sp * dt; this.tgt.y += ay * sp * dt; this.moved = true; }
    if (Phaser.Input.Keyboard.JustDown(k.ESC)) { this.cancelMode(); this.select(0); }
    if (Phaser.Input.Keyboard.JustDown(k.R) && !typing) this.flipGhost();
    // плавность
    const lerp = 1 - Math.pow(0.0008, dt);
    this.cur.x += (this.tgt.x - this.cur.x) * lerp; this.cur.y += (this.tgt.y - this.cur.y) * lerp; this.cur.z += (this.tgt.z - this.cur.z) * lerp;
    if (Math.abs(this.tgt.z - this.cur.z) < 0.0005) this.cur.z = this.tgt.z;
    this.clampCam(); this.applyView();
    // сезон
    this.refreshSeasonTextures(); this.updateLight(); this.updateWeather();
    // анимации
    const wv = this.cameras.main.worldView;
    for (const s of this.sparkles) { if (s.x < wv.x - 20 || s.x > wv.right + 20 || s.y < wv.y - 20 || s.y > wv.bottom + 20) { continue; } s.setAlpha(Math.max(0, Math.sin(this.elapsed * 1.6 + (s as any).ph)) * 0.8); }
    this.treeImgs.forEach(im => { if (im.x < wv.x - 40 || im.x > wv.right + 40 || im.y < wv.y - 10 || im.y > wv.bottom + 90) return; im.setRotation(Math.sin(this.elapsed * 1.2 + im.x * 0.05) * 0.018); });
    this.smokeT += dt; if (this.smokeT > 0.7) { this.smokeT = 0; this.emitSmoke(wv); }
    this.updateTraffic(dt);
    if (this.hlDirty || this.mode.k === 'build') { this.hlDirty = false; this.drawHighlight(); }
    // выделение
    this.selG.clear(); if (this.selected) { const b = g.buildings.get(this.selected); if (b) { const d = BMAP[b.id], pulse = 0.6 + Math.sin(this.elapsed * 5) * 0.25; this.selG.lineStyle(3, 0xffe27a, pulse); this.selG.strokeRoundedRect(b.x * T - 2, b.y * T - 2, d.w * T + 4, d.h * T + 4, 8); } }
    // самолёт
    if (g.calcCache?.counts.airport) { this.planeT -= dt; if (this.planeT < 0) { this.planeT = 40 + Math.random() * 30; const y = this.cameras.main.worldView.y + 80 + Math.random() * 200; const p = this.add.image(wv.x - 200, y, 'plane').setDepth(870000).setScale(1.3).setAlpha(0.95); this.tweens.add({ targets: p, x: wv.right + 300, duration: 14000, onComplete: () => p.destroy() }); } }
    // облака
    g.update(dt);
    // подсказка режима: ESC
  }
  emitSmoke(wv: Phaser.Geom.Rectangle) {
    this.views.forEach(v => {
      const m = v.meta; if (!m) return; const x0 = v.img.x - v.img.displayWidth / 2, y0 = v.img.y - v.img.displayHeight;
      if (x0 > wv.right || x0 + v.img.displayWidth < wv.x || y0 > wv.bottom || v.img.y < wv.y) return;
      if (m.smoke) { const p = this.add.image(x0 + m.smoke[0], y0 + m.smoke[1], 'puff').setDepth(v.img.depth + 2).setScale(0.35).setAlpha(0.55); this.tweens.add({ targets: p, y: p.y - 34, x: p.x + 10, scale: 1.3, alpha: 0, duration: 2600, onComplete: () => p.destroy() }); }
      if (m.sparkle && !this.game_.paused) { const [sx, sy, sw, sh] = m.sparkle; for (let i = 0; i < 2; i++) { const p = this.add.image(x0 + sx + (Math.random() - 0.5) * sw, y0 + sy + (Math.random() - 0.2) * sh, 'dot_white').setDepth(v.img.depth + 2).setScale(0.5).setAlpha(0.9); this.tweens.add({ targets: p, y: p.y - 10 - Math.random() * 10, alpha: 0, duration: 800, onComplete: () => p.destroy() }); } }
    });
  }
}
void EMAP;

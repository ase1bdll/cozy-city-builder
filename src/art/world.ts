import type { Character, RoadType } from '../types';
import { G, T, ell, fillRR, mk, poly, rng, shade, vgrad, OUT } from './draw';

// ---------------- ТЕРРЕЙН ----------------
export const GRASS: string[][] = [
  ['#a9d98c', '#a0d083', '#b2e094'], ['#94cd78', '#8cc471', '#9dd581'], ['#c4c67e', '#b9bb72', '#cdd088'], ['#e8f0f2', '#dde8ec', '#f1f6f7'],
];
export const WATER_SHALLOW = ['#8fd6e6', '#7fd0e4', '#95d0d6', '#a9cfe0'];
export const WATER_DEEP = ['#5fb8d6', '#4fb0d4', '#6aa8c0', '#7fb0cc'];

export function hash(x: number, y: number, s = 0): number {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177; h ^= h >>> 16;
  return ((h >>> 0) % 100000) / 100000;
}

export function drawTerrainChunk(
  cx: number, cy: number, size: number, season: number,
  kind: (x: number, y: number) => number, W: number, H: number,
): HTMLCanvasElement {
  const { c, g } = mk(size * T, size * T);
  const k = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 1 : kind(x, y));
  for (let ty = 0; ty < size; ty++) for (let tx = 0; tx < size; tx++) {
    const x = cx * size + tx, y = cy * size + ty, px = tx * T, py = ty * T, t = k(x, y);
    const hh = hash(x, y);
    if (t === 1) {
      const shallow = [k(x - 1, y), k(x + 1, y), k(x, y - 1), k(x, y + 1), k(x - 1, y - 1), k(x + 1, y + 1), k(x + 1, y - 1), k(x - 1, y + 1)].some(v => v !== 1);
      g.fillStyle = shallow ? WATER_SHALLOW[season] : WATER_DEEP[season]; g.fillRect(px, py, T, T);
      g.fillStyle = 'rgba(255,255,255,0.10)'; for (let i = 0; i < 3; i++) { const wx = px + hash(x, y, i + 1) * (T - 14), wy = py + hash(x, y, i + 9) * (T - 4); g.fillRect(wx, wy, 10 + hash(x, y, i + 3) * 6, 1.6); }
      g.fillStyle = 'rgba(40,110,150,0.10)'; g.fillRect(px + hh * 20, py + hash(x, y, 4) * 40, 14, 1.5);
      if (season === 3 && !shallow) { g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(px, py, T, T); }
      // пена у берега
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2.2;
      const edge = (nx: number, ny: number, x0: number, y0: number, x1: number, y1: number) => { if (k(nx, ny) !== 1) { g.beginPath(); g.moveTo(px + x0, py + y0); for (let s = 1; s <= 6; s++) g.lineTo(px + x0 + ((x1 - x0) * s) / 6 + (x0 === x1 ? (s % 2 ? 1.5 : -1.5) : 0), py + y0 + ((y1 - y0) * s) / 6 + (y0 === y1 ? (s % 2 ? 1.5 : -1.5) : 0)); g.stroke(); } };
      edge(x, y - 1, 0, 2, T, 2); edge(x, y + 1, 0, T - 2, T, T - 2); edge(x - 1, y, 2, 0, 2, T); edge(x + 1, y, T - 2, 0, T - 2, T);
      continue;
    }
    // суша
    if (t === 2) g.fillStyle = season === 3 ? '#efe9d8' : ['#eadbab', '#ecd9a0', '#e6d09a', '#eeeadb'][season];
    else g.fillStyle = GRASS[season][Math.floor(hh * 3) % 3];
    g.fillRect(px, py, T, T);
    if (t === 2) { g.fillStyle = 'rgba(190,160,100,0.35)'; for (let i = 0; i < 7; i++) g.fillRect(px + hash(x, y, i) * T, py + hash(x, y, i + 20) * T, 2, 1.4); }
    else {
      const gr = season === 3 ? 'rgba(170,190,200,0.45)' : 'rgba(70,130,60,0.38)';
      g.strokeStyle = gr; g.lineWidth = 1.3;
      for (let i = 0; i < 4; i++) { const gx = px + 4 + hash(x, y, i + 30) * (T - 8), gy = py + 6 + hash(x, y, i + 40) * (T - 10); g.beginPath(); g.moveTo(gx - 2, gy); g.lineTo(gx - 1, gy - 4); g.moveTo(gx, gy); g.lineTo(gx, gy - 5); g.moveTo(gx + 2, gy); g.lineTo(gx + 1.5, gy - 3.5); g.stroke(); }
      if (hash(x, y, 77) < 0.12 && (season === 0 || season === 1)) { const fx = px + 8 + hash(x, y, 5) * 32, fy = py + 8 + hash(x, y, 6) * 32; g.fillStyle = ['#fff', '#ffd05a', '#f08aa8', '#c58af0'][Math.floor(hash(x, y, 8) * 4)]; for (let a = 0; a < 5; a++) { g.beginPath(); g.arc(fx + Math.cos(a * 1.256) * 2, fy + Math.sin(a * 1.256) * 2, 1.5, 0, 7); g.fill(); } g.fillStyle = '#f7c948'; g.beginPath(); g.arc(fx, fy, 1.1, 0, 7); g.fill(); }
      if (season === 2 && hash(x, y, 55) < 0.2) { g.fillStyle = ['#d9822b', '#c0502a', '#e3b03a'][Math.floor(hash(x, y, 56) * 3)]; g.fillRect(px + hash(x, y, 57) * 40, py + hash(x, y, 58) * 40, 3, 2); }
      if (season === 3 && hash(x, y, 59) < 0.25) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(px + hash(x, y, 60) * 40 + 4, py + hash(x, y, 61) * 40 + 4, 6, 3, 0, 0, 7); g.fill(); }
    }
    // берег
    const bankCol = t === 2 ? '#d6c28a' : season === 3 ? '#c9d6dc' : '#7fb06a';
    const bank = (nx: number, ny: number, rx: number, ry: number, rw: number, rh: number) => { if (k(nx, ny) === 1) { g.fillStyle = bankCol; g.fillRect(px + rx, py + ry, rw, rh); g.fillStyle = 'rgba(80,60,30,0.2)'; if (rw > rh) g.fillRect(px + rx, py + ry + (ry ? 0 : rh - 1), rw, 1); else g.fillRect(px + rx + (rx ? 0 : rw - 1), py + ry, 1, rh); } };
    bank(x, y - 1, 0, 0, T, 5); bank(x, y + 1, 0, T - 5, T, 5); bank(x - 1, y, 0, 0, 5, T); bank(x + 1, y, T - 5, 0, 5, T);
    // скругление внешних углов
    const corner = (dx: number, dy: number) => { if (k(x + dx, y + dy) === 1 && k(x + dx, y) !== 1 && k(x, y + dy) !== 1) { g.fillStyle = bankCol; g.beginPath(); g.arc(px + (dx > 0 ? T : 0), py + (dy > 0 ? T : 0), 8, 0, 7); g.fill(); } };
    corner(-1, -1); corner(1, -1); corner(-1, 1); corner(1, 1);
  }
  return c;
}

// ---------------- ДОРОГИ ----------------
const ROAD_P: Record<string, { rw: number; col: string; edge: string; side: number }> = {
  street: { rw: 24, col: '#7b7f86', edge: '#e9dfc5', side: 5 },
  wide: { rw: 38, col: '#74787f', edge: '#e9dfc5', side: 4 },
  highway: { rw: 42, col: '#6a6e76', edge: '#bfc3c4', side: 3 },
  footpath: { rw: 14, col: '#ead6a8', edge: '#cdb98a', side: 1.5 },
  bike: { rw: 16, col: '#8dbf8a', edge: '#dfe8d0', side: 2 },
  rail: { rw: 20, col: '#9a948a', edge: '#7a746a', side: 1.5 },
  bridge_s: { rw: 24, col: '#b79f78', edge: '#8e8a84', side: 4 },
  bridge_p: { rw: 14, col: '#c49a60', edge: '#7a5a38', side: 2 },
  bridge_l: { rw: 36, col: '#8d9096', edge: '#c9c3b4', side: 5 },
  bridge_d: { rw: 32, col: '#dde4e6', edge: '#4a9a9a', side: 3 },
};
const arms = (mask: number, rw: number, ext: number): number[][] => {
  const h = rw / 2 + ext, c = T / 2, r: number[][] = [[c - h, c - h, h * 2, h * 2]];
  if (mask & 1) r.push([c - h, 0, h * 2, c]); if (mask & 2) r.push([c, c - h, c, h * 2]);
  if (mask & 4) r.push([c - h, c, h * 2, c]); if (mask & 8) r.push([0, c - h, c, h * 2]);
  return r;
};
function fillArms(g: G, mask: number, rw: number, ext: number, fill: string | CanvasGradient) { g.fillStyle = fill; for (const r of arms(mask, rw, ext)) g.fillRect(r[0], r[1], r[2], r[3]); }

export function drawRoad(type: RoadType, mask: number, cross: boolean): HTMLCanvasElement {
  const { c, g } = mk(T, T);
  const p = ROAD_P[type], m = mask || 0, cc = T / 2;
  const isBridge = type.startsWith('bridge');
  if (isBridge) { // тень на воде
    g.save(); g.translate(2, 4); fillArms(g, m, p.rw + 4, 2, 'rgba(20,60,90,0.28)'); g.restore();
  }
  if (type === 'rail') {
    fillArms(g, m, p.rw, 0, '#aaa398');
    g.save(); g.beginPath(); for (const r of arms(m, p.rw, 0)) g.rect(r[0], r[1], r[2], r[3]); g.clip();
    g.fillStyle = '#6b4a30';
    if (m & 5 || !(m & 10)) for (let y = 3; y < T; y += 7) g.fillRect(cc - 11, y, 22, 3);
    if (m & 10) for (let x = 3; x < T; x += 7) g.fillRect(x, cc - 11, 3, 22);
    g.restore();
    g.strokeStyle = '#d0d4d6'; g.lineWidth = 2;
    const vert = (m & 5) || !(m & 10), hor = m & 10;
    if (vert) { g.beginPath(); g.moveTo(cc - 6, (m & 1) ? 0 : cc - 6); g.lineTo(cc - 6, (m & 4) ? T : cc + 6); g.moveTo(cc + 6, (m & 1) ? 0 : cc - 6); g.lineTo(cc + 6, (m & 4) ? T : cc + 6); g.stroke(); }
    if (hor) { g.beginPath(); g.moveTo((m & 8) ? 0 : cc - 6, cc - 6); g.lineTo((m & 2) ? T : cc + 6, cc - 6); g.moveTo((m & 8) ? 0 : cc - 6, cc + 6); g.lineTo((m & 2) ? T : cc + 6, cc + 6); g.stroke(); }
    return c;
  }
  // обочина / тротуар
  fillArms(g, m, p.rw, p.side, p.edge);
  g.save(); g.strokeStyle = 'rgba(80,60,40,0.3)'; g.lineWidth = 1; g.restore();
  // полотно
  fillArms(g, m, p.rw, 0, p.col);
  if (type === 'footpath') { g.fillStyle = 'rgba(160,130,80,0.35)'; for (const r of arms(m, p.rw, 0)) for (let i = 0; i < 6; i++) g.fillRect(r[0] + hash(r[0], i, 3) * r[2], r[1] + hash(i, r[1], 4) * r[3], 2, 1.5); }
  if (type === 'bike') { g.fillStyle = 'rgba(255,255,255,0.85)'; if (m & 5) for (let y = 4; y < T; y += 10) g.fillRect(cc - 1, y, 2, 5); if (m & 10) for (let x = 4; x < T; x += 10) g.fillRect(x, cc - 1, 5, 2); }
  // разметка
  const dash = (x0: number, y0: number, x1: number, y1: number, col: string, w: number, d = [5, 5]) => { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(d); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); };
  if (type === 'street' || type === 'bridge_s' || type === 'bridge_l' || type === 'wide' || type === 'bridge_d') {
    const lc = type === 'street' || type === 'bridge_s' ? '#f4ecd0' : '#f4ecd0';
    const straightV = (m & 5) === 5 && !(m & 10), straightH = (m & 10) === 10 && !(m & 5);
    const single = m === 1 || m === 4 || m === 2 || m === 8;
    if (m & 1) dash(cc, 0, cc, cc, lc, type === 'wide' ? 1.6 : 1.4);
    if (m & 4) dash(cc, T, cc, cc, lc, type === 'wide' ? 1.6 : 1.4);
    if (m & 8) dash(0, cc, cc, cc, lc, 1.4); if (m & 2) dash(T, cc, cc, cc, lc, 1.4);
    if (type === 'wide' || type === 'bridge_d') { // 4 полосы
      const o = type === 'wide' ? 9 : 8;
      if (m & 1) { dash(cc - o, 0, cc - o, cc, 'rgba(255,255,255,0.5)', 1, [4, 6]); dash(cc + o, 0, cc + o, cc, 'rgba(255,255,255,0.5)', 1, [4, 6]); }
      if (m & 4) { dash(cc - o, T, cc - o, cc, 'rgba(255,255,255,0.5)', 1, [4, 6]); dash(cc + o, T, cc + o, cc, 'rgba(255,255,255,0.5)', 1, [4, 6]); }
      if (m & 8) { dash(0, cc - o, cc, cc - o, 'rgba(255,255,255,0.5)', 1, [4, 6]); dash(0, cc + o, cc, cc + o, 'rgba(255,255,255,0.5)', 1, [4, 6]); }
      if (m & 2) { dash(T, cc - o, cc, cc - o, 'rgba(255,255,255,0.5)', 1, [4, 6]); dash(T, cc + o, cc, cc + o, 'rgba(255,255,255,0.5)', 1, [4, 6]); }
    }
    if (cross && (straightV || straightH) && type !== 'bridge_l' && type !== 'bridge_s') {
      g.fillStyle = 'rgba(255,255,255,0.9)';
      if (straightV) for (let x = cc - p.rw / 2 + 2; x < cc + p.rw / 2 - 2; x += 5) g.fillRect(x, 6, 3, 8);
      if (straightH) for (let y = cc - p.rw / 2 + 2; y < cc + p.rw / 2 - 2; y += 5) g.fillRect(6, y, 8, 3);
    }
    void single;
  }
  if (type === 'highway') {
    const ln = '#e8c040';
    if (m & 1) { dash(cc - 1.5, 0, cc - 1.5, cc, ln, 1.4, [20, 0]); dash(cc + 1.5, 0, cc + 1.5, cc, ln, 1.4, [20, 0]); dash(cc - 10, 0, cc - 10, cc, 'rgba(255,255,255,0.7)', 1, [6, 6]); dash(cc + 10, 0, cc + 10, cc, 'rgba(255,255,255,0.7)', 1, [6, 6]); }
    if (m & 4) { dash(cc - 1.5, T, cc - 1.5, cc, ln, 1.4, [20, 0]); dash(cc + 1.5, T, cc + 1.5, cc, ln, 1.4, [20, 0]); dash(cc - 10, T, cc - 10, cc, 'rgba(255,255,255,0.7)', 1, [6, 6]); dash(cc + 10, T, cc + 10, cc, 'rgba(255,255,255,0.7)', 1, [6, 6]); }
    if (m & 8) { dash(0, cc - 1.5, cc, cc - 1.5, ln, 1.4, [20, 0]); dash(0, cc + 1.5, cc, cc + 1.5, ln, 1.4, [20, 0]); dash(0, cc - 10, cc, cc - 10, 'rgba(255,255,255,0.7)', 1, [6, 6]); dash(0, cc + 10, cc, cc + 10, 'rgba(255,255,255,0.7)', 1, [6, 6]); }
    if (m & 2) { dash(T, cc - 1.5, cc, cc - 1.5, ln, 1.4, [20, 0]); dash(T, cc + 1.5, cc, cc + 1.5, ln, 1.4, [20, 0]); dash(T, cc - 10, cc, cc - 10, 'rgba(255,255,255,0.7)', 1, [6, 6]); dash(T, cc + 10, cc, cc + 10, 'rgba(255,255,255,0.7)', 1, [6, 6]); }
  }
  // мостовые ограждения
  if (isBridge) {
    const h = p.rw / 2 + p.side;
    g.strokeStyle = type === 'bridge_p' ? '#6a4a2a' : type === 'bridge_d' ? '#2f7f7f' : '#6e6a64'; g.lineWidth = type === 'bridge_l' ? 4 : 2.6;
    const side = (a: number, x0: number, y0: number, x1: number, y1: number) => { if (!(m & a)) return; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    // ограждения на сторонах, где нет соединения; вдоль соединений — две линии
    if (m & 1 || m & 4 || !(m & 10)) { const y0 = (m & 1) ? 0 : cc - h, y1 = (m & 4) ? T : cc + h; g.beginPath(); g.moveTo(cc - h, y0); g.lineTo(cc - h, y1); g.moveTo(cc + h, y0); g.lineTo(cc + h, y1); g.stroke(); }
    if (m & 2 || m & 8 || !(m & 5)) { const x0 = (m & 8) ? 0 : cc - h, x1 = (m & 2) ? T : cc + h; g.beginPath(); g.moveTo(x0, cc - h); g.lineTo(x1, cc - h); g.moveTo(x0, cc + h); g.lineTo(x1, cc + h); g.stroke(); }
    void side;
    if (type === 'bridge_p') { g.strokeStyle = 'rgba(80,50,20,0.5)'; g.lineWidth = 1; for (let i = 3; i < T; i += 5) { if (m & 5 || !(m & 10)) { g.beginPath(); g.moveTo(cc - 7, i); g.lineTo(cc + 7, i); g.stroke(); } if (m & 10) { g.beginPath(); g.moveTo(i, cc - 7); g.lineTo(i, cc + 7); g.stroke(); } } }
    if (type === 'bridge_l') { g.fillStyle = '#c9c3b4'; for (const [bx, by] of [[cc - h - 2, cc - h - 2], [cc + h - 3, cc - h - 2], [cc - h - 2, cc + h - 3], [cc + h - 3, cc + h - 3]]) fillRR(g, bx, by, 6, 6, 1, '#d6d0c2', OUT, 1); }
    if (type === 'bridge_d') { for (const bx of [cc - h, cc + h]) { g.fillStyle = '#e8f6f4'; g.fillRect(bx - 1.5, cc - 6, 3, 12); ell(g, bx, cc - 7, 3, 3, '#ffe9a8'); } }
  }
  return c;
}

// ---------------- ЛЮДИ И ТРАНСПОРТ ----------------
export const PERSON_TYPES = ['child', 'student', 'adult', 'elder'] as const;
export function drawPerson(type: string, variant: number, step: number): HTMLCanvasElement {
  const { c, g } = mk(16, 26); const r = rng(variant * 7 + 3);
  const shirts = [['#e58aa8', '#7ab0e0', '#f2c14e'], ['#6fae5a', '#e0603f', '#5a6fb0'], ['#c58af0', '#4aa8a0', '#f08a5a'], ['#9aa0a8', '#b08a6a', '#7a9a7a']][PERSON_TYPES.indexOf(type as any)] || ['#e58aa8'];
  const shirt = shirts[variant % shirts.length], skin = ['#f2d2b4', '#e0b48a', '#c99870', '#f5d9c0'][Math.floor(r() * 4)], hair = type === 'elder' ? '#d8d8d8' : ['#2b1d14', '#6b4a32', '#c88a5a', '#1c1c1c'][Math.floor(r() * 4)];
  const sc = type === 'child' ? 0.78 : 1;
  g.translate(8, 24); g.scale(sc, sc);
  ell(g, 0, 0, 5, 1.8, 'rgba(0,0,0,0.22)');
  const l = step ? 2.2 : -2.2;
  g.fillStyle = type === 'student' ? '#3a4a6a' : '#4a4f66'; g.fillRect(-2.5 + l * 0.4, -8, 2.2, 8); g.fillRect(0.5 - l * 0.4, -8, 2.2, 8);
  fillRR(g, -3.8, -17, 7.6, 10, 2.5, shirt, OUT, 0.8);
  if (type === 'student') fillRR(g, -5.5, -16, 3, 7, 1.5, '#e07a5f', OUT, 0.6);
  g.fillStyle = skin; g.fillRect(-5.6, -15 + l * 0.25, 2, 6); g.fillRect(3.6, -15 - l * 0.25, 2, 6);
  ell(g, 0, -20.5, 4, 4.2, skin, OUT);
  g.fillStyle = hair; g.beginPath(); g.arc(0, -21, 4.3, Math.PI * 1.05, Math.PI * 1.95); g.fill(); if (type !== 'elder' && r() > 0.5) g.fillRect(-4.3, -21, 2, 6);
  if (type === 'elder') { g.strokeStyle = '#7a5a3a'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(6, -10); g.lineTo(7, 0); g.stroke(); }
  g.fillStyle = '#3a2a20'; g.fillRect(-1.8, -21, 1, 1.2); g.fillRect(1, -21, 1, 1.2);
  return c;
}

export type CarKind = 'sedan' | 'taxi' | 'bus' | 'truck' | 'police' | 'ambulance' | 'fire';
export const CAR_COLORS = ['#e07a5f', '#6fa8a6', '#f2c14e', '#7a8fd0', '#f08aa8', '#9ac07a', '#d9d4c8'];
export function drawCar(kind: CarKind, variant: number, vertical: boolean): HTMLCanvasElement {
  const L = kind === 'bus' ? 46 : kind === 'truck' ? 36 : kind === 'fire' ? 38 : 26, Wd = kind === 'bus' ? 17 : 15;
  const col = kind === 'taxi' ? '#f6c83e' : kind === 'bus' ? '#e8935a' : kind === 'truck' ? '#6d8fb0' : kind === 'police' ? '#e8eef4' : kind === 'ambulance' ? '#f6f6f4' : kind === 'fire' ? '#d9453a' : CAR_COLORS[variant % CAR_COLORS.length];
  const w = vertical ? Wd + 4 : L + 4, h = vertical ? L + 6 : Wd + 8;
  const { c, g } = mk(w, h);
  g.translate(w / 2, h / 2);
  if (vertical) {
    ell(g, 1, 2, Wd / 2 + 2, L / 2 + 1, 'rgba(0,0,0,0.2)');
    fillRR(g, -Wd / 2, -L / 2, Wd, L, 4, col, OUT, 1.1);
    fillRR(g, -Wd / 2 + 2, -L / 2 + 4, Wd - 4, 6, 2, '#a6d6ec', null);
    if (kind === 'bus') { for (let i = 0; i < 4; i++) fillRR(g, -Wd / 2 + 2, -L / 2 + 12 + i * 7, Wd - 4, 4, 1, '#a6d6ec', null); g.fillStyle = '#fff'; g.fillRect(-Wd / 2, 0, Wd, 1.4); }
    else if (kind === 'truck') { fillRR(g, -Wd / 2 + 1, -L / 2 + 12, Wd - 2, L - 14, 2, '#e8dcc0', OUT, 1); }
    else { fillRR(g, -Wd / 2 + 3, 2, Wd - 6, 5, 2, shade(col, 0.1), null); fillRR(g, -Wd / 2 + 2, L / 2 - 8, Wd - 4, 4, 2, '#a6d6ec', null); }
    if (kind === 'taxi') { fillRR(g, -3, -1, 6, 3, 1, '#fff', OUT, 0.6); }
    if (kind === 'police' || kind === 'ambulance' || kind === 'fire') { g.fillStyle = kind === 'police' ? '#3a6fd0' : '#e0402f'; g.fillRect(-Wd / 2 + 2, -3, 4, 3); g.fillStyle = '#d04040'; g.fillRect(Wd / 2 - 6, -3, 4, 3); if (kind === 'police') { g.fillStyle = '#3a6fd0'; g.fillRect(-Wd / 2, 8, Wd, 3); } }
  } else {
    ell(g, 0, Wd / 2 + 1, L / 2 + 1, 4, 'rgba(0,0,0,0.22)');
    fillRR(g, -L / 2, -Wd / 2 + 1, L, Wd - 2, 4, col, OUT, 1.1);
    if (kind === 'bus') { for (let i = 0; i < 6; i++) fillRR(g, -L / 2 + 4 + i * 7, -Wd / 2 + 3, 5, 6, 1, '#a6d6ec', null); g.fillStyle = '#fff'; g.fillRect(-L / 2, 2, L, 1.5); }
    else if (kind === 'truck') { fillRR(g, -L / 2, -Wd / 2 - 2, L - 12, Wd + 1, 2, '#e8dcc0', OUT, 1.1); fillRR(g, L / 2 - 11, -Wd / 2 + 1, 11, Wd - 2, 3, col, OUT, 1.1); fillRR(g, L / 2 - 8, -Wd / 2 + 3, 5, 5, 1, '#a6d6ec', null); }
    else { fillRR(g, -L / 2 + 6, -Wd / 2 - 2, L - 14, Wd - 3, 4, shade(col, 0.12), OUT, 1); fillRR(g, -L / 2 + 8, -Wd / 2 - 0.5, L - 18, 6, 2, '#a6d6ec', null); }
    if (kind === 'taxi') fillRR(g, -3, -Wd / 2 - 4, 7, 3, 1, '#fff', OUT, 0.6);
    if (kind === 'police') { g.fillStyle = '#3a6fd0'; g.fillRect(-L / 2 + 4, 0, L - 8, 2.2); fillRR(g, -3, -Wd / 2 - 4, 7, 3, 1, '#d04040', OUT, 0.6); }
    if (kind === 'ambulance') { g.fillStyle = '#e0402f'; g.fillRect(-4, -1, 8, 2); g.fillRect(-1, -4, 2, 8); }
    if (kind === 'fire') { g.fillStyle = '#e8dcc0'; g.fillRect(-L / 2 + 3, -Wd / 2 - 3, L - 16, 2); }
    g.fillStyle = '#2a2a2a'; for (const wx of [-L / 2 + 6, L / 2 - 7]) ell(g, wx, Wd / 2 - 1, 3, 3, '#2a2a2a');
    if (kind === 'bus' || kind === 'truck' || kind === 'fire') ell(g, 0, Wd / 2 - 1, 3, 3, '#2a2a2a');
    g.fillStyle = '#fff6c0'; g.fillRect(L / 2 - 2, -1, 2, 3);
  }
  return c;
}

export function drawTrain(vertical: boolean): HTMLCanvasElement {
  const L = 84, Wd = 17, w = vertical ? Wd + 6 : L, h = vertical ? L : Wd + 8;
  const { c, g } = mk(w, h); g.translate(w / 2, h / 2);
  if (!vertical) {
    ell(g, 0, Wd / 2, L / 2 - 2, 3.5, 'rgba(0,0,0,0.2)'); fillRR(g, -L / 2, -Wd / 2, L, Wd, 5, '#f3efe4', OUT, 1.2);
    g.fillStyle = '#c8694b'; g.fillRect(-L / 2, 2, L, 3.4); g.fillStyle = '#4f8a8a'; g.fillRect(-L / 2, -Wd / 2 + 1.5, L, 2);
    for (let i = 0; i < 9; i++) fillRR(g, -L / 2 + 6 + i * 8.6, -3, 6, 6, 1, '#a6d6ec', null);
    for (let i = 1; i < 3; i++) { g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(-L / 2 + i * (L / 3), -Wd / 2, 1.2, Wd); }
  } else {
    ell(g, 1, 0, Wd / 2 + 2, L / 2, 'rgba(0,0,0,0.2)'); fillRR(g, -Wd / 2, -L / 2, Wd, L, 5, '#f3efe4', OUT, 1.2);
    g.fillStyle = '#4f8a8a'; g.fillRect(-Wd / 2 + 1.5, -L / 2, 2, L); g.fillStyle = '#c8694b'; g.fillRect(2, -L / 2, 3.4, L);
    for (let i = 0; i < 9; i++) fillRR(g, -3, -L / 2 + 6 + i * 8.6, 6, 6, 1, '#a6d6ec', null);
  }
  return c;
}

// ---------------- ПОРТРЕТЫ ----------------
export function drawPortrait(ch: Character, size = 96): HTMLCanvasElement {
  const { c, g } = mk(size, size); const s = size / 96; g.scale(s, s);
  const bg = vgrad(g, 0, 96, shade(ch.shirt, 0.62), shade(ch.shirt, 0.35)); fillRR(g, 0, 0, 96, 96, 16, bg, null);
  g.save(); fillRR(g, 0, 0, 96, 96, 16, 'rgba(255,255,255,0)', null); g.clip();
  ell(g, 48, 108, 40, 30, ch.shirt, 'rgba(0,0,0,0.2)'); g.fillStyle = shade(ch.shirt, 0.25); g.beginPath(); g.moveTo(36, 80); g.lineTo(48, 92); g.lineTo(60, 80); g.fill();
  g.fillStyle = ch.skin; g.fillRect(41, 66, 14, 16);
  const hairBack = () => { g.fillStyle = ch.hair; if (ch.hairStyle === 'long') { fillRR(g, 22, 28, 52, 58, 18, ch.hair, null); } if (ch.hairStyle === 'bun') { ell(g, 48, 18, 11, 10, ch.hair); } };
  hairBack();
  ell(g, 48, 48, 22, 25, ch.skin, 'rgba(90,60,40,0.4)');
  ell(g, 33, 54, 5, 3.5, 'rgba(240,130,130,0.35)'); ell(g, 63, 54, 5, 3.5, 'rgba(240,130,130,0.35)');
  g.fillStyle = ch.hair;
  if (ch.hairStyle === 'short') { g.beginPath(); g.ellipse(48, 36, 23, 15, 0, Math.PI, 0); g.fill(); g.fillRect(25, 33, 5, 10); g.fillRect(66, 33, 5, 10); }
  else if (ch.hairStyle === 'long') { g.beginPath(); g.ellipse(48, 35, 24, 16, 0, Math.PI, 0); g.fill(); g.fillRect(24, 34, 6, 28); g.fillRect(66, 34, 6, 28); }
  else if (ch.hairStyle === 'bun') { g.beginPath(); g.ellipse(48, 35, 23, 14, 0, Math.PI, 0); g.fill(); }
  else if (ch.hairStyle === 'cap') { g.beginPath(); g.ellipse(48, 36, 23, 13, 0, Math.PI, 0); g.fill(); }
  if (ch.hat) { fillRR(g, 24, 26, 48, 14, 7, ch.hat, 'rgba(0,0,0,0.25)', 1); if (ch.hairStyle === 'cap') fillRR(g, 40, 36, 38, 5, 2, shade(ch.hat, -0.15), null); else fillRR(g, 28, 14, 40, 16, 8, ch.hat, 'rgba(0,0,0,0.2)', 1); }
  if (ch.id === 'arman') { g.strokeStyle = '#3a2a20'; g.lineWidth = 1.6; g.strokeRect(33, 44, 12, 9); g.strokeRect(51, 44, 12, 9); g.beginPath(); g.moveTo(45, 48); g.lineTo(51, 48); g.stroke(); }
  g.fillStyle = '#2a1f1a'; ell(g, 39, 49, 2.6, 3.2, '#2a1f1a'); ell(g, 57, 49, 2.6, 3.2, '#2a1f1a'); ell(g, 39.8, 48, 0.9, 0.9, '#fff'); ell(g, 57.8, 48, 0.9, 0.9, '#fff');
  g.strokeStyle = '#a04a3a'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.arc(48, 58, 7, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
  if (ch.id === 'timur' || ch.id === 'daniyar' || ch.id === 'nurlan') { g.fillStyle = shade(ch.hair, 0.0); g.globalAlpha = 0.55; g.beginPath(); g.ellipse(48, 63, 11, 4, 0, 0, Math.PI); g.fill(); g.globalAlpha = 1; }
  g.restore();
  return c;
}
void poly;

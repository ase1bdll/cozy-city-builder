import type { BDef } from '../types';
import { G, LAWN, Meta, OUT, PAVE, PAVE_D, T, bush, ell, fillRR, flowerPatch, mix, mk, plot, poly, rgba, rng, shade, shadow, text, vgrad } from './draw';
import { drawTree, TreeKind } from './nature';

export interface Rendered { c: HTMLCanvasElement; glow: HTMLCanvasElement | null; meta: Meta; }

const TREEY = new Set(['park', 'flowersq', 'playground', 'plaza', 'fountain', 'embank', 'court', 'field', 'pool', 'amuse', 'aqua', 'stadium', 'complex', 'tree_oak', 'tree_pine', 'tree_birch', 'tree_sakura', 'bush', 'house', 'shop', 'row', 'block', 'civic', 'tower', 'parking', 'depot', 'terminal', 'station', 'airport', 'metro', 'factory', 'power']);
export function seasonKey(d: BDef, season: number) { return TREEY.has(d.art.k) ? season : season === 3 ? 3 : 1; }

interface L { W: number; H: number; FH: number; gar: number; fl: number; floors: number; wallH: number; rd: number; bx: number; bw: number; wy: number; wb: number; }
const GENERIC = new Set(['house', 'shop', 'row', 'block', 'civic', 'tower', 'factory']);

function layout(d: BDef, lvl: number): L {
  const A = d.art, W = d.w * T, FH = d.h * T;
  const k = A.k;
  const gar = k === 'block' || k === 'tower' ? 11 : 13;
  let floors = A.floors || 1;
  if (lvl >= 3 && (k === 'house' || k === 'shop' || k === 'row' || k === 'block')) floors += 1;
  if (lvl >= 2 && k === 'civic') floors += 0;
  const fl = k === 'tower' ? 19 : k === 'block' ? 22 : k === 'civic' ? 28 : k === 'factory' ? 30 : 26;
  const wallH = floors * fl + (k === 'shop' || k === 'civic' ? 4 : 0);
  const depth = FH - gar;
  const rs = A.roofStyle || 'flat';
  const rd = rs === 'gable' ? Math.min(34, depth * 0.42 + 8) : rs === 'hip' ? Math.min(30, depth * 0.38 + 6) : rs === 'mansard' ? 26 : rs === 'dome' ? 40 : rs === 'tower' ? 34 : Math.min(16, depth * 0.3 + 4);
  const H = Math.max(FH, gar + wallH + rd + 12);
  const bx = k === 'house' ? 10 : 8;
  return { W, H, FH, gar, fl, floors, wallH, rd, bx, bw: W - bx * 2, wy: H - gar - wallH, wb: H - gar };
}

function win(g: G, m: Meta, x: number, y: number, w: number, h: number, trim: string, shutter?: string, box?: boolean) {
  if (shutter) { g.fillStyle = shutter; g.fillRect(x - 4, y, 3.5, h); g.fillRect(x + w + 0.5, y, 3.5, h); }
  fillRR(g, x - 1.5, y - 1.5, w + 3, h + 3, 2, trim, OUT, 1);
  fillRR(g, x, y, w, h, 1.2, vgrad(g, y, y + h, '#a6d6ec', '#6fa6c8'), 'rgba(40,60,80,0.55)', 0.8);
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.moveTo(x + 1, y + h - 1); g.lineTo(x + w * 0.45, y + 1); g.lineTo(x + w * 0.7, y + 1); g.lineTo(x + 1, y + h * 0.9); g.fill();
  g.fillStyle = trim; g.fillRect(x + w / 2 - 0.6, y, 1.2, h); g.fillRect(x, y + h / 2 - 0.6, w, 1.2);
  if (box) { fillRR(g, x - 2, y + h + 1, w + 4, 4, 1, '#7a5a3a', OUT, 0.7); for (let i = 0; i < 4; i++) { g.fillStyle = ['#f08aa8', '#ffd05a', '#fff', '#e07a5f'][i]; g.beginPath(); g.arc(x + 1.5 + i * (w / 3), y + h + 1, 2, 0, 7); g.fill(); } }
  m.wins.push([x, y, w, h]);
}

function roofShape(g: G, style: string, x0: number, x1: number, yT: number, rd: number, col: string, trim: string, snow: boolean) {
  const dark = shade(col, -0.18), light = shade(col, 0.16);
  if (style === 'gable' || style === 'hip') {
    const inset = style === 'hip' ? 16 : 7;
    poly(g, [[x0 - 5, yT + 2], [x1 + 5, yT + 2], [x1 - inset, yT - rd], [x0 + inset, yT - rd]], vgrad(g, yT - rd, yT, light, col));
    g.save(); g.beginPath(); g.moveTo(x0 - 5, yT + 2); g.lineTo(x1 + 5, yT + 2); g.lineTo(x1 - inset, yT - rd); g.lineTo(x0 + inset, yT - rd); g.clip();
    g.strokeStyle = rgba(dark, 0.45); g.lineWidth = 1;
    for (let y = yT - rd + 5; y < yT + 2; y += 5) { g.beginPath(); g.moveTo(x0 - 6, y); g.lineTo(x1 + 6, y); g.stroke(); }
    for (let r = 0, y = yT - rd + 5; y < yT; y += 5, r++) for (let x = x0 - 4 + (r % 2) * 4; x < x1 + 6; x += 8) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 5); g.stroke(); }
    g.restore();
    g.fillStyle = dark; g.fillRect(x0 - 5, yT - 1, x1 - x0 + 10, 3.5);
    g.fillStyle = trim; g.fillRect(x0 - 5, yT + 2, x1 - x0 + 10, 1.8);
    if (snow) { poly(g, [[x0 + inset - 2, yT - rd], [x1 - inset + 2, yT - rd], [x1 - inset - 6, yT - rd * 0.55], [x0 + inset + 6, yT - rd * 0.55]], '#f6fafc', 'rgba(150,170,190,0.5)'); }
  } else if (style === 'mansard') {
    poly(g, [[x0 - 4, yT + 2], [x1 + 4, yT + 2], [x1 - 4, yT - rd * 0.62], [x0 + 4, yT - rd * 0.62]], vgrad(g, yT - rd, yT, light, shade(col, -0.05)));
    g.fillStyle = rgba(dark, 0.4); for (let y = yT - rd * 0.62 + 4; y < yT; y += 4) g.fillRect(x0, y, x1 - x0, 0.9);
    poly(g, [[x0 + 4, yT - rd * 0.62], [x1 - 4, yT - rd * 0.62], [x1 - 12, yT - rd], [x0 + 12, yT - rd]], light);
    for (let dx = x0 + 18; dx < x1 - 14; dx += 30) { fillRR(g, dx, yT - rd * 0.55, 11, 10, 2, trim); fillRR(g, dx + 2, yT - rd * 0.55 + 2, 7, 6, 1, '#9fd0e8', null); }
    g.fillStyle = trim; g.fillRect(x0 - 4, yT + 2, x1 - x0 + 8, 1.8);
    if (snow) poly(g, [[x0 + 12, yT - rd], [x1 - 12, yT - rd], [x1 - 10, yT - rd * 0.8], [x0 + 10, yT - rd * 0.8]], '#f6fafc', null);
  } else if (style === 'dome') {
    const cx = (x0 + x1) / 2, rr = Math.min((x1 - x0) * 0.32, 30);
    fillRR(g, x0 - 3, yT - 4, x1 - x0 + 6, 7, 2, trim);
    g.fillStyle = col; g.strokeStyle = OUT; g.lineWidth = 1.2; g.beginPath(); g.ellipse(cx, yT - 4, rr, rd - 4, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = rgba(light, 0.7); for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(cx + i * rr * 0.33, yT - 4); g.quadraticCurveTo(cx + i * rr * 0.2, yT - rd, cx, yT - rd + 3); g.stroke(); }
    g.fillStyle = trim; g.fillRect(cx - 1, yT - rd - 7, 2, 8); ell(g, cx, yT - rd - 8, 2.5, 2.5, '#e8c24a');
    if (snow) { g.fillStyle = '#f6fafc'; g.beginPath(); g.ellipse(cx, yT - rd * 0.7, rr * 0.7, rd * 0.28, 0, Math.PI, 0); g.fill(); }
  } else if (style === 'tower') {
    fillRR(g, x0 - 3, yT - 8, x1 - x0 + 6, 10, 2, trim);
    const cx = (x0 + x1) / 2, tw = Math.min(30, (x1 - x0) * 0.34);
    fillRR(g, cx - tw / 2, yT - rd + 4, tw, rd - 6, 1, vgrad(g, yT - rd, yT, shade(trim, 0.04), shade(trim, -0.1)));
    poly(g, [[cx - tw / 2 - 3, yT - rd + 5], [cx + tw / 2 + 3, yT - rd + 5], [cx, yT - rd - 18]], col);
    g.fillStyle = '#e8c24a'; g.fillRect(cx - 0.7, yT - rd - 26, 1.4, 9);
    if (snow) poly(g, [[cx - 8, yT - rd - 5], [cx + 8, yT - rd - 5], [cx, yT - rd - 18]], '#f6fafc', null);
  } else {
    // плоская крыша: парапет + верхняя грань
    const th = rd;
    poly(g, [[x0 - 2, yT + 1], [x1 + 2, yT + 1], [x1 - 4, yT - th], [x0 + 4, yT - th]], snow ? '#f2f7fa' : vgrad(g, yT - th, yT, shade(col, 0.14), col));
    fillRR(g, x0 - 3, yT - 1, x1 - x0 + 6, 5, 1.5, trim);
  }
}

function drawBody(g: G, d: BDef, lvl: number, o: { snow: boolean; season: number }, m: Meta): L {
  const A = d.art, k = A.k, Ly = layout(d, lvl), { W, H, FH, gar, fl, floors, wallH, rd, bx, bw, wy, wb } = Ly;
  const r = rng(A.seed || 1);
  const wall = A.wall || '#eee', trim = A.trim || '#fff', roofC = A.roof || '#a66', acc = A.accent || A.awning || '#c66';
  const isShop = k === 'shop';
  plot(g, W, FH, A.seed || 1, k === 'factory' || k === 'power' ? '#b9c9a6' : LAWN, gar - 1);
  shadow(g, W / 2, wb + 2, bw / 2 + 4, 5, 0.25);

  const units = k === 'row' ? 3 : 1;
  const uw = bw / units;
  for (let u = 0; u < units; u++) {
    const ux = bx + u * uw;
    const wc = k === 'row' ? [wall, mix(wall, '#a8d0e0', 0.55), mix(wall, '#f8d878', 0.6)][u % 3] : wall;
    const rc = k === 'row' ? [roofC, shade(roofC, 0.16), shade(roofC, -0.14)][u % 3] : roofC;
    // стена
    fillRR(g, ux, wy, uw, wallH, 2, vgrad(g, wy, wb, shade(wc, 0.07), shade(wc, -0.07)));
    g.fillStyle = 'rgba(90,60,40,0.14)'; g.fillRect(ux + 1, wy, uw - 2, 5); // тень от крыши
    if (A.stripes) { g.fillStyle = A.accent || '#e07a5f'; g.fillRect(ux, wy + wallH * 0.55, uw, 5); }
    if (k === 'tower') { g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(ux + uw * 0.2, wy, uw * 0.18, wallH); }
    // кирпичная фактура на фабрике
    if (k === 'factory') { g.fillStyle = 'rgba(120,70,50,0.12)'; for (let yy = wy + 3; yy < wb; yy += 5) g.fillRect(ux, yy, uw, 1); }
    // окна
    const ncols = Math.max(1, Math.round(uw / (k === 'tower' ? 15 : k === 'block' ? 24 : 31)));
    const cell = uw / ncols;
    const ww = Math.min(k === 'tower' ? 9 : 14, cell * 0.5), wh = Math.min(fl * 0.5, k === 'tower' ? 10 : 15);
    const doorCol = Math.floor(ncols / 2);
    for (let f = 0; f < floors; f++) {
      const fy = wb - (f + 1) * fl - (isShop || k === 'civic' ? 2 : 0) + (fl - wh) / 2 - 1;
      for (let c = 0; c < ncols; c++) {
        const wx = ux + c * cell + (cell - ww) / 2;
        if (f === 0 && c === doorCol) continue;
        if (f === 0 && isShop) { // витрина
          const sw = cell * 0.78; if (ncols >= 2 || u === 0) win(g, m, ux + c * cell + (cell - sw) / 2, wb - fl + 5, sw, fl * 0.55, trim);
          continue;
        }
        const shutter = k === 'house' || k === 'row' ? shade(A.roof || '#6a8', 0.1) : undefined;
        win(g, m, wx, fy, ww, wh, trim, shutter && ncols < 4 ? shutter : undefined, (A.flowers && f > 0 && k !== 'block') || (A.flowers && k === 'house' && f === 0));
        if (A.balcony && f > 0 && (k === 'block' || k === 'house' || k === 'row') && ww >= 9) {
          const by = fy + wh + 2;
          fillRR(g, wx - 3, by, ww + 6, 3.2, 1, shade(wc, -0.14), OUT, 0.6);
          g.strokeStyle = trim; g.lineWidth = 1; g.beginPath(); for (let bxx = wx - 2; bxx <= wx + ww + 2; bxx += 3) { g.moveTo(bxx, by - 3); g.lineTo(bxx, by); } g.stroke();
          g.fillStyle = '#6ea65a'; g.fillRect(wx - 2, by - 3.5, ww + 4, 2); g.fillStyle = '#f08aa8'; g.fillRect(wx + 1, by - 4, 2, 2); g.fillStyle = '#ffd05a'; g.fillRect(wx + ww - 3, by - 4, 2, 2);
        }
      }
    }
    // дверь
    const dx = ux + doorCol * cell + cell / 2;
    const dw = k === 'tower' || k === 'block' ? 15 : 13, dh = fl * 0.72;
    if (k !== 'civic' && k !== 'factory') {
      fillRR(g, dx - dw / 2 - 1.5, wb - dh - 1.5, dw + 3, dh + 1.5, 2, trim, OUT, 1);
      fillRR(g, dx - dw / 2, wb - dh, dw, dh, 2, k === 'tower' ? vgrad(g, wb - dh, wb, '#a6d6ec', '#5f94b4') : A.door || '#7a5a3a', OUT, 0.9);
      if (k !== 'tower') { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(dx, wb - dh, dw / 2, dh); ell(g, dx + dw / 4 + 1.5, wb - dh * 0.45, 1.2, 1.2, '#f0d890'); }
      m.lights.push([dx + dw / 2 + 4, wb - dh - 2, 7]);
    }
    // крыша
    const rs = A.roofStyle || 'flat';
    const topY = wy;
    if (k === 'row') roofShape(g, 'gable', ux + 1, ux + uw - 1, topY, Math.min(26, rd), rc, trim, o.snow);
    else if (k === 'shop' && rs === 'flat') roofShape(g, 'flat', ux, ux + uw, topY, rd, rc, trim, o.snow);
    else roofShape(g, rs, ux, ux + uw, topY, rd, rc, trim, o.snow);
    if (k === 'row') { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(ux + uw - 1, wy - 6, 1.5, wallH + 6); }
  }

  // трубы и дым
  if (A.chimney) {
    const cx = bx + bw * 0.74;
    fillRR(g, cx, wy - rd - 6, 8, rd * 0.7 + 8, 1, '#a65f4a', OUT, 1); fillRR(g, cx - 1.5, wy - rd - 8, 11, 4, 1, '#8a4a3a', OUT, 1);
    m.smoke = [cx + 4, wy - rd - 10];
  }
  // навес магазина
  if (isShop) {
    const aw = A.awning || '#d66', ay = wb - fl - 2, ax = bx + 3, aW = bw - 6, ah = 10 + (lvl >= 2 ? 2 : 0);
    const n = Math.max(4, Math.round(aW / 9)), sw = aW / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? '#fffaf0' : aw; g.beginPath(); g.moveTo(ax + i * sw, ay); g.lineTo(ax + (i + 1) * sw, ay); g.lineTo(ax + (i + 1) * sw + 1, ay + ah); g.arc(ax + i * sw + sw / 2 + 0.5, ay + ah, sw / 2, 0, Math.PI); g.closePath(); g.fill();
    }
    g.strokeStyle = OUT; g.lineWidth = 1; g.strokeRect(ax, ay, aW, 2.5);
    if (A.sign) {
      const sw2 = Math.min(bw - 8, A.sign.length * 6.4 + 14);
      fillRR(g, W / 2 - sw2 / 2, ay - 15, sw2, 13, 3, lvl >= 3 ? '#e8c24a' : '#6b4a3a', OUT, 1);
      g.save(); g.shadowColor = 'rgba(0,0,0,0.3)'; g.shadowBlur = 0; g.shadowOffsetY = 1; text(g, A.sign, W / 2, ay - 8.5, A.sign.length > 8 ? 8 : 9.5, lvl >= 3 ? '#5a3a1a' : '#fff1d0'); g.restore();
    }
  } else if (A.sign && (k === 'civic' || k === 'block' || k === 'tower')) {
    const sw2 = Math.min(bw - 10, A.sign.length * 6.8 + 14), sy = wb - fl * 1.0 - 10;
    fillRR(g, W / 2 - sw2 / 2, sy, sw2, 13, 3, '#4a3a30', OUT, 1); text(g, A.sign, W / 2, sy + 6.8, A.sign.length > 8 ? 8 : 9.5, '#ffe9b0');
  }
  // колонны / портик
  if (k === 'civic') {
    const cx = W / 2, pw = Math.min(bw * 0.62, 70);
    if (A.cols) {
      poly(g, [[cx - pw / 2 - 3, wb - fl - 1], [cx + pw / 2 + 3, wb - fl - 1], [cx, wb - fl - 16]], trim);
      fillRR(g, cx - pw / 2 - 2, wb - fl - 1, pw + 4, 4, 1, trim);
      const nc = 4; for (let i = 0; i < nc; i++) { const px = cx - pw / 2 + (i * pw) / (nc - 1); g.fillStyle = vgrad(g, 0, 1, trim, trim) as any; fillRR(g, px - 2.5, wb - fl + 3, 5, fl - 3, 1, shade(trim, -0.04), OUT, 0.8); }
    }
    fillRR(g, cx - 12, wb - fl * 0.78, 24, fl * 0.78, 2, A.door || '#7a4a3a', OUT, 1); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(cx, wb - fl * 0.78, 12, fl * 0.78);
    for (let i = 0; i < 3; i++) fillRR(g, cx - 18 + i * 1.5, wb + i * 2 - 2, 36 - i * 3, 3, 0, shade(PAVE, -0.05 * i), OUT, 0.6);
    m.lights.push([cx - 14, wb - 14, 7], [cx + 14, wb - 14, 7]);
    if (A.clock) { const cyy = wy - rd * 0.5; ell(g, cx, cyy, 8, 8, '#fffdf2', OUT); g.strokeStyle = '#3a2a20'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(cx, cyy); g.lineTo(cx, cyy - 5); g.moveTo(cx, cyy); g.lineTo(cx + 3.5, cyy + 1.5); g.stroke(); }
    if (A.arch) { const fy = wy - rd - 16; g.fillStyle = '#5a3a2a'; g.fillRect(bx + 8, fy, 1.3, 16); poly(g, [[bx + 9, fy], [bx + 24, fy + 4], [bx + 9, fy + 8]], '#d96c8c', null); }
  }
  // антенна
  if (A.antenna) { const cx = W / 2; g.fillStyle = '#8a9aa0'; g.fillRect(cx - 0.8, wy - rd - 28, 1.6, 26); ell(g, cx, wy - rd - 29, 2, 2, '#e05050'); m.lights.push([cx, wy - rd - 29, 6]); }
  // терраса на крыше / оборудование
  if ((k === 'block' || k === 'tower') && A.roofStyle === 'flat') {
    fillRR(g, bx + 8, wy - rd * 0.75, 14, 6, 1, '#9aa5a8', OUT, 0.8); fillRR(g, bx + bw - 28, wy - rd * 0.7, 12, 5, 1, '#9aa5a8', OUT, 0.8);
    if (A.terrace) { for (let i = 0; i < 4; i++) bush(g, bx + 30 + i * 14, wy - rd * 0.35, 0.8); }
  }
  if (k === 'tower') {
    // стеклянные полосы
    g.fillStyle = 'rgba(255,255,255,0.06)'; for (let i = 0; i < floors; i++) g.fillRect(bx, wb - (i + 1) * fl + fl - 2, bw, 1);
  }
  // арка/козырёк у входа
  if (A.arch && k !== 'civic') { fillRR(g, W / 2 - 20, wb - fl * 0.95 - 4, 40, 4, 2, A.accent || '#d9a441', OUT, 1); }
  // кадки с цветами и кусты
  if (A.flowers) {
    flowerPatch(g, 6, FH - 3, 18, (A.seed || 1) + 3); flowerPatch(g, W - 26, FH - 3, 18, (A.seed || 1) + 4);
    if (lvl >= 2) { bush(g, 6, FH - 1, 0.9, '#6fae5a'); bush(g, W - 7, FH - 1, 0.9, '#6fae5a'); }
  } else { bush(g, 7, FH - 1, 0.9); bush(g, W - 8, FH - 1, 0.9); }
  // уровень 2+: фонарики-гирлянды и вазоны
  if (lvl >= 2 && (isShop || k === 'house' || k === 'row')) {
    g.strokeStyle = 'rgba(80,60,40,0.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(bx, wb - fl + 3); g.quadraticCurveTo(W / 2, wb - fl + 11, bx + bw, wb - fl + 3); g.stroke();
    for (let i = 1; i < 8; i++) { const tt = i / 8, px = bx + bw * tt, py = (wb - fl + 3) * (1 - tt) * (1 - tt) + 2 * (wb - fl + 11) * tt * (1 - tt) + (wb - fl + 3) * tt * tt; ell(g, px, py + 1, 1.6, 1.6, '#ffe08a'); m.lights.push([px, py + 1, 5]); }
  }
  // терраса кафе
  if (A.terrace) {
    for (let i = 0; i < Math.max(2, Math.floor(d.w * 0.9)); i++) {
      const tx = 14 + i * Math.min(34, (W - 28) / Math.max(1, d.w * 0.9)), ty = FH - 5;
      ell(g, tx, ty + 3, 8, 3, 'rgba(0,0,0,0.12)'); fillRR(g, tx - 1, ty - 7, 2, 9, 0, '#7a5a3a', null);
      ell(g, tx, ty - 8, 9, 4, i % 2 ? '#fffaf0' : A.awning || '#d66', OUT);
      ell(g, tx - 11, ty + 1, 2.4, 2.4, '#8a5a3a'); ell(g, tx + 11, ty + 1, 2.4, 2.4, '#8a5a3a');
    }
  }
  // флаг на ур.3
  if (lvl >= 3) { const fx = bx + 6, fy = wy - rd - 14; g.fillStyle = '#5a3a2a'; g.fillRect(fx, fy, 1.4, 16); poly(g, [[fx + 1.4, fy], [fx + 12, fy + 3.5], [fx + 1.4, fy + 7]], '#f2c14e', 'rgba(90,60,20,0.5)', 0.8); m.flag = [fx + 6, fy + 3.5]; }
  return Ly;
}

// ---------------------------------------------------------------------------------------------
// Специальные объекты
function pathCurve(g: G, pts: number[][], w: number, col = PAVE) {
  g.strokeStyle = shade(col, -0.18); g.lineWidth = w + 2; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
  g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
}
function benchSmall(g: G, x: number, y: number) { ell(g, x, y + 2, 8, 2.5, 'rgba(0,0,0,0.15)'); fillRR(g, x - 7, y - 6, 14, 3, 1, '#9a6a3f', OUT, 0.8); fillRR(g, x - 7, y - 3, 14, 3, 1, '#b8814c', OUT, 0.8); g.fillStyle = '#5a4030'; g.fillRect(x - 6, y, 1.5, 3); g.fillRect(x + 4.5, y, 1.5, 3); }
function lampPost(g: G, x: number, y: number, m: Meta) { g.fillStyle = '#4a4f52'; g.fillRect(x - 1, y - 24, 2, 24); fillRR(g, x - 3, y - 29, 6, 6, 2, '#ffe9a8', '#4a4f52', 1); fillRR(g, x - 4, y - 31, 8, 3, 1, '#4a4f52', null); ell(g, x, y, 3, 1.5, 'rgba(0,0,0,0.2)'); m.lights.push([x, y - 26, 16]); }
function person(g: G, x: number, y: number, shirt: string, hair = '#4a3020') { ell(g, x, y + 1, 3.5, 1.3, 'rgba(0,0,0,0.2)'); fillRR(g, x - 2.5, y - 8, 5, 8, 1.5, shirt, OUT, 0.6); ell(g, x, y - 11, 2.8, 2.8, '#f0cfae', OUT); g.fillStyle = hair; g.beginPath(); g.arc(x, y - 11.5, 2.9, Math.PI, 0); g.fill(); }
function carTop(g: G, x: number, y: number, col: string, flipH = false) {
  g.save(); g.translate(x, y); if (flipH) g.scale(-1, 1);
  ell(g, 0, 6, 11, 3, 'rgba(0,0,0,0.2)'); fillRR(g, -11, -4, 22, 9, 3, col, OUT, 1); fillRR(g, -6, -9, 12, 6, 2, shade(col, 0.1), OUT, 1); fillRR(g, -4.5, -8, 9, 4, 1, '#a6d6ec', null);
  ell(g, -6.5, 5, 2.6, 2.6, '#333'); ell(g, 6.5, 5, 2.6, 2.6, '#333'); g.restore();
}

function special(g: G, d: BDef, lvl: number, o: { snow: boolean; season: number }, m: Meta): number {
  const A = d.art, k = A.k, W = d.w * T, FH = d.h * T, r = rng(A.seed || 1), s = o.season;
  const tre = (x: number, y: number, kind: TreeKind, sz = 1) => drawTree(g, x, y, kind, s, sz, Math.floor(x * 7 + y));
  let H = FH;
  const flat = () => plot(g, W, H, A.seed || 1, LAWN, 6);
  switch (k) {
    case 'park': {
      plot(g, W, H, A.seed!, '#9fd07e', 6);
      pathCurve(g, [[6, H - 8], [W * 0.4, H * 0.62], [W * 0.62, H * 0.5], [W - 6, H * 0.3]], 9);
      if (lvl >= 2) { ell(g, W * 0.7, H * 0.78, 14, 7, '#7fc4dc', 'rgba(40,90,110,0.6)'); ell(g, W * 0.66, H * 0.76, 5, 2, 'rgba(255,255,255,0.5)'); m.sparkle = [W * 0.7, H * 0.78, 24, 10]; }
      tre(16, H * 0.5, 'oak', 1.1); tre(W - 16, H * 0.42, 'birch', 1); tre(W * 0.45, H * 0.3, 'oak', 0.95); tre(18, H - 12, 'sakura', 0.95);
      benchSmall(g, W * 0.46, H * 0.62); flowerPatch(g, W * 0.52, H - 8, 20, 4); bush(g, W - 12, H - 6, 0.9);
      break;
    }
    case 'flowersq': {
      plot(g, W, H, A.seed!, '#a8d488', 6);
      const cols = [['#f08aa8', '#ffd05a'], ['#c58af0', '#fff'], ['#ff9a6a', '#ffe08a'], ['#7ad0f0', '#fff']];
      for (let i = 0; i < 4; i++) { const cx = W * (i % 2 ? 0.74 : 0.26), cy = H * (i < 2 ? 0.34 : 0.7); ell(g, cx, cy, 15, 9, '#8a6a4a', OUT); ell(g, cx, cy - 1, 13, 7.5, '#6ea65a'); for (let j = 0; j < 18; j++) { g.fillStyle = cols[i][j % 2]; g.beginPath(); g.arc(cx + (r() - 0.5) * 24, cy + (r() - 0.5) * 12 - 1, 1.8, 0, 7); g.fill(); } }
      pathCurve(g, [[W / 2, 4], [W / 2, H - 4]], 6); pathCurve(g, [[4, H / 2], [W - 4, H / 2]], 6);
      ell(g, W / 2, H / 2, 5, 3, '#eadfc4', OUT); lampPost(g, W / 2, H / 2 + 2, m);
      break;
    }
    case 'playground': {
      plot(g, W, H, A.seed!, '#a8d488', 6);
      ell(g, W * 0.5, H * 0.72, W * 0.42, 14, '#efdcae', 'rgba(140,110,60,0.5)');
      // горка
      poly(g, [[16, H * 0.62], [34, H * 0.35], [42, H * 0.35], [26, H * 0.66]], '#e0603f'); fillRR(g, 30, H * 0.32, 14, 5, 2, '#f2c14e'); g.fillStyle = '#8a5a3a'; g.fillRect(34, H * 0.35, 2, H * 0.3);
      // качели
      g.strokeStyle = '#3a6fa8'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(W - 44, H * 0.7); g.lineTo(W - 36, H * 0.3); g.lineTo(W - 18, H * 0.3); g.lineTo(W - 10, H * 0.7); g.stroke();
      g.strokeStyle = '#555'; g.lineWidth = 1; g.beginPath(); g.moveTo(W - 31, H * 0.3); g.lineTo(W - 31, H * 0.55); g.moveTo(W - 23, H * 0.3); g.lineTo(W - 23, H * 0.55); g.stroke(); fillRR(g, W - 35, H * 0.55, 16, 3, 1, '#e0603f', OUT, 0.8);
      person(g, W * 0.5, H * 0.8, '#7ab0e0'); person(g, W * 0.6, H * 0.84, '#f08aa8');
      bush(g, 8, H - 4); bush(g, W - 8, H - 4); benchSmall(g, W * 0.3, H - 8);
      break;
    }
    case 'fountain': {
      plot(g, W, H, A.seed!, '#d9ceb2', 6); g.fillStyle = 'rgba(160,140,100,0.3)'; for (let x = 0; x < W; x += 12) g.fillRect(x, 0, 1, H); for (let y = 0; y < H; y += 12) g.fillRect(0, y, W, 1);
      const cx = W / 2, cy = H * 0.62;
      ell(g, cx, cy + 4, 30, 14, '#9a9a98', OUT); ell(g, cx, cy + 2, 27, 12, '#7fc7e0', 'rgba(40,90,110,0.6)');
      ell(g, cx, cy - 2, 11, 5, '#cfd2d0', OUT); fillRR(g, cx - 3, cy - 22, 6, 22, 2, '#cfd2d0', OUT, 1); ell(g, cx, cy - 22, 9, 3.5, '#cfd2d0', OUT); ell(g, cx, cy - 23, 7, 2.5, '#7fc7e0');
      g.strokeStyle = 'rgba(220,245,255,0.9)'; g.lineWidth = 1.6; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(cx, cy - 27); g.quadraticCurveTo(cx + i * 8, cy - 40, cx + i * 14, cy - 10 + Math.abs(i)); g.stroke(); }
      m.sparkle = [cx, cy - 20, 40, 30]; flowerPatch(g, 6, H - 4, 16, 3); flowerPatch(g, W - 22, H - 4, 16, 5);
      break;
    }
    case 'plaza': {
      plot(g, W, H, A.seed!, '#e2d6b8', 6);
      for (let y = 4; y < H - 4; y += 12) for (let x = 4; x < W - 4; x += 12) { g.fillStyle = ((x + y) / 12) % 2 < 1 ? 'rgba(190,165,120,0.28)' : 'rgba(255,255,255,0.22)'; g.fillRect(x, y, 12, 12); }
      const cx = W / 2; ell(g, cx, H * 0.55, 34, 16, '#c9b98f', OUT);
      // часы-башня
      fillRR(g, cx - 8, H * 0.18, 16, H * 0.4, 2, '#e8dcc0', OUT, 1.2); poly(g, [[cx - 11, H * 0.18], [cx + 11, H * 0.18], [cx, H * 0.18 - 14]], '#6d8f7a'); ell(g, cx, H * 0.3, 6, 6, '#fffdf2', OUT);
      g.strokeStyle = '#3a2a20'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx, H * 0.3); g.lineTo(cx, H * 0.3 - 4); g.moveTo(cx, H * 0.3); g.lineTo(cx + 3, H * 0.3 + 1); g.stroke();
      benchSmall(g, 28, H * 0.72); benchSmall(g, W - 28, H * 0.72); lampPost(g, 14, H - 12, m); lampPost(g, W - 14, H - 12, m);
      bush(g, 10, H * 0.3, 1); bush(g, W - 10, H * 0.3, 1); flowerPatch(g, cx - 10, H - 8, 20, 6); person(g, W * 0.3, H * 0.52, '#e58aa8'); person(g, W * 0.68, H * 0.62, '#7ab0e0');
      if (lvl >= 2) { for (let i = 0; i < 9; i++) { const px = 8 + i * (W - 16) / 8, py = 10 + Math.sin(i / 8 * Math.PI) * 8; ell(g, px, py, 2.2, 2.2, ['#f08aa8', '#ffd05a', '#7ad0f0'][i % 3]); } }
      break;
    }
    case 'court': {
      plot(g, W, H, A.seed!, '#a8d488', 6);
      fillRR(g, 8, 10, W - 16, H - 22, 3, '#d98a5a', '#fff', 1.5); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.5; g.strokeRect(14, 16, W - 28, H - 34); g.beginPath(); g.moveTo(W / 2, 16); g.lineTo(W / 2, H - 18); g.stroke(); g.beginPath(); g.arc(W / 2, H / 2 - 1, 9, 0, 7); g.stroke();
      g.fillStyle = '#555'; g.fillRect(W / 2 - 1, 4, 2, 10); fillRR(g, W / 2 - 7, 3, 14, 7, 1, '#fff', OUT, 1); g.strokeStyle = '#e0603f'; g.lineWidth = 2; g.beginPath(); g.arc(W / 2, 10, 3.5, 0, Math.PI); g.stroke();
      g.strokeStyle = 'rgba(80,90,100,0.55)'; g.lineWidth = 1; for (let x = 8; x < W - 8; x += 4) { g.beginPath(); g.moveTo(x, H - 12); g.lineTo(x, H - 4); g.stroke(); } g.strokeRect(8, H - 12, W - 16, 8);
      person(g, W * 0.36, H * 0.55, '#e0603f'); person(g, W * 0.64, H * 0.6, '#3a6fa8'); ell(g, W * 0.5, H * 0.45, 2.6, 2.6, '#f2994a', OUT);
      break;
    }
    case 'field': {
      plot(g, W, H, A.seed!, '#a8d488', 6);
      const fy = 22, fh = H - 40;
      fillRR(g, 8, fy, W - 16, fh, 4, '#7fbf5f', 'rgba(255,255,255,0.9)', 1.6);
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)'; g.fillRect(8 + i * ((W - 16) / 8), fy, (W - 16) / 8, fh); }
      g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 1.6; g.strokeRect(12, fy + 4, W - 24, fh - 8); g.beginPath(); g.moveTo(W / 2, fy + 4); g.lineTo(W / 2, fy + fh - 4); g.stroke(); g.beginPath(); g.arc(W / 2, fy + fh / 2, 12, 0, 7); g.stroke();
      g.strokeRect(12, fy + fh / 2 - 12, 14, 24); g.strokeRect(W - 26, fy + fh / 2 - 12, 14, 24);
      fillRR(g, 6, fy + fh / 2 - 8, 6, 16, 1, 'rgba(255,255,255,0.35)', '#fff', 1.2); fillRR(g, W - 12, fy + fh / 2 - 8, 6, 16, 1, 'rgba(255,255,255,0.35)', '#fff', 1.2);
      fillRR(g, 10, 3, W - 20, 15, 2, '#d9cfc0', OUT, 1); for (let x = 14; x < W - 14; x += 7) { g.fillStyle = ['#e0603f', '#3a6fa8', '#f2c14e'][Math.floor(r() * 3)]; g.fillRect(x, 8, 4, 4); }
      lampPost(g, 8, H - 6, m); lampPost(g, W - 8, H - 6, m); ell(g, W * 0.45, fy + fh * 0.55, 2.4, 2.4, '#fff', OUT);
      person(g, W * 0.4, fy + fh * 0.6, '#e0603f'); person(g, W * 0.6, fy + fh * 0.45, '#3a6fa8');
      break;
    }
    case 'embank': {
      plot(g, W, H, A.seed!, '#e2d6b8', 6);
      for (let x = 6; x < W - 6; x += 12) { g.fillStyle = 'rgba(190,165,120,0.3)'; g.fillRect(x, 16, 1, H - 32); }
      for (const yy of [8, H - 10]) { g.fillStyle = '#c9c4b8'; g.fillRect(4, yy, W - 8, 3); g.fillStyle = '#9a958a'; for (let x = 6; x < W - 6; x += 8) g.fillRect(x, yy - 3, 2, 6); }
      pathCurve(g, [[10, H / 2], [W / 2, H / 2 - 3], [W - 10, H / 2]], 6, '#f2e6c8');
      for (let i = 0; i < 3; i++) lampPost(g, 20 + i * (W - 40) / 2, H - 14, m);
      benchSmall(g, W * 0.3, 24); benchSmall(g, W * 0.7, 24); flowerPatch(g, W * 0.45, 22, 22, 9); tre(W - 12, 26, 'sakura', 0.8); person(g, W * 0.55, H * 0.55, '#e58aa8'); person(g, W * 0.2, H * 0.6, '#7ab0e0');
      break;
    }
    case 'pool': {
      plot(g, W, H, A.seed!, '#e4d9c0', 6);
      fillRR(g, 12, 18, W - 24, H - 42, 8, '#cfd3d4', OUT, 1.4); fillRR(g, 16, 22, W - 32, H - 50, 6, vgrad(g, 22, H - 28, '#8fd8ee', '#5cb8d8'), 'rgba(40,90,110,0.6)', 1.2);
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.2; for (let i = 1; i < 4; i++) { const y = 22 + ((H - 50) * i) / 4; g.beginPath(); g.moveTo(18, y); g.lineTo(W - 18, y); g.stroke(); }
      m.sparkle = [W / 2, H / 2 - 8, W - 40, H - 60];
      fillRR(g, 22, H - 20, 22, 7, 2, '#f2c14e', OUT, 1); fillRR(g, W - 50, H - 20, 22, 7, 2, '#7ad0f0', OUT, 1);
      ell(g, W - 22, 12, 9, 4, '#e0603f', OUT); g.fillStyle = '#7a5a3a'; g.fillRect(W - 23, 12, 2, 12);
      person(g, W * 0.5, 36, '#e58aa8'); bush(g, 8, H - 4); bush(g, W - 8, 10);
      break;
    }
    case 'complex': {
      plot(g, W, H, A.seed!, '#b6d8a0', 6);
      const bh = 48; fillRR(g, 12, H - 16 - bh, W * 0.62, bh, 3, vgrad(g, 0, 1, '#e8e0cf', '#d6cdb8'), OUT, 1.3);
      g.fillStyle = '#4a7a8a'; g.beginPath(); g.ellipse(12 + W * 0.31, H - 16 - bh, W * 0.31, 24, 0, Math.PI, 0); g.fill(); g.strokeStyle = OUT; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.3)'; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(12 + (i * W * 0.62) / 8, H - 16 - bh); g.quadraticCurveTo(12 + W * 0.31, H - 16 - bh - 26, 12 + (i * W * 0.62) / 8, H - 16 - bh); g.stroke(); }
      for (let i = 0; i < 6; i++) win(g, m, 20 + i * (W * 0.62 - 16) / 6, H - 16 - bh + 16, 14, 14, '#fff');
      fillRR(g, 12 + W * 0.31 - 14, H - 16 - 22, 28, 22, 2, '#3a5a6a', OUT, 1); text(g, 'СПОРТ', 12 + W * 0.31, H - 16 - bh + 7, 8, '#fff');
      // дорожка
      const tx = W * 0.82, ty = H * 0.55; ell(g, tx, ty, W * 0.14, H * 0.32, '#d98a5a', '#fff'); ell(g, tx, ty, W * 0.08, H * 0.2, '#7fbf5f', '#fff');
      tre(W - 10, H - 6, 'oak', 0.8); bush(g, 8, H - 4);
      return H;
    }
    case 'stadium': {
      H = FH; const cx = W / 2, cy = FH / 2 - 2;
      plot(g, W, FH, A.seed!, '#c9d4b4', 6);
      ell(g, cx, cy + 6, W * 0.48, FH * 0.44, '#b9b4a8', OUT); ell(g, cx, cy, W * 0.48, FH * 0.44, '#d9d2c2', OUT); ell(g, cx, cy - 4, W * 0.4, FH * 0.34, '#c4413a'); ell(g, cx, cy - 6, W * 0.36, FH * 0.29, '#e6e0d0');
      ell(g, cx, cy - 8, W * 0.31, FH * 0.24, '#7fbf5f', '#fff'); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(cx, cy - 8 - FH * 0.24); g.lineTo(cx, cy - 8 + FH * 0.24); g.stroke(); g.beginPath(); g.arc(cx, cy - 8, 10, 0, 7); g.stroke();
      for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; g.fillStyle = ['#e0603f', '#3a6fa8', '#f2c14e', '#fff'][i % 4]; g.fillRect(cx + Math.cos(a) * W * 0.38 - 1.5, cy - 6 + Math.sin(a) * FH * 0.31 - 1.5, 3, 3); }
      for (const [px, py] of [[10, 16], [W - 10, 16], [10, FH - 10], [W - 10, FH - 10]]) { g.fillStyle = '#8a8f92'; g.fillRect(px - 1.5, py - 20, 3, 28); fillRR(g, px - 8, py - 26, 16, 7, 2, '#f4f0d8', OUT, 1); m.lights.push([px, py - 22, 18]); }
      return H;
    }
    case 'aqua': {
      plot(g, W, H, A.seed!, '#e4d9c0', 6);
      fillRR(g, 14, H - 62, W * 0.5, 44, 12, vgrad(g, H - 62, H - 18, '#8fd8ee', '#5cb8d8'), '#fff', 2); m.sparkle = [14 + W * 0.25, H - 40, W * 0.4, 30];
      const tube = (pts: number[][], col: string) => { g.lineCap = 'round'; g.strokeStyle = shade(col, -0.25); g.lineWidth = 10; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.strokeStyle = col; g.lineWidth = 7; g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 1.5; g.stroke(); };
      tube([[W - 20, 12], [W - 50, 26], [W - 28, 44], [W - 60, H - 40]], '#e0603f'); tube([[W - 36, 8], [W - 78, 30], [W - 50, 50], [W - 84, H - 34]], '#f2c14e'); tube([[W - 8, 20], [W - 20, 40], [W - 12, 56], [W - 36, H - 30]], '#7ad0f0');
      g.fillStyle = '#9a8a70'; g.fillRect(W - 24, 12, 4, 34); g.fillRect(W - 44, 8, 4, 38); fillRR(g, W - 48, 4, 32, 5, 1, '#8a7a60', OUT, 1);
      ell(g, W * 0.82, H - 30, 22, 12, '#8fd8ee', '#fff'); person(g, 30, H - 14, '#e58aa8'); person(g, 50, H - 22, '#f2c14e'); bush(g, 8, 20); tre(W - 12, H - 6, 'sakura', 0.8);
      break;
    }
    case 'amuse': {
      plot(g, W, H, A.seed!, '#bfe0a0', 6);
      pathCurve(g, [[8, H - 14], [W * 0.3, H * 0.55], [W * 0.7, H * 0.7], [W - 8, H * 0.4]], 12);
      const cx = W * 0.66, cy = H * 0.36, R = 40;
      g.strokeStyle = '#8a8f92'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 24, cy + R + 20); g.lineTo(cx, cy); g.lineTo(cx + 24, cy + R + 20); g.stroke();
      g.strokeStyle = '#e8e0d0'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, R * 0.55, 0, 7); g.stroke();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); fillRR(g, cx + Math.cos(a) * R - 4, cy + Math.sin(a) * R - 3, 8, 8, 2, ['#e0603f', '#f2c14e', '#7ad0f0', '#c58af0'][i % 4], OUT, 1); }
      ell(g, cx, cy, 4, 4, '#e8c24a', OUT); m.lights.push([cx, cy, 30]);
      // карусель
      const kx = W * 0.2, ky = H * 0.55; ell(g, kx, ky + 12, 24, 9, '#d9a441', OUT); fillRR(g, kx - 2, ky - 14, 4, 26, 1, '#8a6a4a', OUT, 1); poly(g, [[kx - 28, ky - 12], [kx + 28, ky - 12], [kx, ky - 30]], '#e0603f'); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) g.fillRect(kx - 22 + i * 12, ky - 12, 5, 3);
      for (let i = 0; i < 3; i++) fillRR(g, kx - 16 + i * 14, ky - 2, 6, 10, 2, ['#f2c14e', '#f08aa8', '#7ad0f0'][i], OUT, 0.8);
      // палатки
      for (let i = 0; i < 3; i++) { const tx = W * 0.14 + i * 36, ty = H - 18; poly(g, [[tx - 14, ty], [tx + 14, ty], [tx + 10, ty - 14], [tx - 10, ty - 14]], i % 2 ? '#7ad0f0' : '#f08aa8'); g.fillStyle = '#fff'; for (let j = 0; j < 4; j++) g.fillRect(tx - 10 + j * 6, ty - 14, 3, 14); }
      tre(W - 14, H - 8, 'oak', 1); tre(12, 22, 'birch', 0.9); for (let i = 0; i < 6; i++) person(g, 30 + r() * (W - 60), H * 0.65 + r() * 30, ['#e58aa8', '#7ab0e0', '#f2c14e', '#e0603f'][i % 4]);
      for (let i = 0; i < 5; i++) { const bxx = W * 0.4 + i * 14, byy = 14 + (i % 2) * 6; g.strokeStyle = '#777'; g.beginPath(); g.moveTo(bxx, byy + 8); g.lineTo(bxx, byy + 22); g.stroke(); ell(g, bxx, byy, 5, 6, ['#e0603f', '#f2c14e', '#7ad0f0', '#c58af0', '#6fae5a'][i]); }
      break;
    }
    case 'busstop': {
      plot(g, W, H, A.seed!, '#dcd2b8', 3);
      fillRR(g, 6, 8, W - 12, 6, 2, '#5f9ea0', OUT, 1); g.fillStyle = 'rgba(180,220,230,0.55)'; g.fillRect(9, 14, W - 18, 16); g.strokeStyle = '#4a5a60'; g.lineWidth = 1.5; g.strokeRect(9, 14, W - 18, 16);
      benchSmall(g, W / 2, 34); g.fillStyle = '#4a5a60'; g.fillRect(W - 9, 2, 2, 12); fillRR(g, W - 14, -1, 12, 8, 2, '#f2c14e', OUT, 1); text(g, 'А', W - 8, 3.5, 7, '#3a2a10'); m.lights.push([W / 2, 16, 12]);
      break;
    }
    case 'tramstop': {
      plot(g, W, H, A.seed!, '#d4ccb8', 3);
      fillRR(g, 5, 8, W - 10, 5, 2, '#c8694b', OUT, 1); g.fillStyle = '#4a5a60'; g.fillRect(8, 13, 2, 14); g.fillRect(W - 10, 13, 2, 14); benchSmall(g, W / 2, 30);
      g.fillStyle = '#6a6a6a'; g.fillRect(0, H - 6, W, 2); g.fillRect(0, H - 3, W, 2); m.lights.push([W / 2, 14, 12]);
      break;
    }
    case 'parking': {
      plot(g, W, H, A.seed!, '#a8aaa4', 4); g.fillStyle = '#8f938f'; g.fillRect(3, 3, W - 6, H - 6);
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(8 + i * 22, 6); g.lineTo(8 + i * 22, 38); g.stroke(); }
      const cols = ['#e07a5f', '#6fa8a6', '#f2c14e', '#7a8fd0', '#f08aa8'];
      for (let i = 0; i < 3; i++) { g.save(); g.translate(20 + i * 22, 24); g.rotate(Math.PI / 2); carTop(g, 0, 0, cols[(i + (A.seed || 0)) % 5]); g.restore(); }
      fillRR(g, W - 20, H - 24, 14, 14, 3, '#3a6fa8', '#fff', 1.2); text(g, 'P', W - 13, H - 17, 11, '#fff');
      break;
    }
    case 'depot': {
      plot(g, W, H, A.seed!, '#b5b8ad', 5);
      fillRR(g, 8, 8, W - 16, 44, 3, '#e6e0cf', OUT, 1.3); fillRR(g, 6, 5, W - 12, 8, 2, '#3a6fa8', OUT, 1.2);
      for (let i = 0; i < 2; i++) { const gx = 16 + i * ((W - 32) / 2); fillRR(g, gx, 22, (W - 32) / 2 - 8, 30, 2, '#9aa5b0', OUT, 1); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 26; y < 50; y += 4) g.fillRect(gx + 2, y, (W - 32) / 2 - 12, 1); }
      text(g, 'ДЕПО', W / 2, 16, 9, '#fff');
      fillRR(g, 14, H - 26, 40, 16, 4, '#f2c14e', OUT, 1.2); g.fillStyle = '#a6d6ec'; for (let i = 0; i < 4; i++) g.fillRect(18 + i * 9, H - 23, 6, 6); ell(g, 24, H - 9, 3, 3, '#333'); ell(g, 44, H - 9, 3, 3, '#333');
      break;
    }
    case 'terminal': {
      plot(g, W, H, A.seed!, '#c4c6bc', 5);
      fillRR(g, 6, 5, W - 12, 20, 3, '#e6e0cf', OUT, 1.2); for (let i = 0; i < 6; i++) win(g, m, 14 + i * ((W - 28) / 6), 10, 14, 9, '#fff');
      text(g, 'АВТОВОКЗАЛ', W / 2, 6, 8, '#3a6fa8');
      fillRR(g, 4, 34, W - 8, 6, 2, '#5f9ea0', OUT, 1); for (let i = 0; i < 5; i++) { g.fillStyle = '#4a5a60'; g.fillRect(14 + i * 38, 40, 2, 12); }
      for (let i = 0; i < 3; i++) { const bxx = 16 + i * 54; fillRR(g, bxx, 60, 42, 14, 4, ['#f2c14e', '#e07a5f', '#7ab0e0'][i], OUT, 1.2); g.fillStyle = '#a6d6ec'; for (let j = 0; j < 5; j++) g.fillRect(bxx + 4 + j * 7, 63, 5, 5); ell(g, bxx + 9, 75, 3, 3, '#333'); ell(g, bxx + 33, 75, 3, 3, '#333'); }
      break;
    }
    case 'station': {
      plot(g, W, H, A.seed!, '#cfcbbd', 5);
      fillRR(g, 10, 4, W - 20, 36, 3, '#ecd9b5', OUT, 1.3); poly(g, [[6, 6], [W - 6, 6], [W - 22, -6], [22, -6]], '#a8483a'); text(g, 'ВОКЗАЛ', W / 2, 18, 9, '#6b3a2a');
      ell(g, W / 2, 28, 8, 8, '#fffdf2', OUT); g.strokeStyle = '#3a2a20'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(W / 2, 28); g.lineTo(W / 2, 23); g.moveTo(W / 2, 28); g.lineTo(W / 2 + 3, 29); g.stroke();
      for (let i = 0; i < 4; i++) if (i !== 1 && i !== 2) win(g, m, 18 + i * ((W - 36) / 4) + 5, 20, 12, 14, '#fff');
      fillRR(g, W / 2 - 40, 44, 80, 5, 2, '#6d8f7a', OUT, 1);
      g.fillStyle = '#6b6258'; g.fillRect(0, H - 22, W, 4); g.fillRect(0, H - 12, W, 4); g.fillStyle = '#8a7a66'; for (let x = 2; x < W; x += 7) g.fillRect(x, H - 24, 3, 18);
      g.fillStyle = '#c8cdd0'; g.fillRect(0, H - 21, W, 2); g.fillRect(0, H - 11, W, 2);
      fillRR(g, 28, H - 26, 74, 14, 4, '#e8e0d0', OUT, 1.2); g.fillStyle = '#c8694b'; g.fillRect(28, H - 18, 74, 3); g.fillStyle = '#a6d6ec'; for (let i = 0; i < 6; i++) g.fillRect(34 + i * 11, H - 24, 7, 5);
      break;
    }
    case 'metro': {
      plot(g, W, H, A.seed!, '#d9d2c0', 5);
      fillRR(g, 12, 26, W - 24, H - 42, 4, '#e8e0d0', OUT, 1.3); fillRR(g, 8, 20, W - 16, 8, 3, '#4a6a8a', OUT, 1.2);
      fillRR(g, W / 2 - 14, 34, 28, H - 52, 3, '#2a3a4a', OUT, 1.2); g.fillStyle = '#3a5a7a'; for (let y = 38; y < H - 22; y += 4) g.fillRect(W / 2 - 12, y, 24, 2);
      ell(g, W / 2, 10, 13, 13, '#e0503a', '#fff'); g.lineWidth = 2; text(g, 'M', W / 2, 11, 15, '#fff', '900'); g.fillStyle = '#6a6a6a'; g.fillRect(W / 2 - 1, 22, 2, 6); m.lights.push([W / 2, 10, 22]);
      break;
    }
    case 'airport': {
      plot(g, W, H, A.seed!, '#c9cbbf', 6);
      g.fillStyle = '#5f6366'; g.fillRect(6, H - 36, W - 12, 26); g.fillStyle = '#fff'; for (let x = 14; x < W - 20; x += 22) g.fillRect(x, H - 24, 12, 3);
      fillRR(g, 12, 30, W - 24, 34, 4, '#e8e4d8', OUT, 1.3); g.fillStyle = '#5a8aa8'; g.fillRect(14, 36, W - 28, 14); for (let x = 18; x < W - 18; x += 14) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, 36, 2, 14); }
      for (let i = 0; i < 5; i++) m.wins.push([16 + i * ((W - 32) / 5), 38, (W - 32) / 5 - 4, 10]);
      fillRR(g, 8, 24, W - 16, 8, 3, '#8aa8c0', OUT, 1.2); text(g, 'АЭРОПОРТ', W / 2, 28, 7, '#fff');
      fillRR(g, W - 38, -10, 12, 42, 2, '#d9d4c4', OUT, 1.2); fillRR(g, W - 44, -16, 24, 12, 3, '#6a9ab8', OUT, 1.2); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(W - 41, -13, 18, 5); m.lights.push([W - 32, -10, 18]);
      // самолёт
      g.save(); g.translate(W * 0.45, H - 22); fillRR(g, -34, -5, 68, 10, 5, '#fafafa', OUT, 1.2); poly(g, [[-34, -3], [-42, -14], [-30, -3]], '#e0603f'); poly(g, [[-5, 0], [10, -20], [16, -18], [10, 0]], '#d8dcdf'); poly(g, [[-5, 3], [10, 22], [16, 20], [10, 3]], '#d8dcdf'); g.fillStyle = '#6a9ab8'; for (let i = 0; i < 10; i++) g.fillRect(-26 + i * 5, -2, 3, 2); g.restore();
      break;
    }
    case 'power': {
      plot(g, W, H, A.seed!, '#b8c4a8', 6);
      fillRR(g, 10, H - 50, W * 0.5, 36, 3, '#cfd8dc', OUT, 1.3); for (let i = 0; i < 4; i++) win(g, m, 18 + i * 22, H - 42, 14, 10, '#fff');
      for (let i = 0; i < 2; i++) { const sx = W * 0.62 + i * 36; poly(g, [[sx - 11, H - 14], [sx + 11, H - 14], [sx + 7, H - 76], [sx - 7, H - 76]], vgrad(g, H - 76, H - 14, '#e8e4dc', '#c8c4bc')); g.fillStyle = '#e05050'; g.fillRect(sx - 8.5, H - 66, 17, 5); g.fillRect(sx - 9.5, H - 52, 19, 5); fillRR(g, sx - 8, H - 79, 16, 4, 1, '#8a8a8a', OUT, 1); }
      m.smoke = [W * 0.62, H - 82];
      g.strokeStyle = '#6a6e70'; g.lineWidth = 1.6; const px = 16; g.beginPath(); g.moveTo(px, 26); g.lineTo(px + 8, 6); g.lineTo(px + 16, 26); g.moveTo(px - 4, 14); g.lineTo(px + 20, 14); g.stroke();
      break;
    }
    case 'watertower': {
      plot(g, W, H, A.seed!, '#b9cfb0', 5);
      fillRR(g, 6, H - 30, 26, 22, 3, '#e8e0cf', OUT, 1.2); poly(g, [[3, H - 29], [35, H - 29], [19, H - 42]], '#7a8a90');
      g.strokeStyle = '#6a6e70'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(W - 34, H - 8); g.lineTo(W - 28, H - 36); g.moveTo(W - 12, H - 8); g.lineTo(W - 18, H - 36); g.moveTo(W - 31, H - 24); g.lineTo(W - 15, H - 24); g.stroke();
      fillRR(g, W - 38, H - 62, 30, 28, 10, vgrad(g, H - 62, H - 34, '#9cc8d8', '#5f94b0'), OUT, 1.3); poly(g, [[W - 40, H - 54], [W - 6, H - 54], [W - 23, H - 72]], '#5f8f9f'); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(W - 34, H - 56, 4, 16);
      break;
    }
    case 'treatment': {
      plot(g, W, H, A.seed!, '#c4cfb4', 6);
      for (let i = 0; i < 3; i++) { const cx = 28 + i * 40, cy = 40 + (i % 2) * 20; ell(g, cx, cy + 5, 17, 9, '#a8aaa0', OUT); ell(g, cx, cy, 17, 9, '#cfd2c8', OUT); ell(g, cx, cy, 13, 6.5, i === 1 ? '#7ccfd8' : '#8fd0b0'); g.strokeStyle = '#6a6e70'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx - 13, cy); g.lineTo(cx + 13, cy); g.stroke(); }
      m.sparkle = [W / 2, 50, 100, 30];
      fillRR(g, 14, H - 44, 60, 30, 3, '#d8dcd0', OUT, 1.2); for (let i = 0; i < 3; i++) win(g, m, 20 + i * 18, H - 36, 12, 9, '#fff'); fillRR(g, W - 40, H - 46, 24, 34, 3, '#a9b8a0', OUT, 1.2); g.fillStyle = '#6a8a7a'; g.fillRect(W - 36, H - 42, 16, 5);
      break;
    }
    case 'recycling': {
      plot(g, W, H, A.seed!, '#c4d6b0', 5);
      fillRR(g, 8, 8, W - 16, 38, 3, '#cfe0c0', OUT, 1.3); poly(g, [[4, 10], [W - 4, 10], [W - 14, -4], [14, -4]], '#5f8f5a');
      text(g, '♻', W / 2, 24, 18, '#3f7f4a'); g.fillStyle = '#8aa88a'; g.fillRect(14, 34, W - 28, 6);
      const bins = ['#4a8a4a', '#3a6fa8', '#f2c14e', '#e0603f']; for (let i = 0; i < 4; i++) { const bxx = 16 + i * ((W - 40) / 4); fillRR(g, bxx, H - 22, 16, 15, 2, bins[i], OUT, 1); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(bxx - 1, H - 24, 18, 3); }
      break;
    }
    case 'factory': break;
    // ---- Украшения ----
    case 'tree_oak': case 'tree_pine': case 'tree_birch': case 'tree_sakura': { tre(W / 2, H + 14, k.slice(5) as TreeKind, 1.0); return H + 22; }
    case 'bush': { tre(W / 2, H - 2, 'bush', 1.1); return H; }
    case 'flowerbed': {
      ell(g, W / 2, H - 14, 19, 9, '#8a6a4a', OUT); ell(g, W / 2, H - 15, 17, 7.5, '#6ea65a');
      for (let i = 0; i < 26; i++) { g.fillStyle = ['#f08aa8', '#ffd05a', '#fff', '#c58af0', '#ff9a6a'][i % 5]; g.beginPath(); g.arc(W / 2 - 15 + r() * 30, H - 19 + r() * 9, 1.9, 0, 7); g.fill(); } break;
    }
    case 'bench': benchSmall(g, W / 2, H - 14); g.save(); break;
    case 'lamp': lampPost(g, W / 2, H - 10, m); return H;
    case 'fence': {
      g.fillStyle = '#fffaf0'; g.strokeStyle = OUT; g.lineWidth = 0.8; for (let x = 4; x < W - 2; x += 7) { g.beginPath(); g.moveTo(x, H - 8); g.lineTo(x, H - 22); g.lineTo(x + 2.5, H - 25); g.lineTo(x + 5, H - 22); g.lineTo(x + 5, H - 8); g.closePath(); g.fill(); g.stroke(); }
      g.fillStyle = '#efe6d2'; g.fillRect(2, H - 19, W - 4, 2.5); g.fillRect(2, H - 12, W - 4, 2.5); break;
    }
    case 'fountain_s': {
      ell(g, W / 2, H - 12, 17, 8, '#9a9a98', OUT); ell(g, W / 2, H - 13, 14, 6, '#7fc7e0'); fillRR(g, W / 2 - 2, H - 30, 4, 18, 1, '#cfd2d0', OUT, 1); ell(g, W / 2, H - 30, 6, 2.5, '#cfd2d0', OUT);
      g.strokeStyle = 'rgba(220,245,255,0.9)'; g.lineWidth = 1.4; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(W / 2, H - 32); g.quadraticCurveTo(W / 2 + i * 6, H - 42, W / 2 + i * 10, H - 16); g.stroke(); } m.sparkle = [W / 2, H - 28, 20, 20]; break;
    }
    case 'arch': {
      g.strokeStyle = '#8a6a4a'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(8, H - 6); g.lineTo(8, H - 28); g.quadraticCurveTo(W / 2, H - 52, W - 8, H - 28); g.lineTo(W - 8, H - 6); g.stroke();
      for (let i = 0; i < 18; i++) { const t = i / 17; const x = 8 + (W - 16) * t, y = H - 6 - Math.sin(t * Math.PI) * 36 - (t < 0.15 || t > 0.85 ? 0 : 0) ; g.fillStyle = i % 3 ? '#6ea65a' : ['#f08aa8', '#fff', '#e0603f'][i % 3]; g.beginPath(); g.arc(x + (r() - 0.5) * 3, Math.min(H - 6, y + (t < 0.5 ? 0 : 0)) + (r() - 0.5) * 3, 2.6, 0, 7); g.fill(); } break;
    }
    case 'statue': {
      ell(g, W / 2, H - 6, 15, 6, '#9a958a', OUT); fillRR(g, W / 2 - 10, H - 22, 20, 15, 2, '#d0cabc', OUT, 1.2); fillRR(g, W / 2 - 5, H - 36, 10, 16, 3, '#b8b2a4', OUT, 1.2); ell(g, W / 2, H - 40, 5, 5, '#c4beb0', OUT); g.strokeStyle = '#b8b2a4'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 + 4, H - 32); g.lineTo(W / 2 + 12, H - 44); g.stroke(); break;
    }
    case 'signpost': {
      g.fillStyle = '#6a4a32'; g.fillRect(W / 2 - 1.5, H - 36, 3, 30); fillRR(g, W / 2 - 2, H - 36, 20, 8, 2, '#f2c14e', OUT, 1); fillRR(g, W / 2 - 18, H - 26, 20, 8, 2, '#7ab0e0', OUT, 1); ell(g, W / 2, H - 5, 5, 2, 'rgba(0,0,0,0.2)'); break;
    }
    case 'streetcafe': {
      for (let i = 0; i < 2; i++) { const tx = 24 + i * 48, ty = H - 10; ell(g, tx, ty + 6, 15, 5, 'rgba(0,0,0,0.12)'); g.fillStyle = '#7a5a3a'; g.fillRect(tx - 1, ty - 18, 2, 22); ell(g, tx, ty - 20, 18, 8, i ? '#fffaf0' : '#e07a5f', OUT); for (let j = 0; j < 4; j++) { g.fillStyle = i ? '#f2c14e' : '#fff'; g.fillRect(tx - 14 + j * 9, ty - 24, 4, 7); } ell(g, tx, ty, 7, 3, '#b8814c', OUT); ell(g, tx - 14, ty + 3, 3, 3, '#8a5a3a'); ell(g, tx + 14, ty + 3, 3, 3, '#8a5a3a'); } break;
    }
    case 'bikes': {
      for (let i = 0; i < 3; i++) { const bxx = 10 + i * 10; g.strokeStyle = ['#e0603f', '#3a6fa8', '#6fae5a'][i]; g.lineWidth = 1.5; g.beginPath(); g.arc(bxx - 4, H - 10, 5, 0, 7); g.arc(bxx + 5, H - 10, 5, 0, 7); g.stroke(); g.beginPath(); g.moveTo(bxx - 4, H - 10); g.lineTo(bxx, H - 18); g.lineTo(bxx + 5, H - 10); g.moveTo(bxx, H - 18); g.lineTo(bxx - 2, H - 20); g.stroke(); } g.strokeStyle = '#6a6e70'; g.lineWidth = 1.6; g.strokeRect(4, H - 8, W - 8, 1); break;
    }
    case 'parkedcar': carTop(g, W / 2, H - 14, ['#e07a5f', '#6fa8a6', '#f2c14e', '#7a8fd0'][(A.seed || 0) % 4]); break;
    default: flat();
  }
  return H;
}

// ---------------------------------------------------------------------------------------------
export function renderBuilding(d: BDef, lvl: number, season: number): Rendered {
  const meta: Meta = { wins: [], lights: [] };
  const snow = season === 3;
  const o = { snow, season };
  let W = d.w * T, H: number;
  let c: HTMLCanvasElement, g: G;
  if (GENERIC.has(d.art.k)) {
    const Ly = layout(d, lvl); H = Ly.H;
    ({ c, g } = mk(W, H));
    const eff = { ...d, art: { ...d.art } };
    if (d.art.k === 'factory') drawFactory(g, eff, lvl, o, meta, Ly); else drawBody(g, eff, lvl, o, meta);
  } else {
    // «специальные» объекты рисуем на запасном холсте высокой высоты, затем обрезаем
    const big = mk(W, d.h * T + 160);
    const off = 120;
    big.g.translate(0, off);
    const Hs = special(big.g, d, lvl, o, meta);
    H = Math.max(Hs, d.h * T) + (d.cat === 'dec' ? 0 : 0);
    let top = 0;
    // автообрезка сверху по непрозрачным пикселям
    const data = big.g.getImageData(0, 0, W, big.c.height).data;
    for (let y = 0; y < big.c.height; y++) { let any = false; for (let x = 0; x < W; x += 2) if (data[(y * W + x) * 4 + 3] > 8) { any = true; break; } if (any) { top = y; break; } }
    const bottom = off + d.h * T; // нижняя граница = низ участка
    const newH = Math.max(1, bottom - top);
    ({ c, g } = mk(W, newH));
    g.drawImage(big.c, 0, top, W, newH, 0, 0, W, newH);
    const shift = top - off; // насколько сместились координаты (y_new = y_old - top + off*?)
    const dy = off - top; // y_canvas_new = y_old + dy
    meta.wins.forEach(w => (w[1] += dy)); meta.lights.forEach(l => (l[1] += dy));
    if (meta.smoke) meta.smoke[1] += dy; if (meta.sparkle) meta.sparkle[1] += dy; if (meta.flag) meta.flag[1] += dy; void shift;
    H = newH;
  }
  // свечение окон
  let glow: HTMLCanvasElement | null = null;
  if (meta.wins.length || meta.lights.length) {
    const gl = mk(W, H);
    for (const w of meta.wins) { gl.g.fillStyle = 'rgba(255,214,120,0.85)'; gl.g.fillRect(w[0], w[1], w[2], w[3]); const gr = gl.g.createRadialGradient(w[0] + w[2] / 2, w[1] + w[3] / 2, 1, w[0] + w[2] / 2, w[1] + w[3] / 2, Math.max(w[2], w[3]) * 1.4); gr.addColorStop(0, 'rgba(255,200,100,0.45)'); gr.addColorStop(1, 'rgba(255,200,100,0)'); gl.g.fillStyle = gr; gl.g.fillRect(w[0] - 14, w[1] - 14, w[2] + 28, w[3] + 28); }
    for (const l of meta.lights) { const gr = gl.g.createRadialGradient(l[0], l[1], 1, l[0], l[1], l[2]); gr.addColorStop(0, 'rgba(255,225,150,0.75)'); gr.addColorStop(1, 'rgba(255,210,120,0)'); gl.g.fillStyle = gr; gl.g.fillRect(l[0] - l[2], l[1] - l[2], l[2] * 2, l[2] * 2); }
    glow = gl.c;
  }
  return { c, glow, meta };
}

function drawFactory(g: G, d: BDef, lvl: number, o: { snow: boolean; season: number }, m: Meta, Ly: L) {
  const A = d.art, { W, FH, bx, bw, wb, wy, wallH, fl } = Ly;
  plot(g, W, FH, A.seed!, '#b9c4a8', 10);
  shadow(g, W / 2, wb + 2, bw / 2 + 4, 5, 0.25);
  fillRR(g, bx, wy, bw, wallH, 2, vgrad(g, wy, wb, shade(A.wall!, 0.06), shade(A.wall!, -0.1)));
  g.fillStyle = 'rgba(120,70,50,0.14)'; for (let y = wy + 3; y < wb; y += 5) g.fillRect(bx, y, bw, 1);
  // пилообразная крыша
  const n = Math.max(2, Math.round(bw / 36));
  for (let i = 0; i < n; i++) { const x0 = bx + (i * bw) / n, x1 = bx + ((i + 1) * bw) / n; poly(g, [[x0, wy + 1], [x1, wy + 1], [x1, wy - 22], [x0 + 3, wy - 6]], A.roof!); poly(g, [[x1 - 14, wy - 21], [x1, wy - 22], [x1, wy - 6], [x1 - 14, wy - 5]], '#a6d6ec', OUT, 0.8); }
  const ncols = Math.max(2, Math.round(bw / 30)), cell = bw / ncols;
  for (let f = 0; f < Ly.floors; f++) for (let c = 0; c < ncols; c++) { if (f === 0 && c === Math.floor(ncols / 2)) continue; win(g, m, bx + c * cell + (cell - 13) / 2, wb - (f + 1) * fl + 8, 13, 12, A.trim!); }
  const dx = bx + Math.floor(ncols / 2) * cell + cell / 2; fillRR(g, dx - 14, wb - 24, 28, 24, 2, '#8a8a82', OUT, 1.2); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = wb - 22; y < wb; y += 4) g.fillRect(dx - 12, y, 24, 1);
  if (A.chimney) { const cx = bx + bw - 22; poly(g, [[cx - 6, wy - 4], [cx + 6, wy - 4], [cx + 4, wy - 60], [cx - 4, wy - 60]], '#b4644a'); g.fillStyle = '#e8dcc0'; g.fillRect(cx - 5, wy - 40, 10, 4); fillRR(g, cx - 6, wy - 64, 12, 5, 1, '#8a4a3a', OUT, 1); m.smoke = [cx, wy - 68]; }
  // ящики
  for (let i = 0; i < 3; i++) fillRR(g, 10 + i * 13, FH - 7 - (i % 2) * 7, 11, 9, 1, '#c9a46a', OUT, 0.9);
  if (lvl >= 2) { /* без изменений */ }
}

void PAVE_D; void rgba;

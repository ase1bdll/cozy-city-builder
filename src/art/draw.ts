export type G = CanvasRenderingContext2D;
export const T = 48;

export function mk(w: number, h: number): { c: HTMLCanvasElement; g: G } {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return { c, g: c.getContext('2d')! };
}

export function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function parse(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
const hx = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
export function shade(hex: string, amt: number): string {
  const [r, g, b] = parse(hex);
  const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  return '#' + hx(r + (t - r) * p) + hx(g + (t - g) * p) + hx(b + (t - b) * p);
}
export function mix(a: string, b: string, t: number): string {
  const A = parse(a), B = parse(b);
  return '#' + hx(A[0] + (B[0] - A[0]) * t) + hx(A[1] + (B[1] - A[1]) * t) + hx(A[2] + (B[2] - A[2]) * t);
}
export function rgba(hex: string, a: number): string { const [r, g, b] = parse(hex); return `rgba(${r},${g},${b},${a})`; }

export function rrp(g: G, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
export const OUT = 'rgba(70,48,36,0.45)';
export function fillRR(g: G, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient, stroke: string | null = OUT, lw = 1.2) {
  rrp(g, x, y, w, h, r); g.fillStyle = fill; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
export function vgrad(g: G, y0: number, y1: number, c0: string, c1: string) {
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, c0); gr.addColorStop(1, c1); return gr;
}
export function ell(g: G, cx: number, cy: number, rx: number, ry: number, fill: string, stroke: string | null = null) {
  g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); }
}
export function poly(g: G, pts: number[][], fill: string | CanvasGradient, stroke: string | null = OUT, lw = 1.2) {
  g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
  g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
export function shadow(g: G, cx: number, cy: number, rx: number, ry: number, a = 0.22) {
  g.save(); g.filter = 'blur(3px)'; ell(g, cx, cy, rx, ry, `rgba(30,40,30,${a})`); g.restore();
}
export function text(g: G, s: string, x: number, y: number, size: number, color: string, weight = '800') {
  g.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = color; g.fillText(s, x, y);
}

export const LAWN = '#a9d28a';
export const PAVE = '#eadfc4';
export const PAVE_D = '#cdbf9f';

/** Участок под зданием: газон, мощёная кромка, живая изгородь. */
export function plot(g: G, w: number, h: number, seed: number, lawn = LAWN, front = 12) {
  const r = rng(seed + 77);
  fillRR(g, 1, 1, w - 2, h - 2, 9, lawn, 'rgba(70,100,60,0.45)', 1.4);
  g.save(); rrp(g, 1, 1, w - 2, h - 2, 9); g.clip();
  for (let i = 0; i < (w * h) / 70; i++) {
    g.fillStyle = r() > 0.5 ? shade(lawn, 0.09) : shade(lawn, -0.09);
    g.fillRect(r() * w, r() * h, 2, 1.5);
  }
  // мощёная полоса у фасада
  g.fillStyle = PAVE; g.fillRect(0, h - front, w, front);
  g.fillStyle = PAVE_D; g.fillRect(0, h - front, w, 1.5);
  for (let x = 4; x < w; x += 9) { g.fillStyle = 'rgba(160,140,100,0.35)'; g.fillRect(x, h - front + 5, 5, 1); }
  g.restore();
}

export function bush(g: G, x: number, y: number, s = 1, col = '#6fae5a') {
  ell(g, x, y + 1, 7 * s, 3 * s, 'rgba(30,50,30,0.2)');
  ell(g, x, y - 3 * s, 6.5 * s, 5.5 * s, shade(col, -0.12), 'rgba(40,70,40,0.5)');
  ell(g, x - 2 * s, y - 5 * s, 4.5 * s, 3.8 * s, col);
  ell(g, x + 2.5 * s, y - 3.5 * s, 3.5 * s, 3 * s, shade(col, 0.12));
}
export function flowerPatch(g: G, x: number, y: number, w: number, seed: number, cols = ['#f08aa8', '#ffd05a', '#fff', '#c58af0']) {
  const r = rng(seed);
  ell(g, x + w / 2, y + 2, w / 2 + 1, 4, '#6ea65a', 'rgba(40,70,40,0.4)');
  for (let i = 0; i < w / 2.2; i++) {
    const fx = x + 2 + r() * (w - 4), fy = y - 1 + r() * 4;
    g.fillStyle = cols[Math.floor(r() * cols.length)];
    g.beginPath(); g.arc(fx, fy, 1.7, 0, 7); g.fill();
    g.fillStyle = '#ffe9a0'; g.fillRect(fx - 0.4, fy - 0.4, 0.8, 0.8);
  }
}

export interface Meta {
  wins: number[][]; // [x,y,w,h]
  lights: number[][]; // [x,y,r]
  smoke?: number[]; sparkle?: number[]; flag?: number[]; tag?: string;
}

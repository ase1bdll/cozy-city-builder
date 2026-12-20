import { MAP_H, MAP_W } from '../data/config';
import { hash } from '../art/world';

/** 0 — трава, 1 — вода, 2 — песок */
export interface WorldData { kind: Uint8Array; trees: { x: number; y: number; k: number; s: number }[]; }

const smooth = (t: number) => t * t * (3 - 2 * t);
function vnoise(x: number, y: number, s: number) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = smooth(x - x0), fy = smooth(y - y0);
  const a = hash(x0, y0, s), b = hash(x0 + 1, y0, s), c = hash(x0, y0 + 1, s), d = hash(x0 + 1, y0 + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

export function generateWorld(): WorldData {
  const kind = new Uint8Array(MAP_W * MAP_H);
  const water = new Uint8Array(MAP_W * MAP_H);
  const sea = new Uint8Array(MAP_W * MAP_H);
  const I = (x: number, y: number) => y * MAP_W + x;
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    // море на юге и востоке
    const sy = 59 + (vnoise(x * 0.25, 0, 3) - 0.5) * 4, sx = 60 + (vnoise(0, y * 0.25, 4) - 0.5) * 4;
    if (y >= sy || x >= sx) { water[I(x, y)] = 1; sea[I(x, y)] = 1; }
    // река
    const rc = 32 + 3.2 * Math.sin(y * 0.16) + 1.6 * Math.sin(y * 0.37 + 1);
    const half = 1.4 + (y > 50 ? (y - 50) * 0.12 : 0);
    if (Math.abs(x + 0.5 - rc) < half) water[I(x, y)] = 1;
    // озёра
    const lake = (cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1 + (vnoise(x * 0.5, y * 0.5, 9) - 0.5) * 0.5;
    if (lake(21, 19.5, 2.2, 1.8) || lake(20, 46, 4.6, 3.4) || lake(47, 10, 3.4, 2.6) || lake(8, 30, 2.6, 2.2) || lake(50, 36, 3, 2.4)) { water[I(x, y)] = 1; sea[I(x, y)] = 1; }
  }
  // острова в море
  const island = (cx: number, cy: number, r: number) => { for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if ((x - cx) ** 2 + (y - cy) ** 2 < r * r * (0.8 + vnoise(x * 0.6, y * 0.6, 5) * 0.5)) { water[I(x, y)] = 0; sea[I(x, y)] = 0; } };
  island(61.5, 52, 2.4); island(54, 61.5, 2.2); island(62, 62, 2);
  // песок рядом с морем и озёрами
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    if (water[I(x, y)]) { kind[I(x, y)] = 1; continue; }
    let near = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < MAP_W && ny < MAP_H && sea[I(nx, ny)]) near = true; }
    kind[I(x, y)] = near && hash(x, y, 2) < 0.9 ? 2 : 0;
    if (!near && (y > 52 || x > 53) && hash(x, y, 3) < 0.25 && y > 54) kind[I(x, y)] = 2;
  }
  // деревья природы
  const trees: WorldData['trees'] = [];
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    if (kind[I(x, y)] !== 0) continue;
    const dens = vnoise(x * 0.13, y * 0.13, 11);
    const inStart = x >= 16 && x < 48 && y >= 16 && y < 32;
    const p = (dens > 0.55 ? 0.38 : 0.045) * (inStart ? 0.45 : 1);
    if (hash(x, y, 12) < p) trees.push({ x, y, k: Math.floor(hash(x, y, 13) * 4), s: Math.floor(hash(x, y, 14) * 1000) });
  }
  return { kind, trees };
}

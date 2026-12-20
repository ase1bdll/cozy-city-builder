import { G, bush, ell, mix, mk, poly, rng, shade, T } from './draw';

export type TreeKind = 'oak' | 'pine' | 'birch' | 'sakura' | 'bush';

const LEAF: Record<TreeKind, string[]> = {
  oak: ['#86c46c', '#5f9e4f', '#d9893a', '#c9d8e0'],
  pine: ['#4f8f63', '#3f7f56', '#4a7a52', '#4f8f6a'],
  birch: ['#a6d47c', '#8cc36a', '#e8c448', '#c9d8e0'],
  sakura: ['#f6b3c9', '#6fae5c', '#dc8d62', '#c9d8e0'],
  bush: ['#78b867', '#5fa353', '#c6823a', '#bcd0d8'],
};

function blob(g: G, x: number, y: number, r: number, col: string) {
  ell(g, x, y, r, r * 0.9, shade(col, -0.14), 'rgba(40,60,35,0.35)');
  ell(g, x - r * 0.12, y - r * 0.14, r * 0.82, r * 0.72, col);
  ell(g, x - r * 0.28, y - r * 0.32, r * 0.42, r * 0.3, shade(col, 0.2));
}

/** Рисует дерево с основанием в (cx, by). */
export function drawTree(g: G, cx: number, by: number, kind: TreeKind, season: number, s = 1, seed = 1) {
  const r = rng(seed * 13 + 5);
  const col = LEAF[kind][season];
  const winter = season === 3;
  ell(g, cx, by - 1, 11 * s, 4 * s, 'rgba(30,50,30,0.22)');
  if (kind === 'bush') {
    ell(g, cx, by - 4 * s, 9 * s, 6 * s, shade(col, -0.15), 'rgba(40,60,35,0.35)');
    ell(g, cx - 2 * s, by - 6 * s, 7 * s, 5 * s, col);
    ell(g, cx + 3 * s, by - 5 * s, 4 * s, 3 * s, shade(col, 0.15));
    if (season === 0) for (let i = 0; i < 6; i++) { g.fillStyle = '#fff'; g.fillRect(cx - 8 + r() * 16, by - 9 + r() * 6, 1.6, 1.6); }
    if (winter) ell(g, cx, by - 8 * s, 7 * s, 2.5 * s, '#f4f9fb');
    return;
  }
  if (kind === 'pine') {
    g.fillStyle = '#6b4a32'; g.fillRect(cx - 2 * s, by - 8 * s, 4 * s, 8 * s);
    for (let i = 0; i < 4; i++) {
      const w = (15 - i * 3) * s, y = by - (8 + i * 9) * s;
      poly(g, [[cx - w, y], [cx + w, y], [cx, y - 15 * s]], i % 2 ? shade(col, 0.08) : col, 'rgba(30,60,40,0.5)');
      if (winter) poly(g, [[cx - w * 0.55, y - 5 * s], [cx + w * 0.55, y - 5 * s], [cx, y - 15 * s]], '#f3f8fa', null);
    }
    return;
  }
  const trunk = kind === 'birch' ? '#efe9dc' : '#7a5636';
  const th = (kind === 'sakura' ? 15 : 18) * s;
  g.fillStyle = trunk; g.beginPath(); g.moveTo(cx - 3 * s, by); g.lineTo(cx - 2 * s, by - th); g.lineTo(cx + 2 * s, by - th); g.lineTo(cx + 3 * s, by); g.fill();
  g.strokeStyle = 'rgba(60,40,30,0.4)'; g.lineWidth = 1; g.stroke();
  if (kind === 'birch') { g.fillStyle = '#3a3a3a'; for (let i = 0; i < 4; i++) g.fillRect(cx - 2 * s, by - 4 * s - i * 4 * s, 2.5 * s, 1.2); }
  if (winter) {
    g.strokeStyle = trunk; g.lineWidth = 2;
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(cx, by - th + 2); g.lineTo(cx + i * 9 * s, by - th - 12 * s); g.stroke(); }
    ell(g, cx, by - th - 10 * s, 11 * s, 3 * s, 'rgba(244,249,251,0.9)');
    return;
  }
  const R = (kind === 'oak' ? 15 : kind === 'sakura' ? 14 : 12) * s, cy = by - th - R * 0.55;
  blob(g, cx - R * 0.55, cy + R * 0.25, R * 0.62, shade(col, -0.05));
  blob(g, cx + R * 0.55, cy + R * 0.2, R * 0.62, shade(col, -0.03));
  blob(g, cx, cy - R * 0.1, R * 0.85, col);
  if (season === 0 && kind === 'oak') for (let i = 0; i < 8; i++) { g.fillStyle = '#ffe0ea'; g.beginPath(); g.arc(cx - R + r() * R * 2, cy - R * 0.6 + r() * R, 1.6, 0, 7); g.fill(); }
  if (kind === 'sakura' && season === 0) for (let i = 0; i < 14; i++) { g.fillStyle = r() > 0.5 ? '#ffd7e4' : '#fff'; g.beginPath(); g.arc(cx - R + r() * R * 2, cy - R * 0.7 + r() * R * 1.3, 1.7, 0, 7); g.fill(); }
}

export function treeCanvas(kind: TreeKind, season: number, seed = 1) {
  const { c, g } = mk(T, T + 22);
  drawTree(g, T / 2, T + 16, kind, season, 1, seed);
  return c;
}
void bush; void mix; void poly;

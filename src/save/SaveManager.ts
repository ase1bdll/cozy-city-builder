import { SAVE_VERSION } from '../data/config';
import { BMAP, RMAP } from '../data/buildings';
import type { SaveData } from '../types';

const DB = 'cozy-city', STORE = 'saves', LS_FALLBACK = 'cozy.save.fallback', LS_SETTINGS = 'cozy.settings';
export const log = (...a: unknown[]) => { console.log('[cozy]', ...a); try { const l = JSON.parse(localStorage.getItem('cozy.log') || '[]'); l.push(new Date().toISOString() + ' ' + a.map(String).join(' ')); localStorage.setItem('cozy.log', JSON.stringify(l.slice(-60))); } catch { /* */ } };

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('IndexedDB недоступна'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore(STORE); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function put(key: string, val: unknown) { const db = await open(); return new Promise<void>((res, rej) => { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(val, key); tx.oncomplete = () => { db.close(); res(); }; tx.onerror = () => { db.close(); rej(tx.error); }; }); }
async function get<T>(key: string): Promise<T | undefined> { const db = await open(); return new Promise((res, rej) => { const rq = db.transaction(STORE).objectStore(STORE).get(key); rq.onsuccess = () => { db.close(); res(rq.result as T); }; rq.onerror = () => { db.close(); rej(rq.error); }; }); }
async function del(key: string) { const db = await open(); return new Promise<void>((res) => { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).delete(key); tx.oncomplete = () => { db.close(); res(); }; }); }

export function checksum(s: string): string { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); }

/** Проверка и очистка данных сохранения + миграция версий. */
export function validate(raw: any): SaveData {
  if (!raw || typeof raw !== 'object') throw new Error('Пустой файл сохранения');
  const d = raw as SaveData;
  if (typeof d.v !== 'number' || d.v > SAVE_VERSION) throw new Error('Неизвестная версия сохранения (v' + d.v + ')');
  if (!Array.isArray(d.buildings) || !Array.isArray(d.roads)) throw new Error('Повреждённые данные города');
  if (typeof d.money !== 'number' || !isFinite(d.money) || typeof d.day !== 'number' || !isFinite(d.day)) throw new Error('Повреждённые числовые данные');
  d.buildings = d.buildings.filter(b => b && BMAP[b.id] && Number.isInteger(b.x) && Number.isInteger(b.y) && b.x >= 0 && b.y >= 0 && b.x < 64 && b.y < 64 && Number.isInteger(b.uid));
  const seen = new Set<number>(); d.buildings = d.buildings.filter(b => (seen.has(b.uid) ? false : (seen.add(b.uid), true)));
  d.buildings.forEach(b => { b.lvl = Math.max(1, Math.min(BMAP[b.id].maxLvl || 1, Math.floor(b.lvl || 1))); });
  d.roads = d.roads.filter(r => Array.isArray(r) && RMAP[r[2]] && r[0] >= 0 && r[1] >= 0 && r[0] < 64 && r[1] < 64);
  d.level = Math.max(1, Math.min(20, Math.floor(d.level || 1)));
  d.money = Math.max(0, d.money); d.pop = Math.max(0, d.pop || 0);
  return d;
}

export const SaveManager = {
  async saveMain(data: SaveData, rotate = false): Promise<void> {
    try {
      if (rotate) { const prev = await get<SaveData>('main'); if (prev) await put('backup_auto', prev); }
      await put('main', data); localStorage.removeItem(LS_FALLBACK);
    } catch (e) {
      log('IndexedDB save failed', e);
      try { localStorage.setItem(LS_FALLBACK, JSON.stringify(data)); } catch (e2) { log('LocalStorage fallback failed', e2); throw e2; }
    }
  },
  async load(): Promise<{ data: SaveData | null; warning?: string }> {
    let warning: string | undefined; let best: SaveData | null = null;
    try { const d = await get<SaveData>('main'); if (d) best = validate(d); } catch (e) { log('main load failed', e); }
    try { const s = localStorage.getItem(LS_FALLBACK); if (s) { const f = validate(JSON.parse(s)); if (!best || (f.savedAt || 0) > (best.savedAt || 0)) best = f; } } catch (e) { log('fallback load failed', e); }
    if (best) return { data: best };
    for (const key of ['backup_manual', 'backup_auto']) { try { const d = await get<SaveData>(key); if (d) { warning = 'Основное сохранение повреждено или отсутствует — восстановлена резервная копия.'; return { data: validate(d), warning }; } } catch (e) { log('backup load failed', key, e); } }
    return { data: null };
  },
  async hasSave(): Promise<boolean> { try { return !!(await get('main')) || !!localStorage.getItem(LS_FALLBACK); } catch { return !!localStorage.getItem(LS_FALLBACK); } },
  async makeBackup(data: SaveData) { await put('backup_manual', data); },
  async getBackup(): Promise<SaveData | null> { try { const d = await get<SaveData>('backup_manual'); return d ? validate(d) : null; } catch { return null; } },
  async clear() { try { await del('main'); await del('backup_auto'); } catch { /* */ } localStorage.removeItem(LS_FALLBACK); },
  exportFile(data: SaveData) {
    const body = JSON.stringify(data); const pack = JSON.stringify({ format: 'cozy-city', v: SAVE_VERSION, sum: checksum(body), data });
    const url = URL.createObjectURL(new Blob([pack], { type: 'application/json' })); const a = document.createElement('a'); const dt = new Date();
    a.href = url; a.download = `cozy-city-${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, '0')}${String(dt.getDate()).padStart(2, '0')}-${String(dt.getHours()).padStart(2, '0')}${String(dt.getMinutes()).padStart(2, '0')}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 500);
  },
  parseImport(text: string): SaveData {
    let o: any; try { o = JSON.parse(text); } catch { throw new Error('Файл не является корректным JSON'); }
    if (o && o.format === 'cozy-city' && o.data) { if (o.sum && o.sum !== checksum(JSON.stringify(o.data))) throw new Error('Файл повреждён: контрольная сумма не совпала'); return validate(o.data); }
    if (o && o.buildings) return validate(o);
    throw new Error('Это не файл сохранения «Мэр моего уютного города»');
  },
  loadSettings<T>(def: T): T { try { return { ...def, ...JSON.parse(localStorage.getItem(LS_SETTINGS) || '{}') }; } catch { return def; } },
  saveSettings(s: unknown) { try { localStorage.setItem(LS_SETTINGS, JSON.stringify(s)); } catch { /* */ } },
};

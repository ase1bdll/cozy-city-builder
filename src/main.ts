import './style.css';
import Phaser from 'phaser';
import { Game, defaultSettings } from './game/Game';
import { CityScene } from './scenes/CityScene';
import { UI, Actions } from './ui/ui';
import { SaveManager, log } from './save/SaveManager';
import { sfx } from './game/sfx';
import { LEVELS } from './data/levels';
import type { SaveData } from './types';

async function boot() {
  const g = new Game(); (window as any).__cozy = g;
  const loaded = await SaveManager.load(); let existing: SaveData | null = loaded.data;
  g.settings = { ...defaultSettings(), ...SaveManager.loadSettings({}) };
  if (existing) { try { g.fromSave(existing); } catch (e) { log('fromSave failed', e); existing = null; g.newGame(); } } else g.newGame();
  sfx.sound = g.settings.sound; sfx.music = g.settings.music;
  let ui!: UI; let saveCount = 0; let lastSave = 0; let lastWhen = existing?.savedAt || 0; let pending: number | null = null;

  const tag = document.getElementById('savedtag')!;
  const flash = (t: string) => { tag.textContent = t; tag.classList.add('show'); clearTimeout((flash as any).t); (flash as any).t = setTimeout(() => tag.classList.remove('show'), 1800); };
  const doSave = async (reason: string, toast = false) => {
    try {
      const data = g.toSave(); lastWhen = data.savedAt; lastSave = Date.now(); SaveManager.saveSettings(g.settings);
      await SaveManager.saveMain(data, ++saveCount % 8 === 0); log('saved', reason);
      flash('Игра сохранена'); if (toast) ui.toast('Игра сохранена', 'good');
    } catch (e) { log('SAVE ERROR', e); ui.toast('Не удалось сохранить игру. Сделайте экспорт в файл.', 'warn'); }
  };
  const requestSave = (reason: string) => { if (pending) return; const wait = Math.max(0, 1500 - (Date.now() - lastSave)); pending = window.setTimeout(() => { pending = null; doSave(reason); }, wait); };

  const actions: Actions = {
    save: (r, t) => { doSave(r, t); },
    async newGame() { await SaveManager.clear(); g.newGame(); ui.setTutorial(0); ui.closePanel(); g.paused = false; doSave('new'); ui.toast('Новая игра началась. Удачи, мэр!', 'good'); },
    exportSave() { SaveManager.exportFile(g.toSave()); ui.toast('Сохранение выгружено в файл', 'good'); },
    importFile(f) {
      const rd = new FileReader();
      rd.onload = () => { try { const d = SaveManager.parseImport(String(rd.result)); ui.confirm('Загрузить сохранение из файла?', `Файл: город «${d.name}», уровень ${d.level}, день ${Math.floor(d.day) + 1}. Текущий город будет заменён.`, 'Загрузить', () => { g.fromSave(d); ui.setTutorial(g.tutorial); ui.closePanel(); doSave('import'); ui.toast('Сохранение загружено', 'good'); }); } catch (e: any) { ui.toast('Не удалось загрузить: ' + (e?.message || 'ошибка файла'), 'warn'); log('import error', e); } };
      rd.onerror = () => ui.toast('Не удалось прочитать файл', 'warn'); rd.readAsText(f);
    },
    async backup() { try { await SaveManager.makeBackup(g.toSave()); ui.toast('Резервная копия создана', 'good'); } catch (e) { ui.toast('Не удалось создать копию', 'warn'); log('backup err', e); } },
    async restoreBackup() { const d = await SaveManager.getBackup(); if (!d) { ui.toast('Резервной копии пока нет', 'warn'); return; } g.fromSave(d); ui.setTutorial(g.tutorial); doSave('restore'); ui.toast('Резервная копия восстановлена', 'good'); },
    hasSave: () => SaveManager.hasSave(),
    async saveInfo() { const t = lastWhen ? new Date(lastWhen).toLocaleString('ru-RU') : 'ещё не сохранялось'; return `Последнее сохранение: ${t}. Хранилище: IndexedDB этого браузера.`; },
  };

  const phaser = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', backgroundColor: '#5fb8d6', scene: [CityScene],
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
    render: { antialias: true, powerPreference: 'high-performance' }, fps: { target: 60 }, disableContextMenu: true, input: { windowEvents: true },
  });
  (window as any).__phaser = phaser;
  const getScene = () => phaser.scene.getScene('city') as CityScene;
  ui = new UI(g, getScene, actions); ui.init(); (window as any).__ui = ui;

  g.bus.on('autosave', (r: string) => requestSave(r));
  window.addEventListener('pagehide', () => { try { const d = g.toSave(); localStorage.setItem('cozy.save.fallback', JSON.stringify(d)); SaveManager.saveMain(d); } catch { /* */ } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { try { const d = g.toSave(); localStorage.setItem('cozy.save.fallback', JSON.stringify(d)); SaveManager.saveMain(d); } catch { /* */ } } });
  window.addEventListener('error', e => { log('JS error', e.message); });
  window.addEventListener('unhandledrejection', e => { log('Promise error', String(e.reason)); });

  // ---- главное меню
  const menu = document.getElementById('menu')!; g.paused = true;
  const renderMenu = (has: boolean) => {
    const info = has ? `«${g.name}» · уровень ${g.level} · ${g.pop} жителей · день ${g.dayInt + 1}` : '';
    menu.classList.remove('hidden');
    menu.innerHTML = `<div class="mcard"><h1><small>MY COZY CITY</small>Мэр моего уютного города</h1><p>Постройте уютный город с нуля: дома, кофейни, парки, мосты и жители, которые становятся друзьями.${loaded.warning ? `<br><b style="color:#b4402a">${loaded.warning}</b>` : ''}</p>
      ${has ? `<button class="big ok" data-m="continue">Продолжить игру<span class="sub" style="display:block;font-weight:600">${info}</span></button>` : ''}
      <button class="big ${has ? '' : 'ok'}" data-m="new">Новая игра</button><button class="big" data-m="import">Импорт сохранения из файла</button><button class="big" data-m="help">Как играть</button>
      <input type="file" id="menuFile" accept=".json,application/json" hidden></div>`;
  };
  renderMenu(!!existing);
  menu.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('[data-m]') as HTMLElement; if (!b) return; sfx.init(); sfx.play('click'); const a = b.dataset.m;
    if (a === 'continue') { menu.classList.add('hidden'); g.paused = false; getScene().centerCity(); ui.setTutorial(g.tutorial); if (g.pendingChoices.length) { const lv = g.pendingChoices[0]; ui.choiceModal(lv, LEVELS[lv - 1]); } }
    else if (a === 'new') {
      const start = async () => { menu.classList.add('hidden'); await actions.newGame(); getScene().centerCity(true); };
      if (existing) ui.confirm('Начать новую игру?', 'Существующий город будет <b>стёрт навсегда</b>. Вы уверены?', 'Да, начать заново', start, true); else start();
    } else if (a === 'import') document.getElementById('menuFile')!.click();
    else if (a === 'help') ui.helpModal();
  });
  { const uiEl = document.getElementById('ui')!; const sync = () => uiEl.classList.toggle('undermenu', !menu.classList.contains('hidden')); new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ['class'] }); sync(); }
  menu.addEventListener('change', e => { const t = e.target as HTMLInputElement; if (t.id === 'menuFile' && t.files?.[0]) { const f = t.files[0]; t.value = ''; const rd = new FileReader(); rd.onload = () => { try { const d = SaveManager.parseImport(String(rd.result)); g.fromSave(d); menu.classList.add('hidden'); g.paused = false; getScene().centerCity(true); ui.setTutorial(g.tutorial); doSave('import'); ui.toast('Сохранение загружено', 'good'); } catch (err: any) { ui.toast('Не удалось загрузить: ' + (err?.message || 'ошибка'), 'warn'); } }; rd.readAsText(f); } });
  if (!existing) { /* первый запуск: меню приветствует */ }
  log('boot ok');
}
boot().catch(e => { console.error(e); document.body.insertAdjacentHTML('beforeend', `<pre style="position:fixed;inset:20px;background:#fff;padding:20px;z-index:999;overflow:auto">Ошибка запуска: ${String(e?.stack || e)}</pre>`); });

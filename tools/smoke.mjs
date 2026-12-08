// Plays every activity in headless Chrome and reports the result card and any console errors.
//   node tools/smoke.mjs                 (against http://localhost:5360, the dev server)
//   SMOKE_URL=https://… node tools/smoke.mjs
//   SMOKE_MOBILE=1 …                     (390-wide phone, taps the on-screen keys instead of the keyboard)
import path from 'node:path';
import { HELPERS, launch, sleep } from './cdp.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const URL = process.env.SMOKE_URL || 'http://localhost:5360/';
const MOBILE = !!process.env.SMOKE_MOBILE;
const ROUTES = (process.env.SMOKE_ROUTES || [
  '#/learn/find', '#/learn/alphabet', '#/learn/numbers', '#/learn/memory',
  '#/games/falling', '#/games/bubbles', '#/games/catcher', '#/games/builder', '#/games/treasure',
  '#/words', '#/practice',
].join(',')).split(',');
const STATIC = ['#/path', '#/lesson?id=u0-f', '#/learn', '#/games', '#/learn/explore', '#/path', '#/rewards', '#/progress', '#/parents', '#/settings', '#/nope'];

const b = await launch(ROOT);
const errors = [];
let step = 'start';
b.on((m) => {
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning')) errors.push(`[${step}] ${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 400)}`);
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(`log: ${m.params.entry.text} ${m.params.entry.url ?? ''}`);
});
const ev = b.evaluate;
b.evaluate = (x) => { step = x.replace(/\s+/g, ' ').slice(0, 60); return ev(x); };
try {
  await b.send('Runtime.enable');
  await b.send('Log.enable');
  await b.send('Emulation.setDeviceMetricsOverride', MOBILE ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
  await b.send('Page.navigate', { url: URL });
  await sleep(2500);
  await b.evaluate('localStorage.clear(); sessionStorage.clear(); location.reload(); 1');
  await sleep(2500);
  await b.evaluate(HELPERS);
  for (const r of STATIC) {
    await b.evaluate(`location.hash = ${JSON.stringify(r)}; 1`);
    await sleep(900);
    const ok = await b.evaluate(`(document.querySelector('main')?.innerText || '').length`);
    console.log(`page ${r.padEnd(18)} ${ok > 20 ? 'ok' : 'EMPTY'} (${ok} chars)`);
  }
  // every on-screen key label must fit inside its key, on every keyboard tab
  const fit = await b.evaluate(`(async () => {
    const sleep = ms => new Promise(r=>setTimeout(r,ms));
    location.hash = '#/learn/explore'; await sleep(900);
    const bad = [];
    const check = () => document.querySelectorAll('.kcap[data-key]').forEach(k => { const r = k.getBoundingClientRect(); [...k.children].forEach(c => { const q = c.getBoundingClientRect(); if (q.width > 0 && (q.left < r.left - 0.5 || q.right > r.right + 0.5)) bad.push(k.dataset.key + ':' + Math.round(q.width) + '>' + Math.round(r.width)); }); });
    const tabs = [...document.querySelectorAll('.kb-tab')];
    if (tabs.length) for (const t of tabs) { t.click(); await sleep(300); check(); } else check();
    return JSON.stringify({ keys: document.querySelectorAll('.kcap[data-key]').length, overflow: [...new Set(bad)] });
  })()`);
  console.log('key labels', fit);
  const pause = await b.evaluate(`(async () => {
    const sleep = ms => new Promise(r=>setTimeout(r,ms));
    const dlg = () => document.querySelector('[role=dialog][aria-label="Paused"]');
    location.hash = '#/'; await sleep(600); location.hash = '#/learn/memory'; await sleep(900);
    [...document.querySelectorAll('main button')].find(b=>b.textContent.trim()==='Play').click(); await sleep(900);
    __pid('Escape'); await sleep(500);
    const opened = !!dlg();
    const t1 = document.querySelector('[role=timer]')?.innerText; await sleep(2200); const frozen = t1 === document.querySelector('[role=timer]')?.innerText;
    [...dlg().querySelectorAll('button')].find(b=>b.textContent.includes('Keep playing')).click(); await sleep(1500);
    const resumed = !dlg() && t1 !== document.querySelector('[role=timer]')?.innerText;
    __pid('Escape'); await sleep(500);
    [...dlg().querySelectorAll('button')].find(b=>b.textContent.includes('Start again')).click(); await sleep(900);
    const restarted = !dlg() && /5/.test(document.querySelector('[role=timer]')?.innerText || '');
    __pid('Escape'); await sleep(500);
    [...dlg().querySelectorAll('button')].find(b=>b.textContent.includes('Leave')).click(); await sleep(700);
    return JSON.stringify({ opened, frozen, resumed, restarted, exitTo: location.hash });
  })()`);
  console.log('pause', pause);
  for (const r of ROUTES) {
    const res = await b.evaluate(`__auto(${JSON.stringify(r)}, { wrongEvery: ${Number(process.env.SMOKE_WRONG ?? 6)}, wait: 550, click: ${MOBILE} })`);
    console.log(`play ${r.padEnd(18)} ${res}`);
  }
  // ---- lesson map: a full lesson, stars, unlocking, playback, a capitals lesson, a story, a game checkpoint
  console.log('lesson u0-f  ', await b.evaluate(`__lesson('u0-f', { wrongEvery: 0 })`));
  console.log('lesson u0-j  ', await b.evaluate(`__lesson('u0-j', { wrongEvery: 5 })`));
  const unlock = await b.evaluate(`(async () => { location.hash = '#/path'; await new Promise(r=>setTimeout(r,900)); const t = (id) => document.querySelector('[data-lesson="'+id+'"]'); return JSON.stringify({ tiles: document.querySelectorAll('[data-lesson]').length, l2: !t('u0-j').disabled, l3: !t('u0-d0').disabled, l4: !t('u0-d').disabled }); })()`);
  console.log('map unlock   ', unlock);
  const play = await b.evaluate(`(async () => {
    const sleep = ms => new Promise(r=>setTimeout(r,ms));
    location.hash = '#/lesson?id=u0-j'; await sleep(1000);
    const w = [...document.querySelectorAll('main button')].find(b=>/Watch my last try/.test(b.textContent)); if (!w) return 'no replay button';
    w.click(); await sleep(400);
    const txt = () => document.querySelector('[data-playback]')?.innerText.replace(/\\s/g,'') || '';
    const marks = () => document.querySelectorAll('[data-playback] .tchar.done, [data-playback] .tchar.miss').length;
    const a = marks(); await sleep(1500); const b2 = marks(); await sleep(2500); const c = marks();
    const close = [...document.querySelectorAll('[role=dialog] button')].find(b=>b.textContent.trim()==='Close'); close?.click(); await sleep(400);
    return JSON.stringify({ typedAt0: a, after1500ms: b2, after4s: c, animates: c > a, text: txt().slice(0,30) });
  })()`);
  console.log('playback     ', play);
  // open the whole map (as a child far along would have it) to test later lesson types
  await b.evaluate(`(() => { window.__kkaNoSave = true; const k='kids-keyboard-adventure:v1'; const s = JSON.parse(localStorage.getItem(k)); for (const t of document.querySelectorAll('[data-lesson]')) {} location.hash='#/'; return 1 })()`);
  await b.evaluate(`(async () => { location.hash = '#/path'; await new Promise(r=>setTimeout(r,800)); window.__ids = [...document.querySelectorAll('[data-lesson]')].map(t=>t.dataset.lesson); return window.__ids.length })()`);
  await b.evaluate(`(() => { const k='kids-keyboard-adventure:v1'; const s = JSON.parse(localStorage.getItem(k)); for (const id of window.__ids) s.path[id] = s.path[id] || { stars: 1, wpm: 0, acc: 0, ms: 0, missed: [], at: Date.now(), plays: 1 }; delete s.path['u4-shiftl']; delete s.path['u7-story1']; delete s.path['u0-game']; localStorage.setItem(k, JSON.stringify(s)); location.hash = '#/'; location.reload(); return 1 })()`);
  await sleep(2500);
  await b.evaluate(HELPERS);
  console.log('lesson shift ', await b.evaluate(`__lesson('u4-shiftl')`));
  console.log('lesson story ', await b.evaluate(`__lesson('u7-story1')`));
  console.log('game checkpt ', await b.evaluate(`__auto('#/games/bubbles?level=1&lesson=u0-game', { wait: 400 })`));
  const cp = await b.evaluate(`JSON.stringify(JSON.parse(localStorage.getItem('kids-keyboard-adventure:v1')).path['u0-game'] || null)`);
  console.log('checkpoint   ', cp);
  const hist = await b.evaluate(`(async () => { sessionStorage.setItem('kka-parent','1'); location.hash = '#/parents'; await new Promise(r=>setTimeout(r,1200)); const btns = [...document.querySelectorAll('button')].filter(b=>b.textContent.trim()==='Replay'); if (btns[0]) { btns[0].click(); await new Promise(r=>setTimeout(r,1500)); } const ok = !!document.querySelector('[data-playback]'); document.querySelector('[role=dialog] button:last-child'); return JSON.stringify({ historyRows: btns.length, replayOpens: ok }); })()`);
  console.log('parent replay', hist);
  const oneHand = await b.evaluate(`(async () => {
    const sleep = ms => new Promise(r=>setTimeout(r,ms));
    location.hash = '#/settings'; await sleep(900);
    const pick = (t) => [...document.querySelectorAll('[role=radio]')].find(b=>b.textContent.trim()===t);
    pick('Left hand only').click(); await sleep(300);
    location.hash = '#/path'; await sleep(900); const left = document.querySelectorAll('[data-lesson]').length;
    location.hash = '#/settings'; await sleep(700); pick('Right hand only').click(); await sleep(300);
    location.hash = '#/path'; await sleep(900); const right = document.querySelectorAll('[data-lesson]').length;
    location.hash = '#/settings'; await sleep(700); pick('Both hands').click(); await sleep(300);
    const big = [...document.querySelectorAll('[role=switch]')].find(b=>/Bigger text/.test(b.textContent)); big.click(); await sleep(300);
    const large = document.documentElement.dataset.text; big.click(); await sleep(200);
    location.hash = '#/path'; await sleep(900); const all = document.querySelectorAll('[data-lesson]').length;
    return JSON.stringify({ all, left, right, largeText: large });
  })()`);
  console.log('one hand     ', oneHand);
  // second round of Find the Key at the level Smart Difficulty picked
  console.log(`play #/learn/find (again)  ${await b.evaluate(`__auto('#/learn/find', { wait: 400 })`)}`);
  const state = await b.evaluate(`JSON.parse(localStorage.getItem('kids-keyboard-adventure:v1'))`);
  console.log(`state: stars=${state.stars} coins=${state.coins} lessons=${state.lessons.length} badges=${state.badges.join(',')} sessions=${state.sessions.length}`);
  console.log(errors.length ? `\nCONSOLE ERRORS (${errors.length}):\n${[...new Set(errors)].join('\n')}` : '\nNo console errors.');
} finally {
  await b.close();
}

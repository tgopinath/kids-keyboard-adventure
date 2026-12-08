// Tiny Chrome DevTools Protocol helper shared by smoke.mjs and shots.mjs (system Chrome, headless).
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch(root) {
  const tmp = fs.mkdtempSync(path.join(root, '.shots-'));
  const port = 6800 + Math.floor(Math.random() * 300);
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', `--remote-debugging-port=${port}`, `--user-data-dir=${tmp}/profile`, 'about:blank'], { stdio: 'ignore' });
  let ws;
  for (let i = 0; i < 80 && !ws; i++) {
    try {
      const p = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
      if (p) ws = new WebSocket(p.webSocketDebuggerUrl);
    } catch { /* not up yet */ }
    if (!ws) await sleep(250);
  }
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = {};
  const listeners = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending[m.id]) { pending[m.id](m); delete pending[m.id]; }
    else if (m.method) listeners.forEach((l) => l(m));
  };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
    return r.result?.result?.value;
  };
  const close = async () => {
    ws.close();
    const exited = new Promise((r) => chrome.once('exit', r));
    chrome.kill();
    await Promise.race([exited, sleep(5000)]);
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
  return { send, evaluate, on: (fn) => listeners.push(fn), close, tmp };
}

/** In-page helpers: press a key by id, and play a round by following the screen's [data-target] mark. */
export const HELPERS = `
window.__pid = (id, shift = false) => { const SH = { Digit1: '!', Slash: '?', Quote: '"', Semicolon: ':' }; let key = id.startsWith('Key') ? id.slice(3).toLowerCase() : id.startsWith('Digit') ? id.slice(5) : id==='Space' ? ' ' : id==='Period' ? '.' : id==='Comma' ? ',' : id==='Slash' ? '/' : id==='Semicolon' ? ';' : id==='Quote' ? "'" : id; if (shift) key = key.length === 1 && /[a-z]/.test(key) ? key.toUpperCase() : (SH[id] || key); window.dispatchEvent(new KeyboardEvent('keydown',{key, code:id, shiftKey: shift, bubbles:true})); window.dispatchEvent(new KeyboardEvent('keyup',{key, code:id, shiftKey: shift, bubbles:true})); };
// play one typing lesson to its result by following the next-key mark; wrongEvery adds deliberate mistakes
window.__lesson = async (id, {wrongEvery = 0, wait = 90, max = 600} = {}) => {
  const sleep = ms => new Promise(r=>setTimeout(r,ms));
  location.hash = '#/'; await sleep(500); location.hash = '#/lesson?id=' + id; await sleep(1200);
  const start = [...document.querySelectorAll('main button')].find(b=>b.textContent.trim()==='Start');
  if (!start) return 'no start button: ' + (document.querySelector('main')?.innerText || '').slice(0,120);
  start.click(); await sleep(600);
  let n = 0;
  while (n++ < max && !document.querySelector('[data-result]')) {
    const m = document.querySelector('[data-target]');
    const t = m?.dataset.target; if (!t) { await sleep(150); continue; }
    if (wrongEvery && n % wrongEvery === 0) { __pid(t === 'KeyQ' ? 'KeyZ' : 'KeyQ'); await sleep(wait); }
    __pid(t, m.dataset.shift === '1'); await sleep(wait);
  }
  await sleep(500);
  const r = document.querySelector('[data-result]');
  return r ? r.innerText.replace(/\\n+/g, ' | ').slice(0, 260) : 'NO RESULT';
};
window.__auto = async (route, {wrongEvery=0, max=400, wait=600, click=false} = {}) => {
  const sleep = ms => new Promise(r=>setTimeout(r,ms));
  const dlg = () => document.querySelector('[role=dialog][aria-label="Round finished"]');
  location.hash = '#/'; await sleep(900);
  location.hash = route; await sleep(1100);
  const play = [...document.querySelectorAll('main button')].find(b=>b.textContent.trim()==='Play');
  if (!play) return 'no play button';
  play.click(); await sleep(900);
  let n=0, presses=0;
  while (n++ < max) {
    if (dlg()) break;
    const t = document.querySelector('[data-target]')?.dataset.target;
    if (!t) { await sleep(250); continue; }
    presses++;
    if (wrongEvery && presses % wrongEvery === 0) { __pid(t==='KeyQ'?'KeyZ':'KeyQ'); await sleep(200); }
    const btn = click && document.querySelector('[data-key="'+t+'"]');
    if (btn) { btn.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); btn.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); }
    else __pid(t);
    await sleep(wait);
  }
  await sleep(500);
  const d = dlg();
  return d ? d.innerText.replace(/\\n+/g,' | ').slice(0,220) : 'NO RESULT (target ' + document.querySelector('[data-target]')?.dataset.target + ')';
};
`;

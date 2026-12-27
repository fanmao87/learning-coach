// 将 Archify 导出的静态 HTML 截成一张完整 PNG（Windows，Chrome + CDP，无第三方依赖）。
// 用法：node export_png.mjs <input.html> <output.png> [width=1600] [scale=1.5] [theme=light]
import { spawn } from 'node:child_process';
import { mkdtempSync, existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [input, output, widthArg, scaleArg, themeArg] = process.argv.slice(2);
if (!input || !output) {
  console.error('usage: node export_png.mjs <input.html> <output.png> [width=1600] [scale=1.5] [theme=light]');
  process.exit(2);
}
const width = Number(widthArg || 1600);
const scale = Number(scaleArg || 1.5);
const theme = themeArg || 'light';
const chrome = process.env.CHROME_PATH || [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].find(p => existsSync(p));
if (!chrome || !existsSync(chrome)) { console.error('Chrome/Edge not found; set CHROME_PATH'); process.exit(2); }
const userDir = mkdtempSync(path.join(tmpdir(), 'archify-export-'));
const portFile = path.join(userDir, 'DevToolsActivePort');
const child = spawn(chrome, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--hide-scrollbars', '--allow-file-access-from-files',
  '--remote-debugging-port=0', `--user-data-dir=${userDir}`,
  `--window-size=${width},1200`, 'about:blank'
], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws;
try {
  for (let i = 0; i < 150 && !existsSync(portFile); i++) await sleep(100);
  if (!existsSync(portFile)) throw new Error('Chrome DevToolsActivePort not found');
  await sleep(200);
  const port = readFileSync(portFile, 'utf8').split(/\r?\n/)[0].trim();
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const tab = tabs.find(t => t.type === 'page');
  if (!tab) throw new Error('No Chrome page target');
  ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0; const pending = new Map();
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const {res, rej} = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); }
  };
  const send = (method, params={}) => new Promise((res, rej) => { const id=++seq; pending.set(id,{res,rej}); ws.send(JSON.stringify({id,method,params})); });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height: 1200, deviceScaleFactor: scale, mobile: false });
  const url = pathToFileURL(path.resolve(input)).href + `?theme=${theme}&embed=1`;
  await send('Page.navigate', { url });
  await sleep(2500);
  // 隐藏悬浮工具条，保持导出图是纯图面；不动 HTML 源件。
  const hide = `(() => { for (const el of document.querySelectorAll('[class*="toolbar"], [id*="toolbar"], .archify-toolbar, .archify-export, .archify-toast, .archify-hint')) el.style.display='none'; return true; })()`;
  await send('Runtime.evaluate', { expression: hide, returnByValue: true });
  await sleep(500);
  const metrics = await send('Page.getLayoutMetrics');
  const cs = metrics.cssContentSize;
  const clip = { x: 0, y: 0, width: Math.ceil(cs.width), height: Math.ceil(cs.height), scale: 1 };
  const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: true, clip });
  writeFileSync(output, Buffer.from(shot.data, 'base64'));
  console.log(JSON.stringify({ output, width: clip.width, height: clip.height, scale }));
} finally {
  try { if (ws && ws.readyState === 1) ws.close(); } catch {}
  try { child.kill(); } catch {}
  await sleep(500);
  try { rmSync(userDir, { recursive: true, force: true }); } catch {}
}

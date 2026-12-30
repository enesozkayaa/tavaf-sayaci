// Görünmez tarayıcıyla (Edge) sayfayı açar, istenen kodu çalıştırır, ekran görüntüsü alır. Oyunun parçası değil.
//   node araclar/cek.mjs --url "http://localhost:8784/araclar/deneme.html" --js "await hazirla('elma')" --out C:/…/elma.png
//   --betik dosya.js   : --js yerine dosyadaki kod (sayfada async işlev içinde çalışır; return ile değer döner, JSON basılır)
//   Kodun içinden: await __cek('ad')  → --klasor içine ad.png kaydeder (birden çok kare için)
//   --w 1280 --h 720 --bekle 60000 (en çok süre, ms) --hazir "ifade" (bu ifade doğru olana kadar bekle)
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

const A = {}; for (let i = 2; i < process.argv.length; i++) { const a = process.argv[i]; if (a.startsWith('--')) { const s = process.argv[i + 1]; if (s === undefined || s.startsWith('--')) A[a.slice(2)] = true; else { A[a.slice(2)] = s; i++; } } }
const W = +(A.w || 1280), H = +(A.h || 720), BEKLE = +(A.bekle || 60000), klasor = path.resolve(A.klasor || '.');
const edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(f => fs.existsSync(f));
const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'cek-'));
const p = spawn(edge, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, `--window-size=${W},${H}`, '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--allow-file-access-from-files', '--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--force_high_performance_gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
let bitti = false;
const kapat = kod => { if (bitti) return; bitti = true; try { p.kill(); } catch (e) { /* */ } setTimeout(() => { try { fs.rmSync(profil, { recursive: true, force: true, maxRetries: 4, retryDelay: 150 }); } catch (e) { /* */ } process.exit(kod); }, 250); };
const uyku = ms => new Promise(r => setTimeout(r, ms));
setTimeout(() => { console.error('SÜRE DOLDU'); kapat(3); }, BEKLE + 20000).unref();

// Çok küçük WebSocket istemcisi (Node 20'de hazır yok)
function wsBagla(adres) {
  return new Promise((tamam, hata) => {
    const u = new URL(adres), s = net.connect(+u.port, u.hostname), anahtar = crypto.randomBytes(16).toString('base64'); let tampon = Buffer.alloc(0), acik = false, parca = []; const o = { mesaj: null };
    o.yolla = metin => { const v = Buffer.from(metin), n = v.length, m = crypto.randomBytes(4); let b; if (n < 126) b = Buffer.from([0x81, 0x80 | n]); else if (n < 65536) { b = Buffer.alloc(4); b[0] = 0x81; b[1] = 0xfe; b.writeUInt16BE(n, 2); } else { b = Buffer.alloc(10); b[0] = 0x81; b[1] = 0xff; b.writeBigUInt64BE(BigInt(n), 2); } const g = Buffer.alloc(n); for (let i = 0; i < n; i++) g[i] = v[i] ^ m[i & 3]; s.write(Buffer.concat([b, m, g])); };
    s.on('connect', () => s.write(`GET ${u.pathname} HTTP/1.1\r\nHost: ${u.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${anahtar}\r\nSec-WebSocket-Version: 13\r\n\r\n`));
    s.on('error', hata); s.on('data', d => {
      tampon = Buffer.concat([tampon, d]);
      if (!acik) { const i = tampon.indexOf('\r\n\r\n'); if (i < 0) return; acik = true; tampon = tampon.subarray(i + 4); tamam(o); }
      for (;;) { if (tampon.length < 2) return; let n = tampon[1] & 127, k = 2; if (n === 126) { if (tampon.length < 4) return; n = tampon.readUInt16BE(2); k = 4; } else if (n === 127) { if (tampon.length < 10) return; n = Number(tampon.readBigUInt64BE(2)); k = 10; } if (tampon.length < k + n) return; const son = tampon[0] & 128, op = tampon[0] & 15, g = tampon.subarray(k, k + n); tampon = tampon.subarray(k + n); if (op === 0 || op === 1) { parca.push(Buffer.from(g)); if (son) { const m = Buffer.concat(parca).toString(); parca = []; o.mesaj?.(m); } } }
    });
  });
}
const getir = u => new Promise((r, h) => http.get(u, c => { let d = ''; c.on('data', x => d += x); c.on('end', () => r(d)); }).on('error', h));

try {
  const f = path.join(profil, 'DevToolsActivePort'); for (let i = 0; i < 200 && !fs.existsSync(f); i++) await uyku(50); await uyku(60);
  const port = fs.readFileSync(f, 'utf8').split('\n')[0].trim(); let hedef; for (let i = 0; i < 40 && !hedef; i++) { hedef = JSON.parse(await getir(`http://127.0.0.1:${port}/json`)).find(t => t.type === 'page'); if (!hedef) await uyku(50); }
  const ws = await wsBagla(hedef.webSocketDebuggerUrl); let no = 0; const bek = new Map(), dinle = {};
  ws.mesaj = m => { const v = JSON.parse(m); if (v.id) { const b = bek.get(v.id); bek.delete(v.id); v.error ? b[1](new Error(v.error.message)) : b[0](v.result); } else dinle[v.method]?.(v.params); };
  const cdp = (method, params = {}) => new Promise((r, h) => { const id = ++no; bek.set(id, [r, h]); ws.yolla(JSON.stringify({ id, method, params })); });
  const resim = async dosya => { const r = await cdp('Page.captureScreenshot', { format: /\.jpe?g$/.test(dosya) ? 'jpeg' : 'png', ...(/\.jpe?g$/.test(dosya) ? { quality: 88 } : {}) }); fs.mkdirSync(path.dirname(dosya), { recursive: true }); fs.writeFileSync(dosya, Buffer.from(r.data, 'base64')); };
  const deger = async (kod, bekleSoz = true) => { const r = await cdp('Runtime.evaluate', { expression: kod, awaitPromise: bekleSoz, returnByValue: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 1500)); return r.result.value; };
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Log.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: +(A.dpr || 1), mobile: false });
  dinle['Runtime.consoleAPICalled'] = q => { if (q.type === 'error' || (q.type === 'warning' && A.uyari) || A.konsol) console.log(`[${q.type}]`, q.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 800)); };
  dinle['Runtime.exceptionThrown'] = q => console.log('[HATA]', (q.exceptionDetails.exception?.description || q.exceptionDetails.text).slice(0, 1200));
  dinle['Log.entryAdded'] = q => { if (q.entry.level === 'error') console.log('[ağ]', q.entry.text.slice(0, 200), q.entry.url || ''); };
  await cdp('Runtime.addBinding', { name: '__cekIste' }); dinle['Runtime.bindingCalled'] = async q => { const { ad, k } = JSON.parse(q.payload); try { await resim(path.join(klasor, /\.\w+$/.test(ad) ? ad : ad + '.png')); } catch (e) { console.log('çekilemedi', e.message); } deger(`window.__cekSoz[${k}]()`, false); };
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__cekSoz={};let __n=0;window.__cek=ad=>new Promise(r=>{const k=++__n;window.__cekSoz[k]=r;requestAnimationFrame(()=>requestAnimationFrame(()=>__cekIste(JSON.stringify({ad,k}))))});' });
  const yuklendi = new Promise(r => { dinle['Page.loadEventFired'] = r; });
  await cdp('Page.navigate', { url: A.url }); await Promise.race([yuklendi, uyku(BEKLE)]);
  if (A.hazir) { const t = Date.now(); while (!(await deger(`!!(${A.hazir})`)) && Date.now() - t < BEKLE) await uyku(100); }
  const kod = A.betik ? fs.readFileSync(A.betik, 'utf8') : A.js;
  if (kod) { const r = await deger(`(async()=>{${kod}\n})()`); if (r !== undefined) console.log(typeof r === 'string' ? r : JSON.stringify(r)); }
  if (A.out) { await resim(path.resolve(A.out)); console.log('kaydedildi', A.out); }
  kapat(0);
} catch (e) { console.error('HATA:', e.message); kapat(1); }

// Kisve dokularını üretir: node araclar/kisve-doku.js
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), url = require('url');
const kok = path.join(__dirname, '..'), g = path.join(kok, 'build'); fs.mkdirSync(g, { recursive: true });
const b = path.join(g, 'kisve-betik.js'); fs.writeFileSync(b, 'return window.sonuc;');
const c = execFileSync('node', [path.join(__dirname, 'cek.mjs'), '--url', url.pathToFileURL(path.join(__dirname, 'kisve-doku.html')).href, '--hazir', 'window.hazir===true', '--betik', b, '--w', '800', '--h', '600'], { maxBuffer: 1 << 28 }).toString();
const i = c.indexOf('{"kisve"'), s = JSON.parse(c.slice(i, c.lastIndexOf('}') + 1));
for (const [ad, v] of Object.entries(s)) { const d = Buffer.from(v.split(',')[1], 'base64'), f = path.join(kok, 'android/assets/3b', ad + '.webp'); fs.writeFileSync(f, d); console.log(ad, (d.length / 1024 | 0) + ' KB'); }

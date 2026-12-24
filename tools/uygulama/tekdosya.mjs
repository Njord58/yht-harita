// Web çıktısını tek HTML dosyasına toplar (denemek ve göstermek için).
// node tools/uygulama/tekdosya.mjs mobil/dist cikti.html
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const [dist, out] = process.argv.slice(2);
const dir = path.join(dist, '_expo/static/js/web'), files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
if (files.length !== 1) throw new Error(`Tek JS dosyası bekleniyordu: ${files}`);
let js = fs.readFileSync(path.join(dir, files[0]), 'utf8'), n = 0;
js = js.replace(/"(\/assets\/[^"]+\.ttf)"/g, (_, u) => { n++; return JSON.stringify('data:font/ttf;base64,' + fs.readFileSync(path.join(dist, u)).toString('base64')); });
const gz = b => zlib.gzipSync(b, { level: 9 }).toString('base64');
fs.writeFileSync(out, `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>Demiryolu</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>html,body,#root{height:100%;margin:0;background:#0C1A24}body{overflow:hidden}#root{display:flex}#acilis{position:fixed;inset:0;display:grid;place-items:center;color:#9BACB7;font:16px system-ui;z-index:-1}</style></head>
<body><div id="acilis">Harita açılıyor</div><div id="root"></div>
<script id="w" type="text/plain">${gz(fs.readFileSync(path.join(dist, 'canvaskit.wasm')))}</script>
<script id="j" type="text/plain">${gz(js)}</script>
<script>
(async()=>{const ac=async id=>{const b=Uint8Array.from(atob(document.getElementById(id).textContent),c=>c.charCodeAt(0));
return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
globalThis.__CANVASKIT_URL__=URL.createObjectURL(new Blob([await ac('w')],{type:'application/wasm'}));
const s=document.createElement('script');s.textContent=new TextDecoder().decode(await ac('j'));document.body.append(s)
})().catch(e=>{document.getElementById('acilis').textContent='Açılamadı: '+e.message});
</script></body></html>`);
console.log(`${out}: ${(fs.statSync(out).size / 1e6).toFixed(1)} MB, ${n} yazı tipi`);

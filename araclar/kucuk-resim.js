/* Menü resimlerini (resimler.webp) modellerin kendisinden üretir. Pakete model eklenince yeniden çalıştır:
   npm i playwright && node araclar/kucuk-resim.js [chrome yolu] */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path');
const KOK = path.join(__dirname, '..');
(async () => {
  const s = http.createServer((q, r) => fs.readFile(path.join(KOK, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': /\.html$|\/$/.test(q.url) ? 'text/html' : q.url.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(b); })).listen(8124);
  const b = await chromium.launch({ executablePath: process.argv[2], args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 900, height: 600 } });
  p.on('pageerror', e => console.log(e.message)); await p.goto('http://localhost:8124/'); await p.waitForFunction(() => !document.getElementById('yuk'), null, { timeout: 120000 });
  const d = await p.evaluate(async () => {
    window.__dur = 1; const { V, TUR, model, parcalari, yeni } = __saha, A = Object.keys(TUR), W = 192, H = 120, SN = 17, o = document.createElement('canvas'); o.width = W * SN; o.height = H * Math.ceil(A.length / SN); const x = o.getContext('2d'), c = V.cv; c.width = W * 2; c.height = H * 2; V.kay = [0, 0]; x.imageSmoothingQuality = 'high';
    for (let i = 0; i < A.length; i++) {
      const t = TUR[A[i]]; await Promise.all(Object.values(t.f).map(model)); const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9], L = []; parcalari(yeni({ t: A[i] }), M4.donY(0, 0, 0, 0), L);
      for (const q of L) for (let k = 0; k < 8; k++) { const P = [0, 1, 2].map(j => k >> j & 1 ? q.m.hi[j] : q.m.lo[j]); for (let j = 0; j < 3; j++) { const v = q.M[j] * P[0] + q.M[4 + j] * P[1] + q.M[8 + j] * P[2] + q.M[12 + j]; lo[j] = Math.min(lo[j], v); hi[j] = Math.max(hi[j], v); } }
      const r = Math.hypot(...[0, 1, 2].map(j => hi[j] - lo[j])) / 2; const grup = t.kat === 'Piyade / personel' && Math.max(hi[0] - lo[0], hi[2] - lo[2]) > 2; // asker grupları yukarıdan: askerler arka arkaya binmesin
      Object.assign(V.cam, { x: (lo[0] + hi[0]) / 2, y: (lo[1] + hi[1]) / 2, z: (lo[2] + hi[2]) / 2, yaw: grup ? .25 : .55, pitch: grup ? 1.0 : .42, d: r * (grup ? 2.7 : 2.3) });
      V.ciz(L, { zemin: false, T: 0, dpr: 1, opak: 1 }); x.drawImage(c, i % SN * W, Math.floor(i / SN) * H, W, H);
    }
    return [A.length, o.toDataURL('image/webp', .82)];
  });
  fs.writeFileSync(path.join(KOK, 'resimler.webp'), Buffer.from(d[1].split(',')[1], 'base64')); console.log(d[0] + ' resim'); await b.close(); s.close();
})().catch(e => { console.error(e); process.exit(1); });

/* Sahne, kumanda ve arayüz. Açılar derecedir: 0 kuzey (-Z), 90 doğu (+X). Kule açısı gövdeye göredir. */
{
const $ = i => document.getElementById(i), KIYI = -85, HRT = !!window.CesiumCizim, ANAHTAR = HRT ? 'birlik-sahasi-harita' : 'birlik-sahasi-2';
const KAT = ['Araçlar', 'Kara araçları', 'Hava araçları', 'Deniz araçları', 'Piyade / personel', 'Yapılar ve nesneler', 'Alan / hat', 'Hedefler ve OWNSHIP'];
const EK = { // manifestte yalnızca teknik adı olan araçların görünen adları
  'CGF_ALTAY': 'Altay', 'CGF_T-64': 'T-64', 'CGF_LEO1A5': 'Leopard 1A5', 'CGF_LEO2A6': 'Leopard 2A6', 'CGF_M1A2': 'M1A2 Abrams', 'CGF_M60TM_FIRAT': 'M60TM Fırat', 'CGF_M60TM_VOLKAN': 'M60TM Volkan', 'OWNSHIP_ZPTZMA': 'ZPT / ZMA UKSS', 'CGF_M113_A2': 'M113 A2', 'CGF_TTZA': 'TTZA', 'CGF_ADVANCED ARMORED PERSONNEL CARRIER': 'Gelişmiş ZPT', 'CGF_ASKERI_TEKERLEKLI': 'Askeri Tekerlekli', 'CGF_ARMORED_COMBAT_VEHICLE': 'Zırhlı Muharebe Aracı', 'CGF_90': 'CGF 90', 'CGF_SU35': 'Su-35', 'CGF_IHA': 'İHA', 'CGF_MILITARY_TRUCK': 'Askeri Kamyon', 'CGF_PICKUP TRUCK': 'Pikap', 'CGF_SIVIL_ARAC': 'Sivil Araç', 'CGF_CAR-2': 'Otomobil 2', 'CGF_KURTARICI': 'Kurtarıcı', 'CGF_TANK_CARRIER': 'Tank Taşıyıcı', 'CGF_TANK_CARRIER_2': 'Tank Taşıyıcı 2', 'CGF_TANK_CARRIER_3': 'Tank Taşıyıcı 3'
};
let TUR = {}; // anahtar -> { ad, kat, dosya, kuleP, silahP, silahUst, don[], L, H, W, hiz, donus, y, ... }
function katalog(m) { // manifest.json'dan menüdeki bütün unsurları kurar
  const D = m._conventions, var_ = new Set(Object.values(m.names).map(v => v.files.body)), L = Object.entries(m.names);
  for (const [k, v] of Object.entries(m.types)) if (!var_.has(v.files.body) && !v.sameAs) L.push([k, { ...v, category: v.files.body.startsWith('hava') ? 'Hava araçları' : 'Araçlar' }]);
  const C = {};
  for (const [k, v] of L) {
    const [bL, bH, bW] = v.bodySize_LHW_m || v.detailedSize_LHW_m, kat = v.category, don = v.spinNodes || [], t = { ad: EK[k] || k, kat, f: v.files, kuleP: v.turretPivot, silahP: v.gunPivot, silahUst: v.gunParent, don, L: bL, H: bH, W: bW, hiz: 8, donus: 60, y: 0 };
    if (kat === 'Hava araçları' && IKI) { t.hiz = 30; t.donus = 75; } else if (kat === 'Hava araçları') { const rotor = don.some(x => x.includes('Rotor')); t.y = bL < 3 ? 4 : rotor ? 12 : don.length ? 16 : 20; if (k === 'Paramotor') t.y = 8; t.hiz = bL < 3 ? 10 : rotor ? 28 : don.length ? 25 : 45; t.donus = 75; t.ustAd = rotor ? 'Rotor' : don.length ? 'Pervane' : ''; }
    else if (kat === 'Deniz araçları') { t.hiz = 14; t.donus = 18; } else if (kat === 'Piyade / personel') { t.hiz = 4; t.donus = 120; } else if (kat === 'Araçlar' || kat === 'Kara araçları' || v.kind !== 'body') { t.hiz = 13; t.arac = 1; }
    t.kati = t.arac || kat === 'Piyade / personel' || kat === 'Yapılar ve nesneler' && !/köprü|bridge|tunnel|sisi|bush/i.test(k);
    t.kule = v.files.turret || don.some(x => /^Top/.test(x)) ? 'Kule' : ''; t.silah = v.files.gun || don.some(x => /YakinSavunma|RAM/.test(x)) ? 'Silah' : '';
    t.ana = kat === 'Piyade / personel' ? 'Personel' : t.arac || t.y || kat === 'Deniz araçları' ? 'Gövde' : 'Nesne'; C[k] = t;
  }
  return C;
}
const DUR = ['Sağlam', 'Hasarlı', 'İmha'], DURP = ['Sağlam', 'Yaralı', 'Etkisiz'], PAKET = (p => p.get('paket') === '2b' ? '2b' : p.get('paket') === 'basit' || p.get('basit') === '1' ? 'basit' : '')(new URLSearchParams(location.search)), BASIT = PAKET === 'basit', IKI = PAKET === '2b', YOL = IKI ? '2b/' : BASIT ? 'basit/' : 'modeller/';
// Bir düğümün görevi: hangi hasar alanına bağlı, hangi eksende kendi döner
const ROL = (t, ad) => /^Top/.test(ad) ? { p: 'kd', a: 'k' } : /YakinSavunma|RAM/.test(ad) ? { p: 'sd', a: 's' } : /Radar/.test(ad) ? { p: 'gd', e: 'y', v: 1.6 } : /TailRotor/.test(ad) ? { p: 'rd', e: 'z', v: 22 } : /Prop/.test(ad) ? { p: 'rd', e: 'x', v: 20 } : /Rotor/.test(ad) ? { p: 'rd', e: 'y', v: /Lower|Arka/.test(ad) ? -14 : 14 } : { p: 'gd', sabit: 1 }; // adı tanınmayan düğüm (ör. gruptaki asker) gövdenin sabit parçasıdır
const RENK = [[-1, 0, 0], [0, .66, .86], [.91, .19, .16], [.12, .69, .23]], CSS = ['#a9ad8a', '#00a8dc', '#e8302a', '#1faf3a']; // dost mavi, düşman kırmızı, tarafsız yeşil: net ve opak (NATO sembol renklerine yakın)
const N = a => ((a % 360) + 360) % 360, RAD = Math.PI / 180, dar = () => innerWidth <= 700, yavas = matchMedia('(prefers-reduced-motion:reduce)').matches;
let S = [], sec = null, taraf = 0, opak = .6, opakI = .1, kilit = true, no = 1, kirli = true, rotor = 0, zaman = 0, geri = null, tutulan = null, panYer = null;
let V; try { V = HRT ? new CesiumCizim($('gl')) : new Cizim($('gl')); } catch (e) { $('yukM').textContent = 'Bu tarayıcı WebGL2 açamadı. Güncel bir tarayıcıyla dene.'; $('yukP').hidden = true; throw e; }
const T = u => TUR[u.t], egik = u => HRT && T(u).arac && !hava(u), zem = u => HRT ? V.zemin(u, egik(u), T(u).L, T(u).W) : { y: 0, p: 0, r: 0 }, hava = u => T(u).y > 0, irt = u => hava(u) && u.h > 0 ? u.h : T(u).y, egm = u => hava(u) ? u.e || 0 : 0, Yer = u => zem(u).y + irt(u), kap = (u, p) => kilit && u[p] > 0, parcaAd = u => ({ gd: T(u).ana, kd: T(u).kule, sd: T(u).silah, rd: T(u).ustAd || '' }), anaUst = u => T(u).kule ? ['k', 'kd'] : T(u).silah ? ['s', 'sd'] : null;
const yaricap = u => Math.max(T(u).L, T(u).W) / 2, govdeR = u => Math.max(.5, (T(u).L + T(u).W) / 4);
const bul = () => S.find(u => u.id === sec);

/* ---- kayıt ---- */
const ONIZ = new URLSearchParams(location.search).get('onizle'); // indirme sayfasından tek model önizlemesi: kayıtlı sahneye dokunmaz
let kz; const kaydet = () => { kirli = true; if (ONIZ) return; clearTimeout(kz); kz = setTimeout(() => { try { localStorage.setItem(ANAHTAR, JSON.stringify({ S, sec, opak, opakI, kilit, ok: 2 })); } catch {} }, 300); };
const ornek = () => [['CGF_ALTAY', 0, 0, 0, 35, 40], ['Leopard 2A4', 0, -16, -3, 20, 60, 0, 1], ['M1A1', 0, 16, 5, 350, 330, 1], ['CGF_M60TM_VOLKAN', 0, -4, 18, 20, 20], ['Kirpi-2', 0, -22, 16, 30, 0], ['MANGA TSK Personeli', 0, 9, 12, 30, 0], ['T14 Armata', 2, -8, -34, 190, 25, 0, 1], ['T-90', 2, 12, -32, 215, 310, 2, 1], ['ZSU-23-4', 2, 33, -30, 200, 0], ['MKE Yavuz T-155', 0, -38, 10, 30, 340], ['T-129 ATAK', 0, 30, -8, 10, 0], ['House Type 2', 0, -38, -40, 0, 0], ['Tree Sidr', 0, -24, -46, 0, 0], ['Tree Sidr', 0, 46, -46, 70, 0], ['Fırkateyn', 0, 40, -160, 80, 0]].filter(x => TUR[x[0]] && !(HRT && /House|Tree|Fırka/.test(x[0]))).map(([t, f, x, z, g, k, gd = 0, kd = 0]) => yeni({ t, f, x, z, g, k, gd, kd }));
const yeni = u => ({ id: no++, t: '', f: 0, x: 0, z: 0, g: 0, k: 0, s: 0, gd: 0, kd: 0, sd: 0, rd: 0, ...u });

/* ---- modelleri gerektikçe yükleme ---- */
const bek = new Map();
function model(f) { if (!bek.has(f)) bek.set(f, fetch(YOL + f.split('/').map(encodeURIComponent).join('/')).then(async r => { if (!r.ok) throw new Error(f + ' ' + r.status); V.ekle(f, await r.arrayBuffer()); kirli = true; }).catch(e => { bek.delete(f); throw e; })); return bek.get(f); }
const yukle = u => Promise.all(Object.values(T(u).f).map(model)); const hazir = u => Object.values(T(u).f).every(f => V.mod[f]);

/* ---- bilgi çubuğu ---- */
let bz; function bildir(m, g) { geri = g || null; $('bilM').textContent = m; $('bilG').hidden = !g; $('bil').hidden = false; clearTimeout(bz); bz = setTimeout(() => $('bil').hidden = true, g ? 6000 : 2600); }
$('bilG').onclick = () => { geri?.(); $('bil').hidden = true; };

/* ---- birlik işlemleri ---- */
function yerSinir(u) { if (HRT) { u.x = Math.max(-5000, Math.min(5000, u.x)); u.z = Math.max(-5000, Math.min(5000, u.z)); return; } if (T(u).kat === 'Deniz araçları') u.z = Math.min(u.z, KIYI - 12 - (Math.abs(Math.cos(u.g * RAD)) * T(u).L + T(u).W) / 2); else if (!hava(u) && T(u).hiz !== 8) u.z = Math.max(u.z, KIYI + 12); u.x = Math.max(-600, Math.min(600, u.x)); u.z = Math.max(-700, Math.min(400, u.z)); }
function carpar(u, x, z) { if (hava(u) || !T(u).kati) return null; for (const o of S) if (o !== u && !hava(o) && T(o).kati) { const r = (govdeR(u) + govdeR(o)) * .82, y = Math.hypot(o.x - x, o.z - z); if (y < r && y < Math.hypot(o.x - u.x, o.z - u.z)) return o; } return null; }
function ekle(t) {
  const s = bul(), c = TUR[t], deniz = c.kat === 'Deniz araçları', u = yeni({ t, f: taraf, x: s ? s.x : V.cam.x, z: s ? s.z : V.cam.z, g: deniz ? 90 : s && c.hiz !== 8 ? s.g : 0 }), R = yaricap(u), mx = u.x, mz = deniz || HRT ? u.z : Math.max(u.z, KIYI + 14 + R);
  for (let i = 0; i < 120; i++) { const a = i * 2.4, r = i ? Math.max(1.5, R * .9) * (1 + Math.sqrt(i)) : 0; u.x = mx + Math.cos(a) * r; u.z = mz + Math.sin(a) * r; yerSinir(u); if (!S.some(o => Math.hypot(o.x - u.x, o.z - u.z) < (R + yaricap(o)) * .85 + .5)) break; }
  S.push(u); seci(u.id); odak(u); bildir(hazir(u) ? c.ad + ' eklendi' : c.ad + ' yükleniyor'); kaydet(); if (dar()) ac(null);
  yukle(u).then(() => { if (sec === u.id) bildir(c.ad + ' eklendi'); }, () => { S = S.filter(x => x !== u); if (sec === u.id) seci(null); kaydet(); bildir(c.ad + ' yüklenemedi. Bağlantını kontrol edip yeniden ekle.'); });
}
function sil() { const u = bul(); if (!u) return; const i = S.indexOf(u); S.splice(i, 1); seci(null); kaydet(); bildir(T(u).ad + ' silindi', () => { S.splice(i, 0, u); seci(u.id); kaydet(); }); }
function degis(liste, m) { const e = S, es = sec; S = liste; S.forEach(u => yukle(u).catch(() => {})); seci(S[0]?.id ?? null); if (S[0]) odak(S[0]); kaydet(); bildir(m, () => { S = e; seci(es); kaydet(); }); }
function odak(u) { const L = Math.max(yaricap(u) * 2, T(u).H), d = Math.max(3, L * (dar() ? 4.4 : 3.6)); if (L > 18 || L < 3.5 || hedef.d > d * 2.2) hedef.d = d; else hedef.d = Math.max(hedef.d, d); }
const hedef = { x: 0, z: 0, d: 44 };
function seci(id) { sec = id; panel(); kirli = true; }

/* ---- panel ---- */
const OK = { sol: 'M4 3v6h6M4.5 9a8 8 0 1 1-1 5', sag: 'M18 3v6h-6M17.5 9a8 8 0 1 0 1 5' }, svg = (d, n = 22) => `<svg width="${n}" height="${n}" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const SATIR = [['g', 'gd'], ['k', 'kd'], ['s', 'sd'], ['r', 'rd']], IKIDUR = ['kd', 'sd']; // kule ve silahın imha durumu yok
$('pR').innerHTML = SATIR.map(([a, d]) => `<div class="par" id="par-${a}" data-a="${a}" data-p="${d}"><div class="s"><b></b><button data-y="-15">${svg(OK.sol)}</button><output></output><button data-y="15">${svg(OK.sag)}</button></div><div class="hs" role="group">${[0, 1, 2].map(i => `<button data-d="${i}"></button>`).join('')}</div></div>`).join('') + [['h', 'Yükseklik', 'M11 18V4M5 10l6-6 6 6', 'M11 4v14M5 12l6 6 6-6'], ['e', 'Eğim', 'M4 15l7-7 7 7', 'M4 7l7 7 7-7']].map(([a, n, yu, as]) => `<div class="par ek" id="par-${a}" data-a="${a}" hidden><div class="s"><b>${n}</b><button data-y="-1" aria-label="${n} azalt">${svg(as)}</button><output></output><button data-y="1" aria-label="${n} artır">${svg(yu)}</button></div></div>`).join('');
$('kN').innerHTML = Array.from({ length: 24 }, (_, i) => `<path d="M0-78V${i % 6 ? -74 : -70}" stroke="#b4d0d0" stroke-width="${i % 6 ? 1 : 2}" transform="rotate(${i * 15})"/>`).join('') + '<path d="M-5-64L0-76 5-64Z" fill="#ff6a55"/>';
$('pR').onclick = e => {
  const b = e.target.closest('button'), u = bul(); if (!b || !u) return; const p = b.closest('.par').dataset;
  if (p.a === 'h' || p.a === 'e') { if (kap(u, 'gd')) return; ekAyar(u, p.a, +b.dataset.y); } else if (b.dataset.d) u[p.p] = +b.dataset.d; else u[p.a] = N(u[p.a] + +b.dataset.y); panel(); kaydet();
};
const yon = (u, a) => a === 'g' ? u.g : a === 'k' ? N(u.g + u.k) : N(u.g + (T(u).silahUst === 'turret' ? u.k : 0) + u.s);
const IRT_MAX = 3000; // uçan birimin yüksekliği (m) ve burun eğimi (°): u.h, u.e
function ekAyar(u, a, y) {
  if (a === 'h') { const h = irt(u), adim = h < 10 ? 1 : h < 50 ? 5 : h < 200 ? 10 : 50; u.h = Math.max(.5, Math.min(IRT_MAX, Math.round((h + y * adim) / adim) * adim)); }
  else u.e = Math.max(-90, Math.min(90, Math.round(((u.e || 0) + y * 15) / 15) * 15));
}
function panel() {
  const u = bul(); $('pan').hidden = !u; $('pad').hidden = !u; if (!u) return; const t = T(u), A = parcaAd(u), ust = anaUst(u), D = t.ana === 'Personel' ? DURP : DUR;
  $('pA').textContent = t.ad; $('pT').style.background = CSS[u.f]; $('kK').style.display = ust ? '' : 'none';
  for (const [a, d] of SATIR) {
    const e = $('par-' + a), off = kap(u, d), n = A[d]; e.hidden = !n; if (!n) continue; e.classList.toggle('off', off); e.querySelector('b').textContent = n; e.querySelector('.hs').setAttribute('aria-label', n + ' durumu');
    e.querySelectorAll('.s button').forEach((b, i) => { b.disabled = off; b.style.visibility = a === 'r' ? 'hidden' : ''; b.setAttribute('aria-label', `${n} 15 derece ${i ? 'sağa' : 'sola'}`); }); e.querySelectorAll('.hs button').forEach((b, i) => { b.textContent = D[i]; b.hidden = i === 2 && IKIDUR.includes(d); b.setAttribute('aria-pressed', u[d] === i); });
    e.querySelector('output').textContent = off ? (a === 'r' ? '' : 'devre dışı') : a === 'r' ? '' : String(Math.round(yon(u, a)) % 360).padStart(3, '0') + '°';
  }
  for (const a of ['h', 'e']) { const e = $('par-' + a), off = kap(u, 'gd'); e.hidden = !hava(u); if (e.hidden) continue; e.classList.toggle('off', off); e.querySelectorAll('button').forEach(b => b.disabled = off); e.querySelector('output').textContent = a === 'h' ? (irt(u) < 10 && irt(u) % 1 ? irt(u).toFixed(1).replace('.', ',') : Math.round(irt(u))) + ' m' : (egm(u) > 0 ? '+' : '') + Math.round(egm(u)) + '°'; }
  $('kG').classList.toggle('kap', kap(u, 'gd')); $('kK').classList.toggle('kap', !!ust && kap(u, ust[1])); for (const b of document.querySelectorAll('#pad [data-k]')) { const ku = b.dataset.k.startsWith('kule'); b.disabled = ku ? !ust || kap(u, ust[1]) : kap(u, 'gd'); }
}
function kadran(u) { const y = V.cam.yaw / RAD; $('kN').setAttribute('transform', `rotate(${y})`); $('kG').setAttribute('transform', `rotate(${u.g + y})`); $('kK').setAttribute('transform', `rotate(${yon(u, anaUst(u)?.[0] || 'g') + y})`); }
for (const [i, sc] of [['kG', () => ['g', 'gd']], ['kK', anaUst]]) { // kadranda sürükleyerek çevirme
  const e = $(i); let bas = null; const aci = ev => { const r = $('kad').getBoundingClientRect(); return Math.atan2(ev.clientX - r.left - r.width / 2, -(ev.clientY - r.top - r.height / 2)) / RAD - V.cam.yaw / RAD; };
  e.onpointerdown = ev => { const u = bul(); if (!u || kap(u, sc(u)[1])) return; e.setPointerCapture(ev.pointerId); bas = 1; e.onpointermove(ev); };
  e.onpointermove = ev => { const u = bul(); if (!bas || !u) return; const h = aci(ev), a = sc(u)[0]; u[a] = N(a === 'g' ? h : h - u.g); panel(); kaydet(); };
  e.onpointerup = e.onpointercancel = () => bas = null;
}
$('bSil').onclick = sil; $('bKuc').onclick = () => { const k = !$('panI').hidden; $('panI').hidden = k; $('bKuc').setAttribute('aria-expanded', !k); $('bKuc').setAttribute('aria-label', k ? 'Paneli aç' : 'Paneli küçült'); $('bKuc').firstElementChild.style.transform = k ? 'rotate(180deg)' : ''; kirli = true; };
{ let b = null; const h = $('panB'); h.onpointerdown = e => { if (e.target.closest('button')) return; const r = $('pan').getBoundingClientRect(); b = [e.clientX - r.left, e.clientY - r.top]; h.setPointerCapture(e.pointerId); }; h.onpointermove = e => { if (b) { panYer = [e.clientX - b[0], e.clientY - b[1]]; kirli = true; } }; h.onpointerup = h.onpointercancel = () => b = null; h.ondblclick = () => { panYer = null; kirli = true; }; }
let pK = [0, 0];
function panelYer(u, hemen) { // panel birliğin yanında yüzer; başlığından sürüklenirse bırakıldığı yerde kalır
  const p = $('pan'), w = p.offsetWidth, h = p.offsetHeight, pd = $('pad'); let x, y;
  if (dar()) pd.style.bottom = '8px';
  if (panYer) [x, y] = panYer;
  else if (dar()) { x = 8; y = innerHeight - h - 8; pd.style.bottom = h + 16 + 'px'; }
  else { const R = yaricap(u), [sx, sy] = V.ekran(u.x, Yer(u) + T(u).H / 2, u.z), [ox] = V.ekran(u.x + V.R[0] * R, Yer(u), u.z + V.R[2] * R); x = sx + Math.abs(ox - sx) + 28; y = sy - h / 2; if (x + w > innerWidth - 16) x = sx - Math.abs(ox - sx) - 28 - w; }
  x = Math.max(8, Math.min(innerWidth - w - 8, x)); y = Math.max(dar() ? 8 : 68, Math.min(innerHeight - h - 8, y)); const k = hemen || panYer || dar() ? 1 : .3; pK[0] += (x - pK[0]) * k; pK[1] += (y - pK[1]) * k; p.style.transform = `translate(${Math.round(pK[0])}px,${Math.round(pK[1])}px)`;
  if (!dar()) pd.style.bottom = '';
}

/* ---- menüler ---- */
function ac(i) { for (const [m, b] of [['menu', 'bEkle'], ['ayar', 'bAyar'], ['konum', 'bKonum']]) { const a = m === i && $(m).hidden; $(m).hidden = !a; $(b).setAttribute('aria-expanded', a); } }
$('bEkle').onclick = () => ac('menu'); $('bAyar').onclick = () => ac('ayar'); document.querySelectorAll('[data-kapat]').forEach(b => b.onclick = () => ac(null));
const tb = [...$('taraf').children]; tb.forEach((b, i) => b.onclick = () => { taraf = i; tb.forEach((x, j) => x.setAttribute('aria-pressed', i === j)); });
let kat = KAT[0]; const duz = x => x.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function listele() {
  const q = duz($('ara').value.trim()), A = Object.entries(TUR).map(([k, t], i) => [k, t, i]), L = A.filter(([k, t]) => q ? duz(t.ad + ' ' + k + ' ' + t.kat).includes(q) : t.kat === kat); if (!q && kat === KAT[0]) L.sort((a, b) => (b[0] === 'CGF_ALTAY') - (a[0] === 'CGF_ALTAY'));
  $('kat').innerHTML = KAT.map(k => `<button data-kt="${k}" aria-pressed="${!q && k === kat}">${k.replace('Hedefler ve OWNSHIP', 'Hedefler').replace('Piyade / personel', 'Personel').replace('Yapılar ve nesneler', 'Yapılar')}</button>`).join('');
  const iz = document.createElement('div'); iz.className = 'izg'; for (const [k, t, i] of L) { const b = document.createElement('button'), r = document.createElement('i'); b.dataset.t = k; r.style.backgroundPosition = `${(i % 17) / 16 * 100}% ${Math.floor(i / 17) / (Math.ceil(A.length / 17) - 1) * 100}%`; b.append(r, t.ad); iz.append(b); }
  const p = document.createElement('p'); p.textContent = 'Bu adla bir unsur yok. Daha kısa bir sözcük dene.'; $('liste').replaceChildren(L.length ? iz : p); $('liste').scrollTop = 0;
}
$('ara').oninput = listele; $('kat').onclick = e => { const b = e.target.closest('[data-kt]'); if (b) { const x = $('kat').scrollLeft; kat = b.dataset.kt; $('ara').value = ''; listele(); $('kat').scrollLeft = x; } };
$('liste').onclick = e => { const b = e.target.closest('[data-t]'); if (b) ekle(b.dataset.t); };
$('opak').oninput = e => { opak = e.target.value / 100; $('opakY').textContent = '%' + e.target.value; kaydet(); }; $('opakI').oninput = e => { opakI = e.target.value / 100; $('opakIY').textContent = '%' + e.target.value; kaydet(); }; $('kilit').onchange = e => { kilit = e.target.checked; panel(); kaydet(); };
$('bTemiz').onclick = () => degis([], 'Saha boşaltıldı'); $('bOrnek').onclick = () => degis(ornek(), 'Örnek saha kuruldu');

/* ---- kumanda ---- */
const tus = new Set(), HAR = { ArrowUp: 'ileri', ArrowDown: 'geri', ArrowLeft: 'sol', ArrowRight: 'sag', KeyQ: 'kuleSol', KeyE: 'kuleSag', KeyR: 'yukari', KeyF: 'asagi', KeyT: 'burunYukari', KeyG: 'burunAsagi' };
const PADD = [['kuleSol', 'Kuleyi sola çevir', OK.sol], ['ileri', 'İleri', 'M11 18V4M5 10l6-6 6 6'], ['kuleSag', 'Kuleyi sağa çevir', OK.sag], ['sol', 'Gövdeyi sola çevir', 'M18 11H4M10 5l-6 6 6 6'], ['geri', 'Geri', 'M11 4v14M5 12l6 6 6-6'], ['sag', 'Gövdeyi sağa çevir', 'M4 11h14M12 5l6 6-6 6']];
$('pad').innerHTML = PADD.map(([k, a, d]) => `<button data-k="${k}" aria-label="${a}"${k.startsWith('kule') ? ' style="color:var(--acc)"' : ''}>${svg(d, 26)}</button>`).join('');
for (const b of $('pad').children) { const k = b.dataset.k, bit = () => { tus.delete('p' + k); b.classList.remove('bas'); }; b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); tus.add('p' + k); b.classList.add('bas'); uyar(k); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = bit; b.oncontextmenu = e => e.preventDefault(); }
const basili = k => tus.has(k) || tus.has('p' + k);
function uyar(k) { const u = bul(); if (!u) return; const ku = k.startsWith('kule'); if (ku ? anaUst(u) && kap(u, anaUst(u)[1]) : kap(u, 'gd')) bildir(parcaAd(u)[ku ? anaUst(u)[1] : 'gd'] + ' devre dışı'); }
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey) { if (e.code === 'KeyZ' && geri) { e.preventDefault(); $('bilG').click(); } return; } if (e.target.matches?.('input:not([type=checkbox])') && e.code !== 'Escape') return;
  const k = HAR[e.code]; if (k) { e.preventDefault(); if (!e.repeat) { tus.add(k); uyar(k); } } else if (e.code === 'Delete') sil(); else if (e.code === 'Escape') { if (['menu', 'ayar', 'konum'].some(i => !$(i).hidden)) ac(null); else seci(null); }
});
addEventListener('keyup', e => { const k = HAR[e.code]; if (k) tus.delete(k); }); addEventListener('blur', () => tus.clear());
function sur(dt) {
  const u = bul(); if (!u) return; const t = T(u), us = anaUst(u), i = (basili('ileri') ? 1 : 0) - (basili('geri') ? .6 : 0), d = (basili('sag') ? 1 : 0) - (basili('sol') ? 1 : 0), k = (basili('kuleSag') ? 1 : 0) - (basili('kuleSol') ? 1 : 0); let o = 0;
  if (k && us && !kap(u, us[1])) { u[us[0]] = N(u[us[0]] + k * 50 * dt); o = 1; }
  if (kap(u, 'gd')) { hiz = 0; if (o) { panel(); kaydet(); } return; }
  if (hava(u)) { const yy = (basili('yukari') ? 1 : 0) - (basili('asagi') ? 1 : 0), ee = (basili('burunYukari') ? 1 : 0) - (basili('burunAsagi') ? 1 : 0), h = irt(u);
    if (yy) { u.h = Math.max(.5, Math.min(IRT_MAX, h + yy * Math.max(1, h * .5) * dt)); o = 1; } if (ee) { u.e = Math.max(-90, Math.min(90, (u.e || 0) + ee * 45 * dt)); o = 1; } }
  if (d) { u.g = N(u.g + d * t.donus * dt * (i < 0 ? -1 : 1)); o = 1; }
  hiz += (i * t.hiz - hiz) * (1 - Math.exp(-dt * 5)); if (!i && Math.abs(hiz) < .05) hiz = 0;
  if (hiz) { const x = u.x + Math.sin(u.g * RAD) * hiz * dt, z = u.z - Math.cos(u.g * RAD) * hiz * dt; if (carpar(u, x, z)) hiz = 0; else { u.x = x; u.z = z; yerSinir(u); } o = 1; }
  if (o) { if (d) yerSinir(u); panel(); kaydet(); }
}
let hiz = 0, sonSec = null;

/* ---- dokunma ve fare ---- */
function vur(px, py) { // ışın ile birlik kutusunun kesişimi
  const d = V.isin(px, py), e = V.goz; let en = null, ey = 1e9;
  for (const u of S) { const t = T(u), R = [t.L / 2, t.H, t.W / 2], lo = [-R[0], t.y ? -R[1] / 2 : 0, -R[2]], hi = [R[0] + (t.kule ? 1.5 : 0), t.y ? R[1] / 2 : R[1] + (t.kule && t.arac ? 1 : 0), R[2]], pay = Math.min(.5, t.L * .4 + .1), a = (90 - u.g) * RAD, c = Math.cos(a), s = Math.sin(a), ox = e[0] - u.x, oy = e[1] - Yer(u), oz = e[2] - u.z, O = [c * ox - s * oz, oy, s * ox + c * oz], D = [c * d[0] - s * d[2], d[1], s * d[0] + c * d[2]]; let a0 = 0, a1 = 1e9; for (let i = 0; i < 3; i++) { let x = (lo[i] - pay - O[i]) / D[i], y = (hi[i] + pay - O[i]) / D[i]; if (x > y) [x, y] = [y, x]; a0 = Math.max(a0, x); a1 = Math.min(a1, y); } if (a0 < a1 && a0 < ey) { ey = a0; en = u; } }
  return en;
}
const P = new Map(); let ilk = null, iki = null, oynadi = 0; const cv = $('gl');
cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); document.activeElement?.blur?.(); if (P.size === 1) { const u = vur(e.clientX, e.clientY); ilk = { x: e.clientX, y: e.clientY, u, b: e.button }; oynadi = 0; cv.classList.add('tut'); } else { iki = null; tutulan = null; oynadi = 1; } };
cv.onpointermove = e => {
  const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]);
  if (P.size === 2) { const [a, b] = [...P.values()], m = { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, r: Math.hypot(a[0] - b[0], a[1] - b[1]) }; if (iki) { yakin(iki.r / m.r); kaydir(m.x - iki.x, m.y - iki.y); } iki = m; return; }
  if (!ilk || !oynadi && Math.hypot(e.clientX - ilk.x, e.clientY - ilk.y) < 6) return;
  if (!oynadi) { oynadi = 1; if (ilk.u && ilk.u.id === sec && ilk.b === 0) { const y = V.yer(ilk.x, ilk.y, Yer(ilk.u)); if (y) tutulan = { u: ilk.u, dx: ilk.u.x - y[0], dz: ilk.u.z - y[1] }; } }
  if (tutulan) { const u = tutulan.u, y = V.yer(e.clientX, e.clientY, Yer(u)); if (y) { u.x = y[0] + tutulan.dx; u.z = y[1] + tutulan.dz; yerSinir(u); kaydet(); } return; }
  if (ilk.b === 2 || ilk.b === 1) kaydir(dx, dy); else { V.cam.yaw -= dx * .006; V.cam.pitch = Math.max(.14, Math.min(1.5, V.cam.pitch + dy * .005)); kirli = true; }
};
cv.onpointerup = cv.onpointercancel = e => { if (P.size === 1 && !oynadi && e.type === 'pointerup') { if (ilk?.u) seci(ilk.u.id); else { seci(null); ac(null); } } P.delete(e.pointerId); iki = null; if (!P.size) { ilk = tutulan = null; cv.classList.remove('tut'); } };
cv.oncontextmenu = e => e.preventDefault(); cv.addEventListener('wheel', e => { e.preventDefault(); yakin(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0035)); }, { passive: false });
let takip = true; const yakin = k => { hedef.d = Math.max(1.2, Math.min(HRT ? 8000 : 600, hedef.d * k)); kirli = true; };
function kaydir(dx, dy) { takip = false; const k = V.cam.d * .75 / innerHeight, c = Math.cos(V.cam.yaw), s = Math.sin(V.cam.yaw), f = 1 / Math.max(.4, Math.sin(V.cam.pitch)); hedef.x -= (dx * c + dy * s * f) * k; hedef.z -= (-dx * s + dy * c * f) * k; V.cam.x = hedef.x; V.cam.z = hedef.z; kirli = true; }

/* ---- döngü ---- */
function kare() { const r = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * r), h = Math.round(innerHeight * r); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } V.cw = innerWidth; V.ch = innerHeight; V.dpr = r; kirli = true; }
addEventListener('resize', kare);
function parcalari(u, G, L) { // birliğin bütün düğümlerini dünya matrisleriyle listeler
  const t = T(u), kes = t.kat === 'Deniz araçları' ? 0 : undefined, bos = p => p === 'kd' ? u.kd > 0 : p === 'sd' && (u.sd > 0 || t.silahUst === 'turret' && u.kd > 0), at = (m, M, p, ust) => L.push({ m, M, id: u.id, ust, renk: RENK[u.f], durum: IKIDUR.includes(p) ? (bos(p) ? 3 : 0) : u[p], kes }); // kule ve silah: sağlam ya da hasarlı (içi boş çerçeve); kuleye bağlı silah kuleyle birlikte boşalır
  const don = (M, o, e, a) => M4.carp(M, M4.don(e, a, o[0], o[1], o[2])), B = V.mod[t.f.body]; if (!hazir(u)) return;
  const yer = n => n.yaw || n.o[0] || n.o[1] || n.o[2] ? don(G, n.o, 'y', n.yaw) : G; // düğümün kendi konumu ve yönü (grup dosyalarında her asker ayrı düğüm)
  B.forEach((n, i) => { if (!i) return at(n, yer(n), 'gd', 0); const r = ROL(t, n.ad); if (r.sabit) return at(n, yer(n), 'gd', 0); at(n, don(G, n.o, r.e || 'y', r.a ? -u[r.a] * RAD : u[r.p] ? 0 : rotor * r.v), r.p, 1); });
  let K = G; if (t.f.turret) { K = don(G, t.kuleP, 'y', -u.k * RAD); V.mod[t.f.turret].forEach(n => at(n, K, 'kd', 1)); }
  if (t.f.gun) { const M = don(t.silahUst === 'turret' ? K : G, t.silahP, 'y', -u.s * RAD); V.mod[t.f.gun].forEach(n => at(n, M, 'sd', 2)); }
}
function cizHepsi() {
  const L = [], u0 = bul(); const G = u => { const z = zem(u), M0 = M4.donY((90 - u.g) * RAD, u.x, z.y + irt(u), u.z), M = egm(u) ? M4.carp(M0, M4.don('z', egm(u) * RAD, 0, 0, 0)) : M0; return egik(u) ? M4.carp(M, M4.carp(M4.don('z', z.p, 0, 0, 0), M4.don('x', -z.r, 0, 0, 0))) : M; }; for (const u of S) parcalari(u, G(u), L);
  V.ciz(L, { T: zaman, kiyi: KIYI, opak, opakI, dpr: V.dpr, secim: u0 && [u0.x, u0.z, Math.max(.7, yaricap(u0) * (T(u0).arac ? 1.25 : 1.15)), zem(u0).y], egim: u0 && egik(u0) ? G(u0) : null, secimRenk: [.97, 1, .80] });
}
let once = 0, sonra = 0;
function adim(t) {
  const dt = Math.min(.05, (t - once) / 1000 || 0); once = t; if (sonSec !== sec) { sonSec = sec; hiz = 0; takip = true; } if (tus.size || hiz) takip = true; sur(dt);
  const u = bul(); if (u && takip && !tutulan) { hedef.x = u.x; hedef.z = u.z; } const C = V.cam, k = 1 - Math.exp(-dt * 6), hy = (HRT ? u && takip ? zem(u).y : V.yukseklik(hedef.x, hedef.z) : 0) + (u && takip ? irt(u) * (hedef.d < 60 ? 1 : .5) + Math.min(T(u).H, 6) * .3 : 0); if (Number.isNaN(C.y)) C.y = hy; if (Math.abs(hy - (C.y || 0)) > .02) { C.y = (C.y || 0) + (hy - (C.y || 0)) * (HRT && Math.abs(hy - C.y) > 60 ? 1 : k); kirli = true; } const dx = hedef.x - C.x, dz = hedef.z - C.z, dd = hedef.d - C.d, h = u && dar() && !panYer ? ($('pan').offsetHeight + 40) / innerHeight : 0, dk = h - V.kay[1];
  if (Math.abs(dx) + Math.abs(dz) + Math.abs(dd) + Math.abs(dk) * 20 > .02) { C.x += dx * k; C.z += dz * k; C.d += dd * k; V.kay = [0, V.kay[1] + dk * k]; kirli = true; }
  const canli = !yavas && !document.hidden; if (canli) { zaman += dt; if (S.some(x => T(x).don.length && !x.rd)) { rotor += dt; kirli = true; } else if (t - sonra > 60) kirli = true; }
  if (HRT && V.mesgul()) kirli = true; if (kirli) { kirli = false; sonra = t; cizHepsi(); if (u) { kadran(u); panelYer(u); } }
}
/* ---- harita konumu ---- */
function konumKur(k, kayit = true) { V.konum(k[0], k[1]); const m = k.map(x => x.toFixed(6)).join(', '); $('kIn').value = m; $('kD').textContent = m; V.cam.y = NaN; if (kayit) { try { localStorage.setItem('birlik-sahasi-konum', m); } catch {} history.replaceState(null, '', '?k=' + k.map(x => +x.toFixed(6)).join(',')); } kirli = true; }
$('kF').onsubmit = e => {
  e.preventDefault(); const m = $('kIn').value.trim(), k = HARITA_COZ(m); $('kH').hidden = !!k;
  if (!k) { $('kH').textContent = /goo\.gl/.test(m) ? "Kısa bağlantının içinde koordinat yok. Google Haritalar'da yere uzun bas, çıkan koordinatı kopyalayıp buraya yapıştır." : 'Koordinat anlaşılamadı. Örnek: 39.925018, 32.836956'; return; }
  if (!HRT) { location.search = '?k=' + k.join(',') + (ONIZ ? '&onizle=' + encodeURIComponent(ONIZ) : '') + (PAKET ? '&paket=' + PAKET : ''); return; } konumKur(k, !ONIZ); ac(null);
};
const HARITA_COZ = m => HARITA.coz(m); $('bKonum').onclick = () => ac('konum'); $('bDuz').hidden = !HRT; $('bDuz').onclick = () => location.href = location.pathname + (ONIZ ? '?onizle=' + encodeURIComponent(ONIZ) + (PAKET ? '&paket=' + PAKET : '') : '');
async function basla() {
  if (HRT) { let k = HARITA.coz(new URLSearchParams(location.search).get('k') || ''), ilk = !k; if (!k) try { k = HARITA.coz(localStorage.getItem('birlik-sahasi-konum') || ''); ilk = !k; } catch {} konumKur(k || [39.925018, 32.836956], !!k && !ONIZ); if (ilk && !ONIZ) ac('konum'); V.arazi().then(ok => { if (!ok) bildir('Arazi yüksekliği alınamadı, zemin düz gösteriliyor'); kirli = true; }); }
  kare(); try { const r = await fetch(YOL + 'manifest.json'); if (!r.ok) throw new Error(r.status); TUR = katalog(await r.json()); } catch (e) { $('yukM').textContent = 'Model listesi okunamadı. Sayfayı bir web sunucusundan aç.'; $('yukP').hidden = true; return; }
  let k = null; try { k = ONIZ ? { S: [] } : JSON.parse(localStorage.getItem(ANAHTAR)); } catch {}
  if (Array.isArray(k?.S)) { const i = k.S.findIndex(u => u?.id === k.sec), e = k.S[i]; opak = k.ok === 2 && k.opak >= 0 && k.opak <= 1 ? k.opak : .6; opakI = k.ok === 2 && k.opakI >= 0 && k.opakI <= 1 ? k.opakI : .1; kilit = k.kilit !== false; S = k.S.filter(u => TUR[u?.t] && ['x', 'z', 'g', 'k', 's'].every(a => isFinite(u[a])) && [0, 1, 2, 3].includes(u.f) && ['gd', 'kd', 'sd', 'rd'].every(a => [0, 1, 2].includes(u[a]))); S.forEach(u => { u.id = no++; for (const p of IKIDUR) if (u[p] > 1) u[p] = 1; }); sec = S.includes(e) ? e.id : null; } else { S = ornek(); sec = S[0].id; }
  const F = [...new Set(S.flatMap(u => Object.values(T(u).f)))]; let n = 0, hata = 0; await Promise.all(F.map(f => model(f).catch(() => hata++).then(() => $('yukP').value = ++n / F.length * 100)));
  $('opak').value = Math.round(opak * 100); $('opakY').textContent = '%' + $('opak').value; $('opakI').value = Math.round(opakI * 100); $('opakIY').textContent = '%' + $('opakI').value; $('kilit').checked = kilit; if (dar()) hedef.d = 52;
  const u = bul(); if (u) { V.cam.x = hedef.x = u.x; V.cam.z = hedef.z = u.z; if (yaricap(u) > 9 || yaricap(u) < 1.8) odak(u); } V.cam.d = hedef.d; listele(); panel(); adim(0); if (u) panelYer(u, true); $('yuk').remove(); if (hata) bildir(hata + ' model yüklenemedi');
  { const p = new URLSearchParams(location.search), e = p.get('ekle'); if (e && !ONIZ) { p.delete('ekle'); history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : '')); if (TUR[e]) ekle(e); else bildir('Model bulunamadı: ' + e); } } // indirme sayfasından "Sahama ekle"
  if (ONIZ) { document.body.classList.add('onizle'); if (TUR[ONIZ]) ekle(ONIZ); else bildir('Model bulunamadı: ' + ONIZ); }
  const dongu = t => { if (!window.__dur) adim(t); requestAnimationFrame(dongu); }; requestAnimationFrame(dongu);
}
window.__saha = { // tarayıcı konsolundan denemek için
   adim, get S() { return S; }, V, seci, get sec() { return sec; }, hedef, model, parcalari, yeni, get TUR() { return TUR; }, kirlet() { kirli = true; } };
basla();
}

{ // model sürümü: ayrıntılı ya da basit paket (aynı dosya adları ve pivotlar)
  const p0 = new URLSearchParams(location.search), su = p0.get('paket') === '2b' ? '2b' : p0.get('paket') === 'basit' || p0.get('basit') === '1' ? 'basit' : '', B = { '': document.getElementById('bAyr'), basit: document.getElementById('bBas'), '2b': document.getElementById('b2B') };
  for (const [k, b] of Object.entries(B)) if (b) { b.setAttribute('aria-pressed', k === su); b.onclick = () => { if (k === su) return; const p = new URLSearchParams(location.search); p.delete('basit'); k ? p.set('paket', k) : p.delete('paket'); location.search = p.toString(); }; } }

/* Birlik sahası: tank oyunu, sürüm 5: seviye, tunç (para birimi), garaj, tamir kiti, süreli maçlar.
   Sürüm 4'ten: kule ayrı yönetilir, kamera kulenin nişan aldığı yere bakar; dürbünle yakın görüş. Tek tank sürülür; bilgisayara ya da internetten oyunculara karşı üç mod oynanır.
   Açılar derecedir: 0 kuzey (-Z), 90 doğu (+X). Kule açısı gövdeye göredir. Birim metre ve saniyedir. */
{
const $ = i => document.getElementById(i), RAD = Math.PI / 180, N = a => ((a % 360) + 360) % 360, F = a => ((a + 540) % 360) - 180;
const HRT = !!window.CesiumCizim, YOL = '../modeller/', dar = () => innerWidth <= 700, dokun = matchMedia('(pointer:coarse)').matches;
const P = new URLSearchParams(location.search);
// eski önbellekte kalmış sayfa yeni betikle karışırsa eksik öğe olur: sayfayı bir kez taze yükle
{ const eks = ['dX', 'dTM', 'bTaram', 'bMermi', 'dondur', 'gorevL', 'kumY', 'joyAlan'].filter(i => !$(i)); if (eks.length) { let y = 0; try { y = +sessionStorage.getItem('birlik-tazele') || 0; } catch {} if (Date.now() - y > 60000) { try { sessionStorage.setItem('birlik-tazele', Date.now()); } catch {} location.replace(location.pathname + '?t=' + Date.now() + (P.get('k') ? '&k=' + P.get('k') : '')); throw new Error('Sayfa tazeleniyor'); } } }

/* ---- katalog: v1 ile aynı sıra, menü resimleri buna göre dizili ---- */
const EK = { 'CGF_ALTAY': 'Altay', 'CGF_T-64': 'T-64', 'CGF_LEO1A5': 'Leopard 1A5', 'CGF_LEO2A6': 'Leopard 2A6', 'CGF_M1A2': 'M1A2 Abrams', 'CGF_M60TM_FIRAT': 'M60TM Fırat', 'CGF_M60TM_VOLKAN': 'M60TM Volkan', 'OWNSHIP_ZPTZMA': 'ZPT / ZMA UKSS', 'CGF_M113_A2': 'M113 A2', 'CGF_TTZA': 'TTZA', 'CGF_ADVANCED ARMORED PERSONNEL CARRIER': 'Gelişmiş ZPT', 'CGF_ASKERI_TEKERLEKLI': 'Askeri Tekerlekli', 'CGF_ARMORED_COMBAT_VEHICLE': 'Zırhlı Muharebe Aracı', 'CGF_90': 'CGF 90', 'CGF_SU35': 'Su-35', 'CGF_IHA': 'İHA', 'CGF_MILITARY_TRUCK': 'Askeri Kamyon', 'CGF_PICKUP TRUCK': 'Pikap', 'CGF_SIVIL_ARAC': 'Sivil Araç', 'CGF_CAR-2': 'Otomobil 2', 'CGF_KURTARICI': 'Kurtarıcı', 'CGF_TANK_CARRIER': 'Tank Taşıyıcı', 'CGF_TANK_CARRIER_2': 'Tank Taşıyıcı 2', 'CGF_TANK_CARRIER_3': 'Tank Taşıyıcı 3' };
function katalog(m) {
  const kul = new Set(Object.values(m.names).map(v => v.files.body)), L = Object.entries(m.names);
  for (const [k, v] of Object.entries(m.types)) if (!kul.has(v.files.body) && !v.sameAs) L.push([k, { ...v, category: v.files.body.startsWith('hava') ? 'Hava araçları' : 'Araçlar' }]);
  // Ownship'lerde kule gövdeye katıldı (yalnız silah döner); oyunda tankların kulesi döner: aynı tankın kuleli dosyaları kullanılır
  const CGF = { 'M60T': 'CGF_M60TM', 'Modernize M60T': 'CGF_M60TM', 'Leopard 2A4': 'CGF_LEO2A4', 'Leopard 1T': 'CGF_LEO1T' }, ESKI = { 'M60A3': 1, 'M48A5T2': 1 };
  for (const e of L) { const [k, v] = e; if (!v.fixedTurretPivot) continue;
    const c = CGF[k] && m.types[CGF[k]];
    e[1] = c ? { ...v, files: c.files, turretPivot: c.turretPivot, gunPivot: c.gunPivot, gunParent: c.gunParent }
      : ESKI[k] ? { ...v, files: { body: `../v5/modeller/kara/${k}.glb`, turret: `../v5/modeller/kara/${k}_Turret.glb` }, turretPivot: v.fixedTurretPivot, gunPivot: undefined, gunParent: undefined }
      : { ...v, files: { body: v.files.body, turret: v.files.gun }, turretPivot: v.gunPivot, gunPivot: undefined, gunParent: undefined }; } // UKSS, SARP vb.: dönen silah kule gibi
  const C = {}; for (const [k, v] of L) { const [bL, bH, bW] = v.bodySize_LHW_m; C[k] = { ad: EK[k] || k, kat: v.category, f: v.files, kuleP: v.turretPivot, silahP: v.gunPivot, silahUst: v.gunParent, don: v.spinNodes || [], L: bL, H: bH, W: bW }; }
  return C;
}
let TUR = {}; const T = u => TUR[u.t];
/* ---- kademeler, profil ve ekonomi ---- */
const KADEME = [ // sv: gereken seviye; tank: fiyatlar
  { sv: 1, can: 100, hasar: 34, hiz: 9, dolum: 2.6, kule: 36, tank: { 'M48A5T2': 0, 'T-55': 0, 'M60A3': 400, 'T-62': 400, 'M60T': 700, 'Leopard 1T': 700 } },
  { sv: 3, can: 125, hasar: 40, hiz: 9.6, dolum: 2.4, kule: 40, tank: { 'CGF_T-64': 1500, 'CGF_LEO1A5': 1500, 'T-72': 1800, 'Modernize M60T': 1800, 'CGF_M60TM_FIRAT': 2200, 'PT-91': 2200 } },
  { sv: 5, can: 150, hasar: 46, hiz: 10.2, dolum: 2.2, kule: 44, tank: { 'M1A1': 3800, 'Leopard 2A4': 3800, 'T-80': 4000, 'CGF_M60TM_VOLKAN': 4400, 'T-90': 4600, 'Merkava': 4600 } },
  { sv: 8, can: 180, hasar: 52, hiz: 10.8, dolum: 2.0, kule: 48, tank: { 'Challenger 2': 7500, 'CGF_LEO2A6': 8000, 'CGF_M1A2': 8500, 'T14 Armata': 9000, 'CGF_ALTAY': 9500 } }
];
const kademe = t => Math.max(0, KADEME.findIndex(k => t in k.tank)), fiyat = t => KADEME[kademe(t)].tank[t] ?? 0, TANKLAR = () => KADEME.flatMap(k => Object.keys(k.tank)).filter(t => TUR[t]);
const PARCA = { zirh: ['Zırh', 'Gövde ve kule dayanıklılığı +%12'], top: ['Top', 'Mermi hasarı +%8'], motor: ['Motor', 'Hız, dönüş ve kule hızı +%6'], dolum: ['Dolum', 'Dolum süresi −%6'] }, PMAX = 5;
const parcaFiyat = (t, n) => Math.round((150 + 110 * kademe(t)) * (n + 1) / 10) * 10;
const SEVIYE = [0, 400, 1000, 1900, 3100, 4700, 6700, 9200, 12200, 15800, 20000], seviye = xp => { let i = 0; while (i < SEVIYE.length - 1 && xp >= SEVIYE[i + 1]) i++; return i + 1; };
const KIT = 150, KITMAX = 3, PARA = 'tunç', para = n => n.toLocaleString('tr-TR');
const PRA = 'birlik-tank-profil'; let PR = { xp: 0, para: 600, sahip: ['M48A5T2', 'T-55'], gel: {}, kit: 2, yuk: 2, kum: 10, kumYuk: 5, mad: {} };
try { const k = JSON.parse(localStorage.getItem(PRA)); if (k && typeof k === 'object') Object.assign(PR, k); } catch {} PR.kum ??= 10; PR.kumYuk ??= 5; PR.mad ??= {};
const kaydetPR = () => { try { localStorage.setItem(PRA, JSON.stringify(PR)); } catch {} };
const gel = t => PR.gel[t] || (PR.gel[t] = { zirh: 0, top: 0, motor: 0, dolum: 0 });
function ozellik(t, g = {}) { const k = KADEME[kademe(t)], c = Math.round(k.can * (1 + .12 * (g.zirh || 0))), m = 1 + .06 * (g.motor || 0); return { can: c, kcan: Math.round(c * .8), hasar: Math.round(k.hasar * (1 + .08 * (g.top || 0))), hiz: k.hiz * m, donus: 48 * m, dolum: k.dolum * (1 - .06 * (g.dolum || 0)), kule: k.kule * m }; }
function temizOz(o, t) { const v = ozellik(t, {}); if (!o || typeof o !== 'object') return v; const s = (x, a, b, d) => Number.isFinite(+x) ? Math.max(a, Math.min(b, +x)) : d; return { can: s(o.can, 50, 320, v.can), kcan: s(o.kcan, 40, 260, v.kcan), hasar: s(o.hasar, 20, 90, v.hasar), hiz: s(o.hiz, 6, 15, v.hiz), donus: s(o.donus, 30, 70, v.donus), dolum: s(o.dolum, 1.2, 5, v.dolum), kule: s(o.kule, 25, 70, v.kule) }; }
const durumla = u => { u.gd = u.gc <= 0 ? 2 : u.gc < u.oz.can * .5 ? 1 : 0; u.kd = u.kc <= 0 ? 2 : u.kc < u.oz.kcan * .5 ? 1 : 0; };
const oran = (u, p) => u.gf !== undefined && !sahibim(u) ? (p === 'g' ? u.gf : u.kf) : Math.max(0, p === 'g' ? u.gc / u.oz.can : u.kc / u.oz.kcan);
const MAVI = ['CGF_ALTAY', 'Leopard 2A4', 'M1A1', 'Challenger 2', 'M60T', 'Merkava', 'M48A5T2', 'CGF_LEO2A6'], KIRMIZI = ['T-72', 'T-90', 'T14 Armata', 'T-80', 'PT-91', 'T-62', 'T-55', 'CGF_T-64'];
const TAKIM = [{ ad: 'Mavi', css: '#5b9bff', renk: [-1, 0, 0] }, { ad: 'Kırmızı', css: '#ff6a55', renk: [.78, .20, .14] }];

/* ---- ayarlar ---- */
const MOD = { imha: { ad: 'İmha', bilgi: 'Süre bitince en çok tank vuran takım kazanır. Vurulan 8 saniyede yeniden doğar.' }, nokta: { ad: 'Nokta', bilgi: 'Ortadaki noktayı tut. 100 puana ilk ulaşan ya da süre sonunda önde olan kazanır.' }, dalga: { ad: 'Dalga', bilgi: 'Süre bitene kadar büyüyen düşman dalgalarına dayan. Vurulan 10 saniyede döner.' } };
const ZOR = { kolay: { ad: 'Kolay', hata: 4.5, dolum: 2, tepki: 1.2, gel: 0, kd: -1, odul: .7 }, normal: { ad: 'Normal', hata: 2.2, dolum: 1.5, tepki: .7, gel: 1, kd: 0, odul: 1 }, zor: { ad: 'Zor', hata: 1, dolum: 1.2, tepki: .35, gel: 3, kd: 0, odul: 1.4 } };
const ANA = 'birlik-tank5-ayar'; let A = { mod: 'imha', zor: 'normal', tank: 'M48A5T2', ad: '', ses: 1, sure: 300 }; try { Object.assign(A, JSON.parse(localStorage.getItem(ANA)) || {}); } catch {}
if (MOD[P.get('mod')]) A.mod = P.get('mod'); const sakla = () => { try { localStorage.setItem(ANA, JSON.stringify(A)); } catch {} };
const HIZ = 10, DONUS = 48, KULE = 42, DOLUM = 3.4, MERMI = 330, YERCEK = 9.8, SAHA = HRT ? 320 : 260;

/* ---- çizim ---- */
let V; try { V = HRT ? new CesiumCizim($('gl')) : new Cizim($('gl')); } catch (e) { $('yukM').textContent = 'Bu tarayıcı WebGL2 açamadı. Güncel bir tarayıcıyla dene.'; $('yukP').hidden = true; throw e; }
const fx = $('fx'), cx = fx.getContext('2d');
const bek = new Map(); function model(f) { if (!bek.has(f)) bek.set(f, fetch(YOL + f.split('/').map(encodeURIComponent).join('/')).then(async r => { if (!r.ok) throw new Error(f); V.ekle(f, await r.arrayBuffer()); }).catch(e => { bek.delete(f); throw e; })); return bek.get(f); }
const yukle = t => Promise.all(Object.values(TUR[t].f).map(model)), hazir = u => Object.values(T(u).f).every(f => V.mod[f]);
const zem = u => HRT ? V.zemin(u, true, T(u).L, T(u).W) : { y: 0, p: 0, r: 0 }, yer = (x, z) => HRT ? V.yukseklik(x, z) : 0;
const govde = u => V.mod[T(u).f.body][0], kule = u => V.mod[T(u).f.turret]?.[0], R = u => Math.max(1.6, (T(u).L + T(u).W) / 4);
/* Geri tepme: top ateşlenince tank süspansiyonun üstünde topun tersine yatar (ileri atışta burun kalkar), sönümlenerek birkaç kez sallanır;
   gövde bir an geri kayar, kule ve namlu geri teper. t: atıştan bu yana geçen süre (sn). */
const SALINIM = t => t < 0 || t > 1.6 ? 0 : Math.exp(-4.2 * t) * Math.sin(13 * t) * 1.7, GERI = t => t < 0 || t > .8 ? 0 : Math.exp(-11 * t) * (1 - Math.exp(-60 * t));
function tepme(u) { if (u.atesT === undefined || !D) return null; const t = D.zaman - u.atesT; if (t > 1.6) return null; const a = (u.atesK || 0) * RAD, s = SALINIM(t) * .062 * (u.tepmeG || 1); return { p: Math.cos(a) * s, r: -Math.sin(a) * s, kay: GERI(t) * .14, namlu: GERI(t) * .32, a }; }
function matris(u) {
  const z = zem(u), r = tepme(u), b = r ? r.kay : 0, a = (u.g + (u.atesK || 0)) * RAD, M = M4.donY((90 - u.g) * RAD, u.x - Math.sin(a) * b, z.y + (u.irtifa || 0), u.z + Math.cos(a) * b);
  const p = (HRT ? z.p : 0) + (r ? r.p : 0), rl = (HRT ? -z.r : 0) + (r ? r.r : 0); return p || rl ? M4.carp(M, M4.carp(M4.don('z', p, 0, 0, 0), M4.don('x', rl, 0, 0, 0))) : M;
}
function parcalar(u, L, renk) {
  const t = T(u); if (!hazir(u)) return; const G = matris(u), at = (m, M, p, ust) => L.push({ m, M, id: u.id, ust, renk, durum: u[p] });
  V.mod[t.f.body].forEach((n, i) => i ? at(n, M4.carp(G, M4.don('y', 0, n.o[0], n.o[1], n.o[2])), 'gd', 1) : at(n, G, 'gd', 0));
  if (t.f.turret) { const r = tepme(u), K0 = M4.carp(G, M4.don('y', -u.k * RAD, t.kuleP[0], t.kuleP[1], t.kuleP[2])), K = r ? M4.carp(K0, M4.don('y', 0, -r.namlu * .35, 0, 0)) : K0; V.mod[t.f.turret].forEach(n => at(n, K, 'kd', 1)); if (t.f.gun) { const S = M4.carp(t.silahUst === 'turret' ? K : G, M4.don('y', 0, t.silahP[0] - (r && t.silahUst === 'turret' ? r.namlu * .65 : 0), t.silahP[1], t.silahP[2])); V.mod[t.f.gun].forEach(n => at(n, S, 'kd', 2)); } }
}

/* ---- ses: kısa, üretilmiş efektler ---- */
/* Ses: hazır gürültü tamponu, ortak sıkıştırıcı ve yapay yankı. Uzaktaki ses hem kısılır, hem boğuklaşır, hem de ses hızıyla (340 m/sn) gecikir. */
let AC = null, SN = null, tusZ = 0;
function sesHazir() { if (!A.ses) return null; try { AC = AC || new AudioContext(); } catch { return null; } if (AC.state === 'suspended') AC.resume(); if (!SN) { const r = AC.sampleRate, nz = AC.createBuffer(1, r * 2, r), d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = AC.createBuffer(2, r * 1.8, r); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3.2); }
  const comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 6; comp.attack.value = .002; comp.release.value = .3; comp.connect(AC.destination); const rev = AC.createConvolver(); rev.buffer = ir; const rg = AC.createGain(); rg.gain.value = .3; rev.connect(rg).connect(comp); SN = { nz, comp, rev }; } return SN; }
function gurultu(t, sure, tip, fr, q, kaz, at, hedef) { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = SN.nz; s.loop = true; f.type = tip; f.frequency.value = fr; f.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kaz, t + at); g.gain.exponentialRampToValueAtTime(.0006, t + sure); s.connect(f).connect(g); for (const h of hedef) g.connect(h); s.start(t, Math.random() * 1.5); s.stop(t + sure + .05); }
function ton(t, f0, f1, sure, kaz, hedef, tur = 'sine') { const o = AC.createOscillator(), g = AC.createGain(); o.type = tur; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + sure); g.gain.setValueAtTime(kaz, t); g.gain.exponentialRampToValueAtTime(.0006, t + sure); o.connect(g); for (const h of hedef) g.connect(h); o.start(t); o.stop(t + sure + .05); }
function ses(tip, uz = 0) { if (tip === 'lamba') { if (!A.ses) return; try { AC = AC || new AudioContext(); } catch { return; } const t = AC.currentTime; for (const [f, d] of [[880, 0], [660, .14]]) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.08, t + d); g.gain.exponentialRampToValueAtTime(.001, t + d + .12); o.connect(g).connect(AC.destination); o.start(t + d); o.stop(t + d + .13); } return; }
  if (tip === 'sek' || tip === 'sis') { if (!A.ses) return; try { AC = AC || new AudioContext(); } catch { return; } const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), k = Math.max(.05, 1 - uz / 400); o.type = tip === 'sek' ? 'triangle' : 'sine'; o.frequency.setValueAtTime(tip === 'sek' ? 2600 : 420, t); o.frequency.exponentialRampToValueAtTime(tip === 'sek' ? 700 : 160, t + (tip === 'sek' ? .28 : .18)); g.gain.setValueAtTime((tip === 'sek' ? .22 : .3) * k, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + .32); return; }
  const N_ = sesHazir(); if (!N_) return; const k = Math.max(.03, 1 / (1 + uz / 90)), gec = Math.min(1.2, uz / 340), t = AC.currentTime + .005 + gec;
  const cik = AC.createGain(), lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.max(700, 14000 / (1 + uz / 50)); cik.connect(lp); lp.connect(N_.comp); lp.connect(N_.rev); setTimeout(() => { try { cik.disconnect(); lp.disconnect(); } catch {} }, (gec + 4) * 1000);
  if (tip === 'ates') { // tank topu: keskin çatlama, göğüste hissedilen gümleme, alt bas vuruşu, uzayan yankı; yakında kama ve kovan şakırtısı
    gurultu(t, .07, 'highpass', 2200, .7, 1.1 * k, .001, [cik]); gurultu(t, .32, 'bandpass', 650, .9, .9 * k, .002, [cik]); gurultu(t, 1.8, 'lowpass', 210, .8, 1.25 * k, .005, [cik]);
    ton(t, 82, 24, .75, 1.1 * k, [cik]); ton(t, 46, 20, 1.1, .7 * k, [cik]); gurultu(t + .15 + gec * .3, 2.8, 'lowpass', 120, .5, .55 * k, .45, [N_.rev]);
    if (uz < 30) { ton(t + .06, 430, 300, .22, .1, [cik], 'triangle'); ton(t + .4, 1500, 1350, .15, .05, [cik], 'square'); ton(t + .55, 900, 820, .2, .05, [cik], 'triangle'); } return; }
  if (tip === 'vur') { // zırha çarpan mermi: metal çanı ve boğuk patlama
    ton(t, 190, 85, .55, .55 * k, [cik], 'triangle'); ton(t, 2300, 1700, .3, .14 * k, [cik], 'square'); gurultu(t, .9, 'lowpass', 420, .8, .9 * k, .003, [cik]); gurultu(t, .08, 'highpass', 3000, .7, .5 * k, .001, [cik]); return; }
  if (tip === 'tm') { // taramalı: kısa sert çıtırtı ve küçük bas
    gurultu(t, .05, 'bandpass', 1700 + Math.random() * 400, 1.1, .7 * k, .001, [cik]); ton(t, 150, 70, .06, .4 * k, [cik]); gurultu(t, .16, 'lowpass', 600, .7, .25 * k, .002, [cik]); return; }
  if (tip === 'guc') { ton(t, 420, 1260, .28, .22, [cik], 'triangle'); ton(t + .12, 630, 1890, .26, .14, [cik], 'sine'); return; }
  if (tip === 'sandik') { ton(t, 880, 880, .09, .2, [cik], 'square'); ton(t + .09, 1320, 1320, .16, .18, [cik], 'square'); return; }
  if (tip === 'islik') { ton(t, 1500, 380, 1.5, .1, [cik], 'sine'); return; }
  if (tip === 'tink') { ton(t, 3000 + Math.random() * 900, 2500, .07, .07 * k, [cik], 'triangle'); return; }
  if (tip === 'dolum') { ton(t, 540, 520, .1, .1, [cik], 'square'); ton(t + .1, 360, 340, .22, .16, [cik], 'triangle'); gurultu(t + .1, .06, 'highpass', 2500, .7, .2, .001, [cik]); return; }
  gurultu(t, .05, 'highpass', 2600, .7, .3, .001, [cik]); // tık
}

/* ---- dünya durumu ---- */
let D = null; // { birlik[], engel[], mermi[], efekt[], mod, kurucu, ben, bitti, ... }
let tohum = 1; const rnd = () => { tohum |= 0; tohum = tohum + 0x6D2B79F5 | 0; let t = Math.imul(tohum ^ tohum >>> 15, 1 | tohum); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ENGEL = ['Stone Type 1', 'Stone Type 4', 'Stone Type 6', 'Stone Type 9', 'House Type 1', 'House Type 3', 'Ev-Yapı Tip 2', 'Sandbags', 'Bina Tip 7', 'Tree Sidr'];
const sahibim = u => u.sahip === D.benId || (!u.sahip && D.kurucu), canli = u => !u.olu, yon = (a, b) => N(Math.atan2(b.x - a.x, -(b.z - a.z)) / RAD), uzak = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ben = () => D?.birlik.find(u => u.id === D.benId);
function birlik(o) { const z_ = ZOR[D.zor].gel, oz = o.oz ? temizOz(o.oz, o.t) : ozellik(o.t, o.sahip ? {} : { zirh: z_, top: z_, motor: z_, dolum: z_ }); return { id: o.id, t: o.t, takim: o.takim, sahip: o.sahip || '', ad: o.ad || TUR[o.t].ad, x: o.x, z: o.z, g: o.g, k: 0, gd: 0, kd: 0, oz, gc: oz.can, kc: oz.kcan, sis: 2, mermi: MERMI_MAX, tmMermi: TM_MAX, olu: false, hiz: 0, dolum: 1.5, hedef: null, bot: !o.sahip ? { yan: rnd() < .5 ? 1 : -1, dus: 0, yenile: 0 } : null, puan: 0, vurus: 0 }; }
/* Üs: her takımın doğduğu yer. Üsteyken tank bedava onarılır, arızalar giderilir, mermi ve sis havanı dolar. */
const US_R = 30, MERMI_MAX = 24, us = t => ({ x: 0, z: (t ? -1 : 1) * SAHA * .62, r: US_R }), ustemi = u => { const b = us(u.takim); return Math.hypot(u.x - b.x, u.z - b.z) < b.r; };
function usTik(u, dt) {
  if (u.olu || u.bot || !sahibim(u)) return; const ic = ustemi(u); if (ic && !u.ustte && u.id === D.benId) haber('Üstesin: onarım ve mühimmat ikmali', '#9fe0a8'); u.ustte = ic; if (!ic) return;
  u.gc = Math.min(u.oz.can, u.gc + u.oz.can * .14 * dt); u.kc = Math.min(u.oz.kcan, u.kc + u.oz.kcan * .14 * dt); durumla(u); u.palet = 0; u.motor = 0; u.yangin = 0; u.namlu = 0;
  u.tmMermi = Math.min(TM_MAX, (u.tmMermi ?? TM_MAX) + dt * 80);
  if (u.mermi < MERMI_MAX) { u.ikmal = (u.ikmal || 0) + dt * 5; while (u.ikmal >= 1 && u.mermi < MERMI_MAX) { u.ikmal--; u.mermi++; } } if (u.sis < 2 && D.zaman - (u.sisDolZ || 0) > 4) { u.sis++; u.sisDolZ = D.zaman; }
}
function dogus(takim, i, n) { const z = (takim ? -1 : 1) * SAHA * .62, x = (i - (n - 1) / 2) * 16; return { x, z, g: takim ? 180 : 0 }; }
function engeller() {
  if (HRT) return []; const L = [];
  for (let i = 0; i < 46; i++) { const t = ENGEL[Math.floor(rnd() * ENGEL.length)]; if (!TUR[t]) continue; const x = (rnd() - .5) * SAHA * 1.7, z = (rnd() - .5) * SAHA * 1.2, r = Math.max(TUR[t].L, TUR[t].W) / 2 * .8;
    if (Math.abs(z) > SAHA * .5 || Math.hypot(x, z) < 30 || L.some(e => Math.hypot(e.x - x, e.z - z) < e.r + r + 12)) continue; L.push({ id: 'e' + i, t, x, z, g: rnd() * 360, r, h: TUR[t].H, k: 0, gd: 0, kd: 0, cali: /tree|sidr/i.test(t) }); }
  return L;
}

/* ---- mermi ve isabet ---- */
function namlu(u) { // namlu ucu ve kulenin dünya açısı
  const t = T(u), K = kule(u), z = zem(u), a = u.g * RAD, f = [Math.sin(a), Math.cos(a)], r = [Math.cos(a), Math.sin(a)], b = (u.g + u.k) * RAD;
  const uz = K ? K.hi[0] : 4, hx = t.kuleP[0] + Math.cos(u.k * RAD) * uz, hz = t.kuleP[2] + Math.sin(u.k * RAD) * uz, hy = t.kuleP[1] + (K ? (K.lo[1] + K.hi[1]) * .38 : 1);
  return { x: u.x + f[0] * hx + r[0] * hz, y: z.y + hy, z: u.z - f[1] * hx + r[1] * hz, a: b };
}
function yerel(u, p) { const a = u.g * RAD, dx = p[0] - u.x, dz = p[2] - u.z; return [dx * Math.sin(a) - dz * Math.cos(a), p[1] - zem(u).y, dx * Math.cos(a) + dz * Math.sin(a)]; }
function kutu(a, b, lo, hi, pay = .15) { let t0 = 0, t1 = 1, ax = -1, yz = 0; for (let i = 0; i < 3; i++) { const d = b[i] - a[i]; if (Math.abs(d) < 1e-9) { if (a[i] < lo[i] - pay || a[i] > hi[i] + pay) return null; continue; } let x = (lo[i] - pay - a[i]) / d, y = (hi[i] + pay - a[i]) / d; if (x > y) [x, y] = [y, x]; if (x > t0) { t0 = x; ax = i; yz = d > 0 ? -1 : 1; } t1 = Math.min(t1, y); if (t0 > t1) return null; } const d = b.map((v, i) => v - a[i]); return { t: t0, ax, yz, cos: ax < 0 ? 1 : Math.abs(d[ax]) / (Math.hypot(...d) || 1), P: a.map((v, i) => v + d[i] * t0) }; }
/* Hasar bölgeleri: ön zırh kalındır ve sektirir; arka motordur; palet vurulursa tank kımıldayamaz; kule arkasında cephane vardır; namlu vurulursa isabet ve dolum bozulur. */
const BOLGE = { on: { ad: 'Ön zırh', c: .6, sek: 1.5 }, yan: { ad: 'Yan zırh', c: 1 }, arka: { ad: 'Motor', c: 1.35, ozel: 'motor' }, palet: { ad: 'Palet', c: .5, ozel: 'palet' }, ust: { ad: 'Üst zırh', c: 1.2 },
  kon: { ad: 'Kule önü', c: .7, sek: 1.4 }, kyan: { ad: 'Kule yanı', c: 1.05 }, karka: { ad: 'Kule arkası', c: 1.25, ozel: 'yangin' }, namlu: { ad: 'Namlu', c: .4, ozel: 'namlu' } };
function bolgeG(h, G) { const y = (h.P[1] - G.lo[1]) / (G.hi[1] - G.lo[1] || 1); if (h.ax === 1) return h.yz > 0 ? 'ust' : 'yan'; if (h.ax === 2) return y < .42 ? 'palet' : 'yan'; if (h.ax === 0) return h.yz > 0 ? (y < .28 ? 'palet' : 'on') : 'arka'; return 'yan'; }
function bolgeK(h, K) { if (h.P[0] > K.hi[0] * .55 && Math.abs(h.P[2]) < .45) return 'namlu'; if (h.ax === 0) return h.yz > 0 ? 'kon' : 'karka'; return h.ax === 1 ? 'ust' : 'kyan'; }
function carp(u, a, b) { // a→b doğru parçası birliğe değerse { t, p: 'gd'|'kd' }
  if (!hazir(u)) return null; const t = T(u), la = yerel(u, a), lb = yerel(u, b), G = govde(u), K = kule(u); let en = null;
  if (K) { const d = la.map((v, i) => v - t.kuleP[i]), e = lb.map((v, i) => v - t.kuleP[i]), c = Math.cos(u.k * RAD), s = Math.sin(u.k * RAD), q = v => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c], h = kutu(q(d), q(e), K.lo, K.hi, .1); if (h) en = { t: h.t, cos: h.cos, p: 'kd', b: bolgeK(h, K) }; }
  const h = kutu(la, lb, G.lo, G.hi); if (h && (!en || h.t < en.t - .01)) en = { t: h.t, cos: h.cos, p: 'gd', b: bolgeG(h, G) }; return en;
}
/* Sis perdesi: içinden ve arkasından görülmez, kilitlenilmez. r zamanla büyür, sonda incelir. */
const SIS_SURE = 15, sisR = c => { const y = D.zaman - c.t0; return y < 0 || y > SIS_SURE ? 0 : 9 * Math.min(1, y / 1.5) * (y > SIS_SURE - 3 ? (SIS_SURE - y) / 3 : 1); };
function sisCarp(a, b) { for (const c of D.sisler) { const r = sisR(c); if (!r) continue; const dx = b[0] - a[0], dz = b[2] - a[2], L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((c.x - a[0]) * dx + (c.z - a[2]) * dz) / L)) : 0; if (Math.hypot(a[0] + dx * t - c.x, a[2] + dz * t - c.z) < r * .85) return true; } return false; }
/* Gün ve gece: maç boyunca ara sıra hava kararır. Gece görüş kısalır; periskobun termal görüşü karanlığı ve sisi deler. */
const GUN = 170, karanlik = () => { if (!D) return 0; const z = (D.zaman + D.gunOfset) % GUN; return z < 80 ? 0 : z < 95 ? (z - 80) / 15 : z < 150 ? 1 : 1 - (z - 150) / 20; };
const gorusMenzil = () => 420 - 290 * karanlik();
/* Görünme (World of Tanks'teki gibi): düşman ancak takımından biri onu görünce belirir; takım gördüğünü paylaşır.
   Görüş 300 m; 50 m içi her zaman görünür. Kamuflaj menzili kısaltır: duran tank %38, giden %16, çalılık yanında +%30.
   Ateş eden 5 saniye kamuflajını kaybeder. Sis, bina ve taşlar görüşü keser; gece görüş kısalır. Termal sisi ve geceyi deler. */
const GORUS = 300, kamuf = x => { if (x.ifsa > D.zaman) return 0; let k = Math.abs(x.hiz) < .6 ? .38 : .16; if (D.engel.some(e => e.cali && Math.hypot(e.x - x.x, e.z - x.z) < e.r + 6)) k += .3; return Math.min(.72, k); };
function gorebilir(u, x, ter) { const d = uzak(u, x); if (d < 50) return true; if (d > (ter ? 450 : gorusMenzil()) || d > GORUS * (1 - kamuf(x) * (ter ? .5 : 1))) return false;
  if (!ter && sisCarp([u.x, 2, u.z], [x.x, 2, x.z])) return false; return engelCarp([u.x, 2.2, u.z], [x.x, 1.8, x.z]) === null; }
function gorusTik() { const me = ben(), L = D.birlik.filter(u => !u.olu && hazir(u));
  for (const x of D.birlik) { const once = x.gor || [0, 0]; x.gor = [0, 0]; if (x.olu) continue; for (const t of [0, 1]) if ((t === me?.takim ? D.iha : D.ihaK?.[t]) > D.zaman && x.takim !== t) { x.gor[t] = 1; x.sonGor = D.zaman; x.sonP = [x.x, x.z]; } if (x.isaretli > D.zaman) { x.gor[1 - x.takim] = 1; x.sonGor = D.zaman; x.sonP = [x.x, x.z]; } for (const t of [0, 1]) { if (t === x.takim) { x.gor[t] = 1; continue; } let en = null, ed = 1e9; for (const u of L) if (u.takim === t && gorebilir(u, x)) { const d = uzak(u, x); if (d < ed) { ed = d; en = u; } } if (en) { x.gor[t] = 1; x.sonGor = D.zaman; x.sonP = [x.x, x.z];
      if (!once[t] && me && en === me && D.zaman - (x.tespitT || -99) > 20) { x.tespitT = D.zaman; D.ist.gordu++; seriEkle(15); yazi([x.x, zem(x).y + T(x).H + 2, x.z], 'Tespit', '#ffcf5a'); } } } }
  if (me && !me.olu) { const g = me.gor?.[1 - me.takim]; if (g && !D.gorulBen) { D.lamba = D.zaman; ses('lamba'); } D.gorulBen = g; } }
const gorur = (u, x) => !!x.gor?.[u.takim];
const benGorur = (u, x) => !!x.gor?.[u.takim] || termal && gorebilir(u, x, true);
function sisAt(u) {
  if (!u || u.olu || D.bitti) return; if (u.sis <= 0) { if (u.id === D.benId) haber('Sis havanı mermisi kalmadı', '#ff9e1a'); return; } if (D.zaman < (u.sisZ || 0)) return;
  u.sis--; u.sisZ = D.zaman + 5; const a0 = u.g + u.k, L = [[0, 7], [-80, 8], [80, 8]].map(([d, r]) => { const a = (a0 + d) * RAD; return { x: +(u.x + Math.sin(a) * r).toFixed(1), z: +(u.z - Math.cos(a) * r).toFixed(1) }; }); // sis havanı: tankın çevresine perde
  sisEkle(u, L); Ag.gonder({ t: 'sis', id: u.id, L }); if (u.id === D.benId) haber(`Sis havanı atıldı. Kalan: ${u.sis}`, '#dcf25c');
}
function sisEkle(u, L) { const y = zem(u).y + T(u).H; for (const c of L) D.sisM.push({ x0: u.x, z0: u.z, y0: y, x: c.x, z: c.z, t: D.zaman }); const me = ben(); ses('sis', me ? uzak(me, u) : 0); }
function sisTik() { for (const m of D.sisM) if (D.zaman - m.t > .7) { m.bit = 1; D.sisler.push({ x: m.x, z: m.z, t0: D.zaman }); } D.sisM = D.sisM.filter(m => !m.bit); D.sisler = D.sisler.filter(c => D.zaman - c.t0 < SIS_SURE); }
function engelCarp(a, b) { let en = null; for (const e of D.engel) { const dx = b[0] - a[0], dz = b[2] - a[2], fx_ = a[0] - e.x, fz = a[2] - e.z, A_ = dx * dx + dz * dz, B = 2 * (fx_ * dx + fz * dz), C = fx_ * fx_ + fz * fz - e.r * e.r, d = B * B - 4 * A_ * C; if (d < 0 || A_ < 1e-9) continue; const t = (-B - Math.sqrt(d)) / (2 * A_); if (t >= 0 && t <= 1 && a[1] + (b[1] - a[1]) * t < e.h && (!en || t < en)) en = t; } return en; }
let mNo = 0;
function ates(u) {
  if (u.dolum > 0 || u.olu || u.kd >= 2) return false; const mt = u.id === D.benId ? mtur : u.bot && rnd() < .18 ? 'pat' : 'ap';
  if (!u.bot) { if (mt === 'kum') { if (D.kum <= 0) { if (u.id === D.benId) { haber('Kumulatif kalmadı, zırh deliciye geçildi', '#ff9e1a'); mturSec('ap'); } return false; } D.kum--; } else { if (u.mermi <= 0) { if (u.id === D.benId && D.zaman - (D.mermiUyari || -9) > 3) { D.mermiUyari = D.zaman; haber('Mermi bitti. Yüklemek için üsse dön', '#ff6a55'); ses('tik'); } return false; } u.mermi--; } }
  if (u.id === D.benId) D.ist.atis++; const tg = (u.tung || 0) > 0; if (tg) u.tung--; const nh = u.namlu > D.zaman, n = namlu(u); if (nh) n.a += (Math.random() - .5) * 3 * RAD; const yr = Math.sqrt(Math.random()) * (u.yay ?? .3) * (u.bot ? .6 : 1) * RAD * .7, yq = Math.random() * 6.283; n.a += Math.cos(yq) * yr; const h = u.hedef || { x: n.x + Math.sin(n.a) * 150, y: n.y, z: n.z - Math.cos(n.a) * 150 };
  const d = Math.max(5, Math.hypot(h.x - n.x, h.z - n.z)), tu = d / MERMI, e = Math.max(-8 * RAD, Math.min(18 * RAD, Math.atan2(h.y - n.y + .5 * YERCEK * tu * tu, d) + Math.sin(yq) * yr));
  const v = [Math.sin(n.a) * Math.cos(e) * MERMI, Math.sin(e) * MERMI, -Math.cos(n.a) * Math.cos(e) * MERMI], m = { n: Ag.id + '.' + mNo++, b: u.id, p: [n.x, n.y, n.z], v, y: 0, mt, tg: tg ? 1 : 0, hz: Math.round(u.oz.hasar * (.9 + Math.random() * .2)) }; u.yay = (u.yay ?? .3) + 1.6;
  u.dolum = u.oz.dolum * (u.bot ? ZOR[D.zor].dolum : 1) * (u.kd ? 1.5 : 1) * (nh ? 1.6 : 1); mermiEkle(m, true); return true;
}
function mermiEkle(m, yerli) { m.sahip = yerli; if (!MT[m.mt]) m.mt = 'ap'; D.mermi.push(m); const u = D.birlik.find(x => x.id === m.b); if (u) { u.ifsa = D.zaman + 5; u.atesT = D.zaman; u.atesK = u.k; u.tepmeG = .8 + kademe(u.t) * .12; if (u.id === D.benId) D.tepme = D.zaman; const a = Math.atan2(m.v[0], -m.v[2]), d = [Math.sin(a), 0, -Math.cos(a)]; efekt('duman', m.p.map((v, i) => v + d[i] * 1.5), 1.5); efekt('toz2', [m.p[0] + d[0] * 4, yer(m.p[0] + d[0] * 4, m.p[2] + d[2] * 4) + .2, m.p[2] + d[2] * 4], 1.3); } efekt('agiz', m.p, 1.6); const s = ben(); ses('ates', s ? Math.hypot(m.p[0] - s.x, m.p[2] - s.z) : 0); if (yerli) Ag.gonder({ t: 'ates', m: { n: m.n, b: m.b, p: m.p, v: m.v, mt: m.mt, tg: m.tg } }); }
/* Mermi türleri: Zırh delici her işi görür. Kumulatif kalın zırhı da deler ve az sekter; garajdan tunçla alınır, sınırlıdır.
   Patlayıcı hiç sekmez, zırha bakmadan az ama kesin hasar verir, palet, motor ve yangın arızasını mutlaka yapar. */
const MT = { ap: { ad: 'Zırh delici', k: 'ZD', c: 1, iz: '#ffe9a8' }, kum: { ad: 'Kumulatif', k: 'KUM', c: 1.12, iz: '#a8d8ff' }, pat: { ad: 'Patlayıcı', k: 'PAT', c: .72, iz: '#ffb06a' } };
let mtur = 'ap'; function mturSec(t) { if (!MT[t]) return; mtur = t; const u = ben(); if (u && D) haber(`Mermi: ${MT[t].ad}${t === 'kum' ? ` (${D.kum} kaldı)` : ''}`, '#dcf25c'); ses('tik'); }
const sekmeMi = (cos, b, mt) => { if (mt === 'pat') return false; const k = (BOLGE[b]?.sek || 1) * (mt === 'kum' ? .55 : 1); return cos < .26 * k || (cos < .45 * k && Math.random() < .45) || Math.random() < .06 * k; }; // sıyırarak gelen mermi sekebilir
function mermiler(dt) {
  for (const m of D.mermi) {
    const a = m.p, b = [a[0] + m.v[0] * dt, a[1] + m.v[1] * dt, a[2] + m.v[2] * dt]; m.v[1] -= YERCEK * dt; m.y += dt; m.on = a; let vur = null, t = 2;
    if (!m.sek) for (const u of D.birlik) if (u.id !== m.b && !u.olu) { const h = carp(u, a, b); if (h && h.t < t) { t = h.t; vur = { u, p: h.p, cos: h.cos, b: h.b }; } }
    const e = m.sek ? null : engelCarp(a, b); if (e !== null && e < t) { t = e; vur = null; }
    const p = t <= 1 ? a.map((v, i) => v + (b[i] - v) * t) : b, zy = yer(p[0], p[2]);
    if (t > 1 && p[1] < zy) { m.bit = 1; efekt('toz', [p[0], zy, p[2]], m.tm ? .22 : m.sek ? .5 : 1); continue; }
    if (t <= 1) {
      m.bit = 1; if (!vur) { efekt('toz', p, m.tm ? .25 : 1); efekt('kivilcim', p, m.tm ? .3 : .7); continue; }
      if (m.tm) { efekt('kivilcim', p, .45); const me = ben(); if (me) ses('tink', Math.hypot(p[0] - me.x, p[2] - me.z)); if (m.sahip) { if (m.b === D.benId && vur.u.takim !== me?.takim) vur.u.isaretli = D.zaman + 4; if (!['on', 'kon', 'namlu'].includes(vur.b)) { Ag.gonder({ t: 'vur', h: vur.u.id, p: vur.p, k: m.b, hz: 1, mt: 'tm' }); isabet(vur.u.id, vur.p, m.b, 1, false, '', 'tm'); } } continue; }
      if (!m.sahip) { efekt('kivilcim', p, 1); continue; } // görüntü; sonucu atan oyuncunun iletisi getirir
      const sek = !m.tg && sekmeMi(vur.cos, vur.b, m.mt), ben_ = m.b === D.benId, B = BOLGE[vur.b] || BOLGE.yan, M_ = MT[m.mt] || MT.ap, cB = m.mt === 'pat' ? (B.c > 1 ? 1.15 : 1) : m.mt === 'kum' && B.c < 1 ? B.c + (1 - B.c) * .6 : B.c, hz = Math.round(m.hz * M_.c * (m.tg ? Math.max(1, cB) * 2 : cB));
      if (sek) { const v = [m.v[0] * .45 + (Math.random() - .5) * 90, Math.abs(m.v[1]) * .4 + 40 + Math.random() * 40, m.v[2] * .45 + (Math.random() - .5) * 90].map(x => +x.toFixed(1));
        sekGoster(p, v, vur.u.id); Ag.gonder({ t: 'vur', h: vur.u.id, p: vur.p, k: m.b, hz: 0, sek: 1, pt: p.map(x => +x.toFixed(2)), v }); isabet(vur.u.id, vur.p, m.b, 0, true); if (ben_) { D.ist.sekme = (D.ist.sekme || 0) + 1; yazi(p, `${B.ad}: sekti`, '#9fc9ff'); } continue; }
      efekt('vur', p, 1.4); efekt('kivilcim', p, 1.3); Ag.gonder({ t: 'vur', h: vur.u.id, p: vur.p, k: m.b, hz, bl: vur.b, mt: m.mt, pt: p.map(x => +x.toFixed(2)) }); if (ben_ && vur.u.takim !== ben()?.takim && !ben()?.gor?.[1 - ben().takim]) D.ist.gizli++;
      const kk = vur.u.kalkan > D.zaman || (vur.u.bayrak & 16); if (ben_ && vur.u.takim !== ben()?.takim) { if (kk) yazi(p, 'Kalkan', '#a8ecff'); else { D.ist.isabet++; D.ist.hasar += hz; seriEkle(25); yazi(p, `${m.tg ? 'Tungsten ' : ''}${B.ad} −${hz}`, m.tg ? '#d9a8ff' : B.c > 1.1 ? '#ff9e1a' : '#dcf25c'); } } isabet(vur.u.id, vur.p, m.b, hz, false, vur.b, m.mt); continue;
    }
    m.p = b; if (m.y > (m.sek ? .7 : m.tm ? 1.4 : 3)) m.bit = 1;
  }
  D.mermi = D.mermi.filter(m => !m.bit);
}
function sekGoster(p, v, id) { efekt('kivilcim', p, 1.6); D.mermi.push({ n: 's' + mNo++, b: id, p: [...p], v: [...v], y: 0, sek: 1 }); const me = ben(); ses('sek', me ? Math.hypot(p[0] - me.x, p[2] - me.z) : 0); }
const yazi = (p, m, c) => D.efekt.push({ tip: 'yazi', p: [...p], b: 1, t: D.zaman, m, c });
function isabet(id, p, katil, hz = 40, sek = false, bl = '', mt = '') { // yalnız birliğin sahibi hasarı işler
  const u = D.birlik.find(x => x.id === id), k = D.birlik.find(x => x.id === katil); if (u && !sek && u.kalkan > D.zaman && sahibim(u)) { efekt('kivilcim', [u.x, zem(u).y + 1.5, u.z], 1.2); if (u.id === D.benId && mt !== 'tm') { ses('tink'); D.aci = { t: D.zaman, a: k ? yon(u, k) : null, sek: true }; } return; } if (mt === 'tm') { if (!u || u.olu || !sahibim(u)) return; u.gc -= 1; durumla(u); u.sonVuran = katil; if (u.id === D.benId) D.aci = { t: D.zaman - .5, a: k ? yon(u, k) : null }; if (u.gc <= 0) oldur(u, katil); return; } hz = sek ? 0 : Math.max(1, Math.min(120, +hz || 40)); if (k && k.id === D.benId) { D.isaret = sek ? 0 : .35; if (!sek) ses('tik'); D.vurYazi = { t: D.zaman, m: sek ? 'Sekti' : '−' + hz, c: sek ? '#9fc9ff' : '#dcf25c' }; }
  if (u?.id === D.benId) { if (sek) D.ist.engel += k?.oz?.hasar || 40; D.aci = { t: D.zaman, a: k ? yon(u, k) : null, sek }; if (sek) haber('Mermi zırhından sekti', '#9fc9ff'); }
  if (!u || u.olu || !sahibim(u) || sek) return;
  u[p === 'gd' ? 'gc' : 'kc'] -= hz; durumla(u); u.sonVuran = katil; const B = BOLGE[bl], ek = [];
  if (B?.ozel === 'palet') { u.palet = D.zaman + 6; ek.push('palet koptu'); } const pt_ = mt === 'pat'; if (pt_ && !B?.ozel && Math.random() < .35) { u.palet = D.zaman + 4; ek.push('palet koptu'); }
  if (B?.ozel === 'motor') { u.motor = 1; ek.push('motor hasarlı'); if (Math.random() < (pt_ ? .7 : .35)) { u.yangin = D.zaman + 7; ek.push('yangın çıktı'); } }
  if (B?.ozel === 'yangin' && Math.random() < (pt_ ? .85 : .5)) { u.yangin = D.zaman + 7; ek.push('cephane yanıyor'); } if (B?.ozel === 'namlu') { u.namlu = D.zaman + 10; ek.push('namlu hasarlı'); }
  if (u.id === D.benId) { D.sars = .5; ses('vur'); haber(`${B ? B.ad : p === 'gd' ? 'Gövde' : 'Kule'} −${hz}${ek.length ? ': ' + ek.join(', ') : ''}`, ek.length ? '#ff6a55' : '#ff9e1a'); }
  if (u.gc <= 0 || u.kc <= 0) oldur(u, katil);
}
function oldur(u, katil) { u.olu = true; u.oluT = D.zaman; u.yangin = 0; if (u.id === D.benId) durbunAc(false); efekt('patla', [u.x, zem(u).y + 1.5, u.z], 2.4); Ag.gonder({ t: 'oldu', id: u.id, k: katil }); olum(u.id, katil); 
}
function olum(id, katil) { const u = D.birlik.find(x => x.id === id), k = D.birlik.find(x => x.id === katil); if (u) { u.olu = true; u.oluT ??= D.zaman; u.olm = (u.olm || 0) + 1; } if (u?.id === D.benId) { D.ist.olum++; D.seri = 0; D.seriAl = {}; } if (k && u && k.takim !== u.takim) { k.vurus++; if (k.id === D.benId) { D.ist.oldur++; seriEkle(100); if (D.zaman - (D.sonOldur ?? -99) < 10) D.ist.seri = 1; D.sonOldur = D.zaman; D.vurYazi = { t: D.zaman, m: 'İMHA!', c: '#ff9e1a', b: 1 }; yazi([u.x, zem(u).y + T(u).H + 1.5, u.z], 'İmha', '#ff9e1a'); } if (D.kurucu) D.puan[k.takim] += D.mod === 'dalga' ? 100 : 1; } if (u && k) haber(`${k.ad} → ${u.ad}`, TAKIM[k.takim].css); if (D.kurucu) MODLAR[D.mod].olum?.(u, k); }

/* ---- efektler (üst katmanda 2B çizilir) ---- */
function efekt(tip, p, b = 1, ek) { if (D.efekt.length > 500) return; D.efekt.push({ tip, p: [...p], b, t: D.zaman, ...ek }); }
let haberler = []; function haber(m, c) { haberler.push({ m, c, t: performance.now() }); haberler = haberler.slice(-5); }

/* ---- bilgisayar ---- */
function yapay(u, dt) {
  const b = u.bot, z = ZOR[D.zor]; if (u.olu) return; b.yenile -= dt;
  const dusman = D.birlik.filter(x => x.takim !== u.takim && !x.olu && hazir(x) && gorur(u, x));
  if (b.yenile <= 0) { b.yenile = z.tepki + rnd() * .5; let en = null, ey = 1e9; for (const x of dusman) { const d = uzak(u, x) * (x.sahip ? .8 : 1); if (d < ey) { ey = d; en = x; } } b.hedef = en?.id; b.hata = (rnd() - .5) * 2 * z.hata; }
  const h = D.birlik.find(x => x.id === b.hedef && !x.olu && gorur(u, x)); let git = null, kal = 75;
  if (D.mod === 'nokta') { const benim = D.bolge.sahip === u.takim && D.bolge.dusman === 0; if (!benim) { git = { x: D.bolge.x + Math.sin(u.id.length + b.yan) * 6, z: D.bolge.z }; kal = 4; } }
  if (!git && h) git = h; if (!git) { const sk = D.sandik.filter(s_ => D.zaman - s_.t0 > 3).sort((a, c) => uzak(u, a) - uzak(u, c))[0]; if (sk && uzak(u, sk) < 140) { git = sk; kal = 0; } }
  if (!git) { // kimse görünmüyorsa: en son görülen düşmana, yoksa ortaya, sonra düşman üssüne doğru ilerle
    const son_ = D.birlik.filter(x => x.takim !== u.takim && !x.olu && x.sonP && D.zaman - x.sonGor < 20).sort((a, c) => c.sonGor - a.sonGor)[0], o_ = us(1 - u.takim); git = son_ ? { x: son_.sonP[0], z: son_.sonP[1] } : Math.hypot(u.x, u.z) > 60 ? { x: (b.yan * 40) % 90, z: 0 } : o_; kal = 20; }
  const d = uzak(u, git); let ist = yon(u, git); if (git === h && d < kal) ist += 80 * b.yan; if (d < kal * .55 && git === h) ist += 70 * b.yan;
  const ileri = { x: u.x + Math.sin(ist * RAD) * 12, z: u.z - Math.cos(ist * RAD) * 12 }; if (D.engel.some(e => Math.hypot(e.x - ileri.x, e.z - ileri.z) < e.r + R(u)) || D.birlik.some(o => o !== u && !o.olu && Math.hypot(o.x - ileri.x, o.z - ileri.z) < R(o) + R(u))) ist += 70 * b.yan;
  if (rnd() < dt * .08) b.yan *= -1; const fark = F(ist - u.g), gaz = d < kal * .35 && git !== h ? 0 : Math.abs(fark) < 70 ? 1 : .25;
  surus(u, gaz, Math.max(-1, Math.min(1, fark / 20)), dt);
  if ((u.gd || u.kd) && u.sis > 0 && ZOR[D.zor].gel >= 1 && rnd() < dt * .25) sisAt(u);
  if (h) { const n = namlu(u), hy = zem(h).y + T(h).H * .7; u.hedef = { x: h.x, y: hy, z: h.z }; const istK = F(yon(n, h) + b.hata - u.g); kuleDon(u, istK, dt); if (D.zaman > (b.tmSon || 0)) { b.tmSon = D.zaman + 1.2 + rnd() * 2; b.tmBit = uzak(u, h) < 160 && rnd() < .55 ? D.zaman + .5 + rnd() * .7 : 0; } b.tmBas = Math.abs(F(istK - u.k)) < 4 && D.zaman < (b.tmBit || 0);
    if (Math.abs(F(istK - u.k)) < 2.5 && uzak(u, h) < 300 && !engelCarp([n.x, n.y, n.z], [h.x, hy, h.z]) && !sisCarp([n.x, n.y, n.z], [h.x, hy, h.z])) ates(u); }
}

/* ---- sürüş ---- */
function surus(u, gaz, don, dt) {
  if (u.olu) { u.hiz = 0; return; } if (u.palet > D.zaman) { gaz = 0; don = 0; } const nt = u.nitro > D.zaman, hiz = u.oz.hiz * (u.gd ? .55 : 1) * (u.motor ? .6 : 1) * (nt ? 1.75 : 1); if (don) u.g = N(u.g + don * u.oz.donus * (u.gd ? .7 : 1) * (nt ? 1.3 : 1) * dt * (gaz < 0 ? -1 : 1));
  u.hiz += (gaz * hiz * (gaz < 0 ? .55 : 1) - u.hiz) * (1 - Math.exp(-dt * 3)); if (Math.abs(u.hiz) < .03) { u.hiz = 0; return; }
  const x = u.x + Math.sin(u.g * RAD) * u.hiz * dt, z = u.z - Math.cos(u.g * RAD) * u.hiz * dt;
  for (const o of D.birlik) if (o !== u && !(o.olu && D.zaman - o.oluT > 8)) { const r = R(o) + R(u) - .6, y = Math.hypot(o.x - x, o.z - z); if (y < r && y < uzak(o, u)) { u.hiz *= -.2; return; } }
  for (const e of D.engel) { const y = Math.hypot(e.x - x, e.z - z), r = e.r + R(u) * .8; if (y < r && y < Math.hypot(e.x - u.x, e.z - u.z)) { u.hiz *= -.2; return; } }
  u.x = Math.max(-SAHA, Math.min(SAHA, x)); u.z = Math.max(-SAHA, Math.min(SAHA, z));
}
function kuleDon(u, ist, dt) { if (u.kd >= 2 || u.olu) return; const f = F(ist - u.k), h = u.oz.kule * (u.kd ? .55 : 1) * dt; u.k = N(u.k + Math.max(-h, Math.min(h, f))); }

/* ---- modlar (kurucu yürütür) ---- */
const saat = () => { const s = Math.max(0, Math.ceil(D.sure)); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
const MODLAR = {
  imha: {
    kur(o) { return kadro(o, 5, 5); }, canlan: 8,
    tik(dt) { D.sure -= dt; if (D.sure <= 0) bitir(D.puan[0] === D.puan[1] ? -1 : D.puan[0] > D.puan[1] ? 0 : 1); },
    yazi() { return { a: `Mavi ${D.puan[0]}`, b: `Kırmızı ${D.puan[1]}`, c: `En çok tank vuran kazanır · ${saat()}` }; }
  },
  nokta: {
    kur(o) { D.bolge = { x: 0, z: 0, r: 22, sahip: -1, dusman: 0, ilerle: 0 }; return kadro(o, 4, 4); }, canlan: 8,
    tik(dt) {
      const B = D.bolge, ic = [0, 1].map(t => D.birlik.filter(u => u.takim === t && !u.olu && Math.hypot(u.x - B.x, u.z - B.z) < B.r).length); B.dusman = B.sahip >= 0 ? ic[1 - B.sahip] : 0;
      if (ic[0] && !ic[1] || ic[1] && !ic[0]) { const t = ic[0] ? 0 : 1; if (B.sahip !== t) { B.ilerle += dt / 6; if (B.ilerle >= 1) { B.sahip = t; B.ilerle = 0; haber(`${TAKIM[t].ad} noktayı aldı`, TAKIM[t].css); const me = ben(); if (me && me.takim === t && !me.olu && Math.hypot(me.x - B.x, me.z - B.z) < B.r) D.ist.nokta++; seriEkle(60); } } else B.ilerle = 0; } else B.ilerle = Math.max(0, B.ilerle - dt / 12);
      if (B.sahip >= 0 && !B.dusman) { D.biriken = (D.biriken || 0) + dt * 1.6; while (D.biriken >= 1) { D.biriken--; D.puan[B.sahip]++; } }
      D.sure -= dt; for (const t of [0, 1]) if (D.puan[t] >= 100) return bitir(t); if (D.sure <= 0) return bitir(D.puan[0] === D.puan[1] ? -1 : D.puan[0] > D.puan[1] ? 0 : 1);
    },
    yazi() { const B = D.bolge; return { a: `Mavi ${D.puan[0]}`, b: `Kırmızı ${D.puan[1]}`, c: (B.sahip < 0 ? 'Nokta boş' : `Nokta: ${TAKIM[B.sahip].ad}`) + ` · ${saat()}` }; }
  },
  dalga: {
    kur(o) { D.dalga = 0; D.bekle = 3; return kadro(o, Math.max(1, o.length), 0); }, canlan: 10,
    tik(dt) {
      D.sure -= dt; if (D.sure <= 0) return bitir(0); const dus = D.birlik.filter(u => u.takim === 1 && !u.olu);
      if (!dus.length) { D.bekle -= dt; if (D.bekle <= 0) { D.dalga++; D.bekle = 6; const n = Math.min(12, 1 + D.dalga * 2), kd = Math.min(3, D.botK + Math.floor((D.dalga - 1) / 3)), L = Object.keys(KADEME[kd].tank).filter(k => TUR[k]);
        for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = SAHA * .85, t = L[Math.floor(rnd() * L.length)]; D.birlik.push(birlik({ id: 'b' + D.no++, t, takim: 1, x: Math.sin(a) * r, z: -Math.cos(a) * r, g: N(a / RAD + 180) })); yukle(t); }
        D.birlik = D.birlik.filter(u => !(u.takim === 1 && u.olu)); haber(`Dalga ${D.dalga}`, '#dcf25c'); } }
    },
    olum(u, k) { if (u?.takim === 1 && k?.takim === 0) D.puan[0] += D.dalga * 10; },
    yazi() { const d = D.birlik.filter(u => u.takim === 1 && !u.olu).length; return { a: `Dalga ${D.dalga}`, b: `Puan ${D.puan[0]}`, c: (d ? `Kalan düşman ${d}` : D.dalga ? 'Sıradaki dalga geliyor' : 'Düşman geliyor') + ` · ${saat()}` }; }
  }
};
function kadro(oyuncular, n0, n1) { // oyuncuları takımlara koyar, eksikleri bilgisayarla doldurur
  const L = [], say = [0, 0], ist = [n0, n1]; for (const o of oyuncular) if (say[o.takim] < 99) L.push({ ...o, i: say[o.takim]++ });
  for (const t of [0, 1]) for (; say[t] < ist[t]; say[t]++) { const s = Object.keys(KADEME[D.botK].tank).filter(k => TUR[k]); L.push({ id: 'b' + D.no++, t: s[(say[t] * 2 + t * 3) % s.length], takim: t, i: say[t] }); }
  const n = [0, 1].map(t => L.filter(o => o.takim === t).length); return L.map(o => birlik({ ...o, ...dogus(o.takim, o.i, n[o.takim]) }));
}
function canlandir(u, hemen) { if (u.id === D.benId) durbunAc(false); const n = D.birlik.filter(x => x.takim === u.takim).indexOf(u), p = dogus(u.takim, n, 6); Object.assign(u, p, { k: 0, gd: 0, kd: 0, sis: 2, mermi: MERMI_MAX, tmMermi: TM_MAX, tmIsi: 0, tmKilit: 0, palet: 0, motor: 0, yangin: 0, namlu: 0, gc: u.oz.can, kc: u.oz.kcan, olu: false, oluT: null, hiz: 0, dolum: 1 }); if (u.id === D.benId) kameraYon(true); }
function bitir(kazanan) { if (D.bitti || !D.kurucu) return; D.bitti = { kazanan }; D.skor = skorTablo(); Ag.gonder({ t: 'bitti', kazanan, puan: D.puan, skor: D.skor }); son(); }
function skorTablo() { // maç sonu: oyuncular ayrı satır, bilgisayar tankları takım başına özet
  const ins = D.birlik.filter(u => u.sahip), bot = D.birlik.filter(u => !u.sahip);
  const L = ins.map(u => ({ id: u.id, ad: String(u.ad || 'Oyuncu').slice(0, 18), takim: u.takim, tank: TUR[u.t]?.ad || u.t, v: u.vurus || 0, o: u.olm || 0 }));
  for (const t of [0, 1]) { const b = bot.filter(u => u.takim === t); if (b.length) L.push({ id: 'bot' + t, ad: `${TAKIM[t].ad} bilgisayar tankları (${b.length})`, takim: t, tank: '', v: b.reduce((a, u) => a + (u.vurus || 0), 0), o: b.reduce((a, u) => a + (u.olm || 0), 0), bot: 1 }); }
  return L.sort((a, c) => (a.bot || 0) - (c.bot || 0) || c.v - a.v || a.o - c.o);
}
function skorCiz() { const L = (D.skor || skorTablo()).filter(o => o && typeof o === 'object'), tb = $('sTablo'); tb.hidden = !L.length; if (!L.length) return;
  const r = (h, ...c) => { const e = document.createElement('tr'); for (const [i, x] of c.entries()) { const d = document.createElement(h); if (x instanceof Node) d.append(x); else d.textContent = x; if (i > 2) d.className = 'say'; e.append(d); } return e; };
  const govde = L.map((o, i) => { const n = document.createElement('span'), d = document.createElement('i'); d.style.background = TAKIM[o.takim]?.css || '#999'; n.append(d, String(o.ad) + (o.id === D.benId ? ' (sen)' : '')); const e = r('td', o.bot ? '' : String(i + 1), n, String(o.tank || ''), String(o.v | 0), String(o.o | 0)); if (o.id === D.benId) e.className = 'ben'; if (o.bot) e.className = 'bot'; return e; });
  tb.querySelector('thead').replaceChildren(r('th', '#', 'Oyuncu', 'Tank', 'Vurduğu', 'Vurulduğu')); tb.querySelector('tbody').replaceChildren(...govde); }
function skorYazi() { const L = D.skor || skorTablo(); return [`Birlik sahası · ${MOD[D.mod].ad} · ${$('sB').textContent}`, D.mod === 'dalga' ? `Dalga ${D.dalga}, takım puanı ${D.puan[0]}` : `Mavi ${D.puan[0]} – Kırmızı ${D.puan[1]}`, ...L.map((o, i) => `${o.bot ? '•' : i + 1 + '.'} ${o.ad} [${TAKIM[o.takim]?.ad || ''}]${o.tank ? ' ' + o.tank : ''}: ${o.v | 0} vurdu, ${o.o | 0} vuruldu`)].join('\n'); }

/* ---- oyunu kurma ---- */
async function kur(ayar, oyuncular, kurucu, tohum0) {
  tohum = tohum0; D = { birlik: [], engel: [], mermi: [], efekt: [], mod: ayar.mod, zor: ayar.zor || 'normal', kurucu, benId: Ag.id || 'ben', puan: [0, 0], zaman: 0, no: 0, sars: 0, isaret: 0, cevrim: !!Ag.oda, sisler: [], sisM: [], seri: 0, seriAl: {}, guc: {}, iha: 0, topcu: [], sandik: [], sandikZ: 20, lamba: -9, gorulBen: 0, gunOfset: Math.abs(tohum0 % 41), geceEvre: 0, sure: ayar.sure || 300, ist: { isabet: 0, hasar: 0, oldur: 0, olum: 0, nokta: 0, atis: 0, gizli: 0, gordu: 0, engel: 0, seri: 0 } };
  D.botK = Math.max(0, Math.min(3, Math.max(...oyuncular.map(o => kademe(o.t))) + ZOR[D.zor].kd)); D.kit = Math.min(PR.yuk, PR.kit, KITMAX); PR.kit -= D.kit; D.kum = Math.min(PR.kumYuk, PR.kum); PR.kum -= D.kum; mtur = 'ap'; kaydetPR(); // yüklenen kitler maç sonunda kalırsa geri döner
  D.engel = engeller(); D.birlik = MODLAR[ayar.mod].kur(oyuncular);
  const dosya = new Set([...D.birlik, ...D.engel].flatMap(u => Object.values(TUR[u.t].f))); if (TUR.CGF_IHA) Object.values(TUR.CGF_IHA.f).forEach(f => dosya.add(f)); if (ayar.mod === 'dalga') for (let i = D.botK; i <= Math.min(3, D.botK + 1); i++) for (const k of Object.keys(KADEME[i].tank)) if (TUR[k]) Object.values(TUR[k].f).forEach(f => dosya.add(f));
  $('yuk').hidden = false; $('yukM').textContent = 'Saha hazırlanıyor'; let n = 0; await Promise.all([...dosya].map(f => model(f).catch(() => {}).then(() => $('yukP').value = ++n / dosya.size * 100))); $('yuk').hidden = true;
  ekran('oyun'); kameraYon(true); haberler = []; haber(MOD[ayar.mod].bilgi, '#dcf25c'); let p_ = null; try { p_ = localStorage.getItem('birlik-tuslar'); } catch {} if (!dokun && p_ !== '1') { $('tuslar').hidden = false; clearTimeout(tusZ); tusZ = setTimeout(() => { $('tuslar').hidden = true; haber('Tuş listesi: H', '#9fc9ff'); }, 10000); }
}
function tekBasina() { Ag.id = ''; D = null; const o = [{ id: 'ben', sahip: 'ben', t: A.tank, takim: 0, ad: A.ad || 'Sen', oz: ozellik(A.tank, gel(A.tank)) }]; kur({ mod: A.mod, zor: A.zor, sure: A.sure }, o, true, Date.now() | 0); }

/* ---- kumanda: gövde oklarla, kule fare / Q E / parmakla; kamera nişan yönüne bakar ---- */
const tus = new Set(), TUS = { ArrowUp: 'i', KeyW: 'i', ArrowDown: 'g', KeyS: 'g', ArrowLeft: 's', KeyA: 's', ArrowRight: 'd', KeyD: 'd', KeyQ: 'q', KeyJ: 'q', Comma: 'q', KeyE: 'e', KeyL: 'e', Period: 'e', KeyR: 'y', KeyF: 'a', KeyG: 't' };
let termal = false, ateslemek = false, atesZ = -1e9, pitch = .2, mesafe = 20, kilit = null, secili = null, durbun = false, dPitch = .01, dZoom = 4, kamGovde = false, uzaklik = 0;
let nisanYon = 0; // nişan yönü dünyaya göredir: gövde dönse de kule hedefte kalır
const cv = $('gl'), PT = new Map(); let ilk = null, kendiBirak = false;
const RET = () => [innerWidth / 2, innerHeight * (durbun ? .5 : dokun && innerHeight < 520 ? .4 : .34)]; // nişangâhın ekrandaki yeri
function durbunAc(a) { const u = ben(); durbun = !u || u.olu || D?.bitti ? false : a === undefined ? !durbun : a; $('bDurbun').setAttribute('aria-pressed', durbun); document.body.classList.toggle('durbun', durbun); if (!durbun) termalAc(false); }
function termalAc(a) { termal = durbun && (a === undefined ? !termal : a); document.body.classList.toggle('termal', termal); $('bTermal').setAttribute('aria-pressed', termal); }
function kuleCevir(derece) { nisanYon = N(nisanYon + derece); secili = null; }
function bakCevir(dy) { if (durbun) dPitch = Math.max(-.12, Math.min(.25, dPitch + dy)); else pitch = Math.max(.05, Math.min(1.1, pitch + dy * 2)); }
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const yazi = e.target.matches?.('input'), ek = document.body.dataset.ekran;
  if (ek === 'giris' && !yazi && menuTus(e)) return; if (ek === 'son' && !yazi) { if (e.code === 'Enter' && !$('sYeni').hidden) { e.preventDefault(); $('sYeni').click(); } else if (e.code === 'Escape') $('sMenu').click(); return; }
  if (ek === 'durak') { if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); durdur(); } return; }
  if (yazi || ek !== 'oyun' || !D) return; const k = TUS[e.code];
  if (k) { tus.add(k); e.preventDefault(); if (k === 'q' || k === 'e') secili = null; return; }
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) sisAt(ben()); return; }
  if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); if (!D.bitti) { ateslemek = true; atesZ = performance.now(); } return; }
  if (e.code === 'Tab') { e.preventDefault(); hedefSec(e.shiftKey ? -1 : 1); return; }
  if (e.code === 'KeyZ' || e.code === 'ShiftLeft' && !e.repeat) { durbunAc(); return; }
  if (/^Digit[4-8]$/.test(e.code)) { gucKullan(Object.keys(GUC)[+e.code.slice(5) - 4]); return; } if (/^Digit[1-3]$/.test(e.code)) { mturSec(['ap', 'kum', 'pat'][+e.code.slice(5) - 1]); return; } if (e.code === 'KeyN') { if (!durbun) durbunAc(true); termalAc(); return; } if (e.code === 'KeyX') { secili = null; return; } if (e.code === 'KeyT') { tamir(); return; }
  if (e.code === 'KeyV') { kamGovde = !kamGovde; haber(kamGovde ? 'Kamera gövdenin arkasında' : 'Kamera nişan yönünde', '#dcf25c'); return; }
  if (e.code === 'KeyC') { pitch = .2; dPitch = .01; return; }
  if (['Equal', 'NumpadAdd', 'PageUp'].includes(e.code)) { yakinlas(-1); return; } if (['Minus', 'NumpadSubtract', 'PageDown'].includes(e.code)) { yakinlas(1); return; }
  if (e.code === 'KeyM') { $('bSes').click(); return; } if (e.code === 'KeyH' || e.code === 'F1') { e.preventDefault(); $('tuslar').hidden = !$('tuslar').hidden; clearTimeout(tusZ); try { localStorage.setItem('birlik-tuslar', $('tuslar').hidden ? '0' : '1'); } catch {} return; }
  if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); durdur(); }
});
addEventListener('keyup', e => { const k = TUS[e.code]; if (k) tus.delete(k); if (e.code === 'Enter' || e.code === 'NumpadEnter') ateslemek = false; }); addEventListener('blur', () => tus.clear());
const yakinlas = y => { if (durbun) dZoom = Math.max(2, Math.min(8, dZoom * (y < 0 ? 1.25 : .8))); else mesafe = Math.max(9, Math.min(70, mesafe * (y < 0 ? .83 : 1.2))); };
const fareKilitli = () => document.pointerLockElement === cv;
cv.addEventListener('pointerdown', e => {
  if (!D || D.bitti) return; try { cv.setPointerCapture(e.pointerId); } catch {} PT.set(e.pointerId, [e.clientX, e.clientY]); ilk = { x: e.clientX, y: e.clientY, b: e.button, kay: 0 };
  if (dokun) return;
  if (!fareKilitli() && e.button === 0) { try { const r = cv.requestPointerLock(); r?.catch?.(() => {}); } catch {} }
  if (e.button === 0) { ateslemek = true; atesZ = performance.now(); } if (e.button === 1) { e.preventDefault(); tus.add('t'); } if (e.button === 2) { sagBas = { t: performance.now(), acik: durbun }; durbunAc(true); }
});
cv.addEventListener('pointermove', e => {
  if (!D) return; let dx = e.movementX || 0, dy = e.movementY || 0; const p = PT.get(e.pointerId);
  if (!dokun) { if (!fareKilitli()) { if (!p) return; dx = e.clientX - p[0]; dy = e.clientY - p[1]; PT.set(e.pointerId, [e.clientX, e.clientY]); } kuleCevir(dx * (durbun ? .035 / dZoom * 4 : .14)); bakCevir(dy * (durbun ? .0006 : .0012)); return; }
  if (!p) return; dx = e.clientX - p[0]; dy = e.clientY - p[1]; PT.set(e.pointerId, [e.clientX, e.clientY]);
  if (PT.size === 2) { const [a, b] = [...PT.values()], r = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ilk.r) yakinlas(r > ilk.r ? -1 : 1); ilk.r = r; return; }
  kuleCevir(dx * (durbun ? .06 : .25)); bakCevir(dy * (durbun ? .0012 : .002));
});
let sagBas = null; // sağ tık: kısa basış periskobu açar ya da kapatır, basılı tutunca bırakınca kapanır
const birak = e => { PT.delete(e.pointerId); if (!dokun) { if (e.button === 0) ateslemek = false; if (e.button === 1) tus.delete('t'); if (e.button === 2 && sagBas) { if (performance.now() - sagBas.t > 350 || sagBas.acik) durbunAc(false); sagBas = null; } } if (!PT.size) ilk = null; };
cv.addEventListener('pointerup', birak); cv.addEventListener('pointercancel', birak); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); yakinlas(e.deltaY < 0 ? -1 : 1); }, { passive: false });
document.addEventListener('pointerlockchange', () => { document.body.classList.toggle('kilitli', fareKilitli()); if (!fareKilitli()) { ateslemek = false; if (!kendiBirak && document.body.dataset.ekran === 'oyun' && D && !D.bitti) durdur(); } kendiBirak = false; });
const fareBirak = () => { if (fareKilitli()) { kendiBirak = true; document.exitPointerLock?.(); } };
for (const b of document.querySelectorAll('#pad [data-k]')) { const k = b.dataset.k, bit = () => { tus.delete(k); b.classList.remove('bas'); }; b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); tus.add(k); b.classList.add('bas'); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = bit; b.oncontextmenu = e => e.preventDefault(); }
{ const b = $('bAtes'); b.onpointerdown = e => { e.preventDefault(); ateslemek = true; atesZ = performance.now(); b.classList.add('bas'); }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => { ateslemek = false; b.classList.remove('bas'); }; b.oncontextmenu = e => e.preventDefault(); }
$('bDurbun').onclick = () => durbunAc(); $('bTamir').onclick = tamir; $('bSis').onclick = () => sisAt(ben()); $('bTermal').onclick = () => termalAc(); $('guc').onclick = e => { const b = e.target.closest('[data-g]'); if (b) gucKullan(b.dataset.g); }; { const b = $('bTaram'), bit = () => { tus.delete('t'); b.classList.remove('bas'); }; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} tus.add('t'); b.classList.add('bas'); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = bit; b.oncontextmenu = e => e.preventDefault(); }
$('bMermi').onclick = () => mturSec(mtur === 'ap' ? 'kum' : mtur === 'kum' ? 'pat' : 'ap'); $('bKilit').onclick = () => hedefSec(1);
/* Telefon joystick'i: başparmakla kaydır; yukarı ileri, yanlar dönüş, ne kadar itersen o kadar hızlı. */
const joy = { x: 0, y: 0, id: null }; { const J = $('joy'), K = $('joyK'), oyna = e => { const r = J.getBoundingClientRect(), m = r.width * .4; let dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2; const L = Math.hypot(dx, dy); if (L > m) { dx *= m / L; dy *= m / L; } K.style.transform = `translate(${dx}px,${dy}px)`; joy.x = dx / m; joy.y = -dy / m; };
  const Z = $('joyAlan'), yer_ = e => { const w = J.offsetWidth; J.style.left = Math.max(6, Math.min(innerWidth * .5 - w, e.clientX - w / 2)) + 'px'; J.style.top = Math.max(6, Math.min(innerHeight - w - 6, e.clientY - w / 2)) + 'px'; J.style.bottom = 'auto'; };
  Z.onpointerdown = e => { if (joy.id !== null) return; e.preventDefault(); try { Z.setPointerCapture(e.pointerId); } catch {} joy.id = e.pointerId; yer_(e); J.classList.add('bas'); oyna(e); }; Z.onpointermove = e => { if (e.pointerId === joy.id) oyna(e); };
  Z.onpointerup = Z.onpointercancel = Z.onlostpointercapture = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; K.style.transform = ''; J.classList.remove('bas'); J.style.left = J.style.top = J.style.bottom = ''; }; Z.oncontextmenu = e => e.preventDefault(); }
function kameraYon(hemen) { const u = ben(); if (!u) return; nisanYon = N(u.g + u.k); secili = null; durbunAc(false); if (hemen) { V.cam.yaw = -nisanYon * RAD; V.cam.x = u.x; V.cam.z = u.z; V.cam.y = zem(u).y + 2; V.cam.d = mesafe; V.cam.pitch = pitch; } }
function hedefSec(adim) {
  const u = ben(); if (!u || u.olu) return; const b = nisanYon, L = D.birlik.filter(x => x.takim !== u.takim && !x.olu && hazir(x) && uzak(u, x) < 450 && benGorur(u, x)).sort((a, c) => F(yon(u, a) - b) - F(yon(u, c) - b));
  if (!L.length) { secili = null; haber('Menzilde düşman yok', '#ff9e1a'); return; } const i = L.findIndex(x => x.id === secili); const s = i < 0 ? L.reduce((a, x) => Math.abs(F(yon(u, x) - b)) < Math.abs(F(yon(u, a) - b)) ? x : a) : L[(i + adim + L.length) % L.length]; secili = s.id; ses('tik');
}
function nisan(u) { // kilitli hedef > nişan yönüne yakın düşman > nişangâhın altındaki yer
  let h = D.birlik.find(x => x.id === secili && !x.olu && benGorur(u, x)); if (secili && !h) { secili = null; } 
  if (h) nisanYon = N(nisanYon + F(yon(u, h) - nisanYon) * .25);
  if (!h) { let ey = 2.2; for (const x of D.birlik) if (x.takim !== u.takim && !x.olu && hazir(x) && uzak(u, x) < 420 && benGorur(u, x)) { const d = Math.abs(F(yon(u, x) - nisanYon)); if (d < ey) { ey = d; h = x; } } }
  kilit = h || null; if (h) { uzaklik = uzak(u, h); return { x: h.x, y: zem(h).y + T(h).H * .65, z: h.z }; }
  const r = RET(), g = V.F ? V.yer(r[0], r[1], zem(u).y) : null, a = nisanYon * RAD; let d = g ? Math.hypot(g[0] - u.x, g[1] - u.z) : 450; d = Math.max(25, Math.min(450, d)); uzaklik = d;
  const p = { x: u.x + Math.sin(a) * d, z: u.z - Math.cos(a) * d }; p.y = yer(p.x, p.z) + 1.5; return p;
}
function tamir() {
  const u = ben(); if (!u || u.olu || !D || D.bitti) return; if (D.kit <= 0) { haber('Tamir kitin kalmadı', '#ff9e1a'); return; } if (D.zaman < (D.tamirZ || 0)) return;
  const ariza = u.palet > D.zaman || u.motor || u.yangin > D.zaman || u.namlu > D.zaman; if (u.gc >= u.oz.can && u.kc >= u.oz.kcan && !ariza) { haber('Tank zaten sağlam', '#dcf25c'); return; } u.palet = 0; u.motor = 0; u.yangin = 0; u.namlu = 0;
  D.kit--; D.tamirZ = D.zaman + 3; u.gc = Math.min(u.oz.can, u.gc + u.oz.can * .5); u.kc = Math.min(u.oz.kcan, u.kc + u.oz.kcan * .5); durumla(u); efekt('tamir', [u.x, zem(u).y + 1, u.z]); ses('tik'); haber(`Tamir edildi. Kalan kit: ${D.kit}`, '#dcf25c');
}
/* Koaksiyel taramalı tüfek: kuleyle birlikte nişan yönüne, saniyede 11 mermi. Tank zırhını delmez; yan, arka ve üstte 1 hasar verir.
   İzli mermisi değdiği düşmanı 4 saniye işaretler (takımın görür). Uzun basınca ısınır, kilitlenir ve 3 saniye soğur. 600 mermi, üste dolar. */
const TM_MAX = 600, TM_HIZ = 850;
function taramaTik(u, dt, bas) { u.tmIsi = Math.max(0, (u.tmIsi || 0) - dt * (bas ? .05 : .38)); if (u.tmKilit > D.zaman || u.olu || u.kd >= 2 || D.bitti) return; if (u.tmKilit && u.tmKilit <= D.zaman) u.tmKilit = 0;
  if (!bas || D.zaman < (u.tmZ || 0)) return; u.tmMermi ??= TM_MAX; if (u.tmMermi <= 0) { if (u.id === D.benId && D.zaman - (D.tmUyari || -9) > 3) { D.tmUyari = D.zaman; haber('Taramalı mermisi bitti. Üste dolar', '#ff9e1a'); } return; }
  u.tmZ = D.zaman + .09; u.tmMermi--; u.tmIsi += .034; if (u.tmIsi >= 1) { u.tmKilit = D.zaman + 3; if (u.id === D.benId) haber('Taramalı ısındı, 3 saniye soğuyacak', '#ff6a55'); }
  u.ifsa = Math.max(u.ifsa || 0, D.zaman + 3); const n = namlu(u), a = n.a + (Math.random() - .5) * 1.2 * RAD, yan = [Math.cos(u.g * RAD + u.k * RAD), Math.sin(u.g * RAD + u.k * RAD)], p = [n.x + yan[0] * .45 - Math.sin(n.a) * 1.2, n.y - .25, n.z + yan[1] * .45 + Math.cos(n.a) * 1.2];
  const h = u.hedef || { x: n.x + Math.sin(a) * 150, y: n.y, z: n.z - Math.cos(a) * 150 }, d = Math.max(5, Math.hypot(h.x - p[0], h.z - p[2])), tu = d / TM_HIZ, e = Math.atan2(h.y - p[1] + .5 * YERCEK * tu * tu, d) + (Math.random() - .5) * .8 * RAD;
  const m = { n: Ag.id + '.t' + mNo++, b: u.id, p, v: [Math.sin(a) * Math.cos(e) * TM_HIZ, Math.sin(e) * TM_HIZ, -Math.cos(a) * Math.cos(e) * TM_HIZ], y: 0, tm: 1, hz: 1, sahip: true }; D.mermi.push(m);
  if (Math.random() < .5) efekt('agiz', p, .16); const me = ben(); ses('tm', me ? uzak(me, u) : 0); Ag.gonder({ t: 'tm', m: { n: m.n, b: m.b, p: m.p.map(x => +x.toFixed(2)), v: m.v.map(x => +x.toFixed(1)) } }); }
/* Güçlendirmeler.
   Seri ödülleri (Call of Duty'deki gibi): ölmeden seri puanı topladıkça açılır, istediğin an kullanırsın (4-8 tuşları ya da sağ üstteki düğmeler).
   Seri puanı: imha 100, delen isabet 25, ilk tespit 15, nokta alma 60. Ölünce seri sıfırlanır, kazanılmış ödül kaybolmaz. 800'den sonra seri baştan döner.
   Destek sandıkları (Tanki Online'daki gibi): ara sıra sahaya paraşütle düşer, üstünden geçen alır. İçinde ne olduğu rengi ve harfiyle görünür. */
const GUC = { nitro: { ad: 'Nitro', puan: 150, tus: '4', bil: '6 sn çok hızlı' }, kalkan: { ad: 'Kalkan', puan: 300, tus: '5', bil: '5 sn hasar almaz' }, tung: { ad: 'Tungsten', puan: 450, tus: '6', bil: '3 atış iki kat hasar, sekmez' },
  iha: { ad: 'İHA', puan: 600, tus: '7', bil: '10 sn bütün düşmanlar görünür' }, topcu: { ad: 'Topçu', puan: 800, tus: '8', bil: 'Nişan yerine 6 top mermisi yağar' } };
const SANDIK = { nitro: ['Nitro', '#5bc8ff', 'N'], kalkan: ['Kalkan', '#a8ecff', 'K'], tung: ['Tungsten', '#d9a8ff', 'T'], onar: ['Onarım', '#9fe0a8', '+'], ikmal: ['İkmal', '#ffd36b', 'M'] };
function seriEkle(n) { const me = ben(); if (!me || me.olu || D.bitti) return; D.seri += n; for (const [k, g] of Object.entries(GUC)) if (D.seri >= g.puan && !D.seriAl[k]) { D.seriAl[k] = 1; D.guc[k] = 1; D.gucYazi = { t: D.zaman, m: `${g.ad.toUpperCase()} HAZIR`, k: g.tus }; ses('guc'); haber(`${g.ad} hazır: ${g.bil} (${dokun ? 'sağ üstteki düğme' : g.tus + ' tuşu'})`, '#dcf25c'); }
  if (D.seri >= 800 && Object.keys(GUC).every(k => D.seriAl[k])) { D.seri = 0; D.seriAl = {}; } }
function etkiUygula(u, k) { const z = D.zaman; if (k === 'nitro') u.nitro = z + 6; if (k === 'kalkan') u.kalkan = z + 5; if (k === 'tung') u.tung = (u.tung || 0) + 3;
  if (k === 'onar') { u.gc = Math.min(u.oz.can, u.gc + u.oz.can * .4); u.kc = Math.min(u.oz.kcan, u.kc + u.oz.kcan * .4); durumla(u); u.palet = u.motor = u.yangin = u.namlu = 0; efekt('tamir', [u.x, zem(u).y + 1, u.z]); }
  if (k === 'ikmal') { u.mermi = MERMI_MAX; u.tmMermi = TM_MAX; u.sis = Math.max(u.sis, 2); } }
function gucKullan(k) { const u = ben(); if (!u || u.olu || D.bitti || !D.guc[k]) return; D.guc[k] = 0; ses('guc'); const g = GUC[k];
  if (k === 'iha') { D.iha = D.zaman + 10; D.ihaK = D.ihaK || {}; D.ihaK[u.takim] = D.iha; Ag.gonder({ t: 'iha', k: u.takim }); }
  else if (k === 'topcu') { const h = u.hedef || { x: u.x + Math.sin(nisanYon * RAD) * 120, z: u.z - Math.cos(nisanYon * RAD) * 120 }, T_ = { x: +h.x.toFixed(1), z: +h.z.toFixed(1), t0: D.zaman, n: 0, sahip: true, id: u.id }; D.topcu.push(T_); Ag.gonder({ t: 'topcu', x: T_.x, z: T_.z, id: u.id }); setTimeout(() => ses('islik'), 900); }
  else etkiUygula(u, k); haber(`${g.ad}: ${g.bil}`, '#9fe0ff'); }
function topcuTik() { const zt = D.zaman, me = ben(); for (const T_ of D.topcu) { while (T_.n < 6 && zt - T_.t0 > 2.5 + T_.n * .35) { T_.n++; const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 13, x = T_.x + Math.cos(a) * r, z = T_.z + Math.sin(a) * r, p = [x, yer(x, z) + .5, z];
      efekt('patla', p, 2); efekt('toz', p, 2.2); ses('ates', me ? Math.hypot(x - me.x, z - me.z) : 0); if (me && Math.hypot(x - me.x, z - me.z) < 40) D.sars = .4;
      if (T_.sahip) for (const u of D.birlik) { const k = D.birlik.find(o => o.id === T_.id); if (u.olu || !k || u.takim === k.takim) continue; const d = Math.hypot(u.x - x, u.z - z); if (d > 8) continue; const hz = Math.round(58 * (1 - d / 8)) + 6;
        Ag.gonder({ t: 'vur', h: u.id, p: 'gd', k: T_.id, hz, bl: 'ust', mt: 'pat' }); if (T_.id === D.benId) { D.ist.isabet++; D.ist.hasar += hz; yazi(p, `Topçu −${hz}`, '#ff9e1a'); } isabet(u.id, 'gd', T_.id, hz, false, 'ust', 'pat'); } } }
  D.topcu = D.topcu.filter(T_ => T_.n < 6); }
function sandikTik(dt) { if (D.kurucu && !D.bitti && (D.sandikZ -= dt) <= 0) { D.sandikZ = 28 + rnd() * 14; if (D.sandik.length < 2) { let x = 0, z = 0; for (let i = 0; i < 12; i++) { x = (rnd() - .5) * SAHA * 1.4; z = (rnd() - .5) * SAHA * .9; if (!D.engel.some(e => Math.hypot(e.x - x, e.z - z) < e.r + 8)) break; }
      const K = ['nitro', 'kalkan', 'tung', 'onar', 'ikmal', 'onar', 'nitro'], S_ = { id: 's' + D.no++, x: +x.toFixed(1), z: +z.toFixed(1), tur: K[Math.floor(rnd() * K.length)], t0: D.zaman }; D.sandik.push(S_); Ag.gonder({ t: 'sandik', s: { id: S_.id, x: S_.x, z: S_.z, tur: S_.tur } }); haber(`${SANDIK[S_.tur][0]} sandığı düştü. Mini haritada sarı kare`, '#ffd36b'); } }
  for (const s_ of D.sandik) { if (D.zaman - s_.t0 < 3 || s_.al) continue; for (const u of D.birlik) if (!u.olu && sahibim(u) && Math.hypot(u.x - s_.x, u.z - s_.z) < R(u) + 2.4) { s_.al = 1; etkiUygula(u, s_.tur); Ag.gonder({ t: 'aldi', id: s_.id, u: u.id }); yazi([s_.x, yer(s_.x, s_.z) + 3, s_.z], SANDIK[s_.tur][0], SANDIK[s_.tur][1]); if (u.id === D.benId) { ses('sandik'); haber(`${SANDIK[s_.tur][0]} aldın`, SANDIK[s_.tur][1]); } break; } }
  D.sandik = D.sandik.filter(s_ => !s_.al && D.zaman - s_.t0 < 90); }
/* Nişan toplama: duran ve kulesi sabit tankın nişanı daralır; yürürken, gövde ya da kule dönerken açılır; atış da açar. Mermi çemberin içinde bir yere gider. */
function yayTik(u, dt) { if (!dt) return; const hr = Math.min(1, Math.abs(u.hiz) / (u.oz.hiz || 9)), dk = Math.abs(F(u.k - (u.kOnce ?? u.k))) / dt, dg = Math.abs(F(u.g - (u.gOnce ?? u.g))) / dt; u.kOnce = u.k; u.gOnce = u.g;
  const h = .22 + hr * 2.4 + Math.min(1.8, dk / 25) + Math.min(1.2, dg / 30) + (u.namlu > D.zaman ? .8 : 0); u.yay = u.yay === undefined ? h : u.yay + (h - u.yay) * Math.min(1, h > u.yay ? dt * 10 : dt / .85); }
function benimki(dt) {
  const u = ben(); if (!u || u.olu || D.bitti) return; const ol = v => Math.abs(v) < .22 ? 0 : (v - Math.sign(v) * .22) / .78, gaz = (tus.has('i') ? 1 : 0) - (tus.has('g') ? 1 : 0) || ol(joy.y), don = (tus.has('d') ? 1 : 0) - (tus.has('s') ? 1 : 0) || ol(joy.x);
  surus(u, gaz, don, dt); const kd = (tus.has('e') ? 1 : 0) - (tus.has('q') ? 1 : 0); if (kd) kuleCevir(kd * (durbun ? 14 : 55) * dt);
  if (tus.has('y')) bakCevir(-dt * (durbun ? .08 : .12)); if (tus.has('a')) bakCevir(dt * (durbun ? .08 : .12));
  const h = nisan(u); u.hedef = h; taramaTik(u, dt, tus.has('t')); kuleDon(u, F(yon(namlu(u), h) - u.g), dt);
  if ((ateslemek || performance.now() - atesZ < 400) && u.kd < 2 && ates(u)) atesZ = -1e9;
}

/* ---- ağ iletileri ---- */
let lobi = { oyuncular: new Map(), kurucu: '', ayar: null }, gonderZ = 0;
Ag.on = (tip, kim, o) => {
  if (tip === 'es') { lobiCiz(); if (o === false) { lobi.oyuncular.delete(kim); if (D && kim === lobi.kurucu && !D.bitti) { D.bitti = { kazanan: -2 }; son('Odayı kuran oyuncu ayrıldı.'); } if (D) D.birlik = D.birlik.filter(u => u.sahip !== kim); lobiYay(); lobiCiz(); } else benYay(); return; }
  if (tip === 'role' || tip === 'dogrudan') { lobiCiz(); return; } if (tip !== 'mesaj') return;
  const m = o; if (m.t === 'ben') { const adV = String(m.ad || '').trim().slice(0, 18); lobi.oyuncular.set(kim, { id: kim, ad: adV || 'Oyuncu', adVar: !!adV, hazir: !!m.hazir && !!adV, tank: TUR[m.tank] ? m.tank : 'M48A5T2', oz: temizOz(m.oz, TUR[m.tank] ? m.tank : 'M48A5T2'), takim: lobi.oyuncular.get(kim)?.takim }); lobiYay(); lobiCiz(); return; }
  if (m.t === 'lobi' && kim === m.kurucu && !lobi.ben) { lobi.kurucu = kim; lobi.ayar = m.ayar; lobi.liste = m.oyuncular; if ((m.ayar.k || '') !== (HRT ? P.get('k') || '' : '')) { location.search = '?' + new URLSearchParams({ ...(m.ayar.k ? { k: m.ayar.k } : {}), oda: Ag.oda }); return; } lobiCiz(); return; }
  if (m.t === 'basla' && kim === lobi.kurucu && !D) { kur(m.ayar, m.oyuncular, false, m.tohum); return; }
  if (!D) return;
  if (m.t === 'd') { for (const s of m.u) { const u = D.birlik.find(x => x.id === s[0]); if (!u || sahibim(u)) continue; u.ag = { x: s[1], z: s[2], g: s[3], k: s[4] }; u.gd = s[5]; u.kd = s[6]; if (s[7] && !u.olu) { u.olu = true; u.oluT = D.zaman; } if (!s[7] && u.olu) { u.olu = false; u.x = s[1]; u.z = s[2]; u.g = s[3]; } u.hiz = s[8] || 0; u.gf = +s[9] || 0; u.kf = +s[10] || 0; u.bayrak = +s[11] || 0; } return; }
  if (m.t === 'ates') { if (!D.mermi.some(x => x.n === m.m.n)) mermiEkle({ ...m.m, y: 0 }, false); return; }
  if (m.t === 'sandik') { const z = m.s; if (z && typeof z.id === 'string' && SANDIK[z.tur] && Number.isFinite(z.x) && Number.isFinite(z.z) && !D.sandik.some(x => x.id === z.id)) { D.sandik.push({ id: z.id, x: z.x, z: z.z, tur: z.tur, t0: D.zaman }); haber(`${SANDIK[z.tur][0]} sandığı düştü`, '#ffd36b'); } return; }
  if (m.t === 'aldi') { const s_ = D.sandik.find(x => x.id === m.id); if (s_) { s_.al = 1; yazi([s_.x, yer(s_.x, s_.z) + 3, s_.z], SANDIK[s_.tur][0], SANDIK[s_.tur][1]); } D.sandik = D.sandik.filter(x => !x.al); return; }
  if (m.t === 'iha') { if (m.k === 0 || m.k === 1) { D.ihaK = D.ihaK || {}; D.ihaK[m.k] = D.zaman + 10; const me = ben(); if (me && me.takim === m.k) D.iha = D.zaman + 10; else haber('Düşman İHA kaldırdı: 10 sn yerin görünüyor', '#ff6a55'); } return; }
  if (m.t === 'topcu') { if (Number.isFinite(m.x) && Number.isFinite(m.z)) { D.topcu.push({ x: m.x, z: m.z, t0: D.zaman, n: 0, sahip: false, id: m.id }); setTimeout(() => ses('islik'), 900); const me = ben(); if (me && Math.hypot(m.x - me.x, m.z - me.z) < 40) haber('Topçu ateşi geliyor! Kaç', '#ff6a55'); } return; }
  if (m.t === 'tm') { const z = m.m; if (z && Array.isArray(z.p) && Array.isArray(z.v) && z.p.length === 3 && z.v.length === 3 && z.p.concat(z.v).every(Number.isFinite)) { D.mermi.push({ n: z.n, b: z.b, p: z.p, v: z.v, y: 0, tm: 1, hz: 1, sahip: false }); const me = ben(); ses('tm', me ? Math.hypot(z.p[0] - me.x, z.p[2] - me.z) : 0); const u = D.birlik.find(x => x.id === z.b); if (u) u.ifsa = Math.max(u.ifsa || 0, D.zaman + 3); } return; }
  if (m.t === 'vur') { if (m.sek && Array.isArray(m.pt) && Array.isArray(m.v)) sekGoster(m.pt, m.v, m.h); else if (Array.isArray(m.pt)) efekt('vur', m.pt, 1.4); if (m.mt === 'tm') { isabet(m.h, m.p, m.k, 1, false, '', 'tm'); return; } isabet(m.h, m.p, m.k, m.hz, !!m.sek, BOLGE[m.bl] ? m.bl : '', m.mt === 'pat' ? 'pat' : ''); return; }
  if (m.t === 'sis') { const u = D.birlik.find(x => x.id === m.id); if (u && !sahibim(u) && Array.isArray(m.L)) sisEkle(u, m.L.slice(0, 3).filter(c => Number.isFinite(c?.x) && Number.isFinite(c?.z))); return; }
  if (m.t === 'oldu') { const u = D.birlik.find(x => x.id === m.id); if (u && !u.olu) efekt('patla', [u.x, zem(u).y + 1.5, u.z], 2.4); olum(m.id, m.k); return; }
  if (m.t === 'mod' && !D.kurucu) { const eski = D.dalga; D.puan = m.puan; Object.assign(D, m.d); if (D.mod === 'dalga' && D.dalga !== eski && ben()?.olu) canlandir(ben()); const yeni = m.yeni || []; for (const y of yeni) if (!D.birlik.some(u => u.id === y.id)) { D.birlik.push(birlik(y)); yukle(y.t); } return; }
  if (m.t === 'bitti' && !D.kurucu) { D.puan = m.puan; if (Array.isArray(m.skor)) D.skor = m.skor.slice(0, 40); D.bitti = { kazanan: m.kazanan }; son(); }
};
const benYay = () => Ag.oda && Ag.gonder({ t: 'ben', ad: A.ad || '', tank: A.tank, oz: ozellik(A.tank, gel(A.tank)), hazir: !!(lobi.hazir && A.ad) });
const benKayit = () => ({ id: Ag.id, ad: A.ad || 'Kurucu', adVar: !!A.ad, hazir: !!(lobi.hazir && A.ad), tank: A.tank, oz: ozellik(A.tank, gel(A.tank)) });
const herkesHazir = L => L.length > 0 && L.every(o => o.adVar && o.hazir); // maç ancak herkes adını yazıp hazır olunca başlar
function benGuncel() { if (lobi.ben && Ag.id) { lobi.oyuncular.set(Ag.id, { ...benKayit(), takim: lobi.oyuncular.get(Ag.id)?.takim }); lobiYay(); } else benYay(); lobiCiz(); }
function lobiYay() { if (!lobi.ben) return; const L = [...lobi.oyuncular.values()]; L.forEach((o, i) => { if (o.takim === undefined) o.takim = A.mod === 'dalga' ? 0 : i % 2; }); lobi.liste = L; Ag.gonder({ t: 'lobi', kurucu: Ag.id, ayar: lobi.ayar, oyuncular: L }); }
function agTik() {
  if (!D || !D.cevrim) return; const t = performance.now(); if (t - gonderZ < 66) return; gonderZ = t;
  const u = D.birlik.filter(sahibim).map(u => [u.id, +u.x.toFixed(2), +u.z.toFixed(2), +u.g.toFixed(1), +u.k.toFixed(1), u.gd, u.kd, u.olu ? 1 : 0, +u.hiz.toFixed(1), +oran(u, 'g').toFixed(2), +oran(u, 'k').toFixed(2), (u.palet > D.zaman ? 1 : 0) | (u.motor ? 2 : 0) | (u.yangin > D.zaman ? 4 : 0) | (u.namlu > D.zaman ? 8 : 0) | (u.kalkan > D.zaman ? 16 : 0) | (u.nitro > D.zaman ? 32 : 0)]); if (u.length) Ag.gonder({ t: 'd', k: Ag.id, u }, true);
  if (D.kurucu && t - (D.modZ || 0) > 500) { D.modZ = t; const yeni = D.birlik.filter(x => !x.sahip && !x.yayildi).map(x => (x.yayildi = 1, { id: x.id, t: x.t, takim: x.takim, x: x.x, z: x.z, g: x.g })); Ag.gonder({ t: 'mod', puan: D.puan, d: { bolge: D.bolge, sure: D.sure, dalga: D.dalga }, yeni: D.mod === 'dalga' ? yeni : [] }); }
}
function agYumusat(dt) { const k = 1 - Math.exp(-dt * 10); for (const u of D.birlik) if (u.ag && !sahibim(u)) { const a = u.ag; if (Math.hypot(a.x - u.x, a.z - u.z) > 25) { u.x = a.x; u.z = a.z; } u.x += (a.x - u.x) * k; u.z += (a.z - u.z) * k; u.g = N(u.g + F(a.g - u.g) * k); u.k = N(u.k + F(a.k - u.k) * k); } }

/* ---- üst katman: işaretler, mermi izleri, patlamalar, nişangâh ---- */
function katman() {
  const r = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight; if (fx.width !== Math.round(w * r) || fx.height !== Math.round(h * r)) { fx.width = Math.round(w * r); fx.height = Math.round(h * r); } cx.setTransform(r, 0, 0, r, 0, 0); cx.clearRect(0, 0, w, h); if (!D) return;
  const s = (x, y, z) => V.ekran(x, y, z), me = ben(), zt = D.zaman;
  for (const m of D.mermi) { const a = s(...(m.on || m.p)), b = s(...m.p); if (a[2] > 0 && b[2] > 0) { cx.strokeStyle = m.tm ? '#ffd36bcc' : m.tg ? '#e6c2ff' : (MT[m.mt] || MT.ap).iz; cx.lineWidth = m.tm ? 1.4 : m.tg ? 4 : 2.5; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(a[0], a[1]); cx.lineTo(b[0] + (b[0] - a[0]) * .3, b[1] + (b[1] - a[1]) * .3); cx.stroke(); } }
  D.efekt = D.efekt.filter(e => zt - e.t < (e.tip === 'nitro' ? .35 : e.tip === 'patla' ? 2.4 : e.tip === 'agiz' ? .15 : e.tip === 'duman' ? 2.6 : e.tip === 'toz2' ? 1.4 : e.tip === 'tutun' ? 2.4 : e.tip === 'alev' ? .6 : e.tip === 'kivilcim' ? .35 : e.tip === 'yazi' ? 1.2 : 1.1));
  for (const e of D.efekt) {
    const p = s(...e.p); if (p[2] <= 0) continue; const k = (zt - e.t), px = 300 / p[2] * e.b;
    if (e.tip === 'nitro') { const a = 1 - k / .35; cx.fillStyle = `rgba(90,200,255,${.7 * a})`; cx.beginPath(); cx.ellipse(p[0], p[1], px * .9 * (1 + k * 3), px * .5 * (1 + k * 2), 0, 0, 7); cx.fill(); continue; }
    if (e.tip === 'tamir') { cx.strokeStyle = `rgba(150,255,140,${1 - k / 1.1})`; cx.lineWidth = 3; for (let i = 0; i < 3; i++) { cx.beginPath(); cx.ellipse(p[0], p[1] - k * 60 - i * 14, 26 + i * 6, 8 + i * 2, 0, 0, 7); cx.stroke(); } continue; }
    if (e.tip === 'yazi') { const z_ = k / 1.2; cx.font = `800 ${e.m.length > 6 ? 14 : 16}px "Saira Condensed",sans-serif`; cx.textAlign = 'center'; cx.lineWidth = 4; cx.strokeStyle = `rgba(0,0,0,${.7 * (1 - z_)})`; cx.fillStyle = e.c; cx.globalAlpha = 1 - z_ * z_; cx.strokeText(e.m, p[0], p[1] - 20 - z_ * 34); cx.fillText(e.m, p[0], p[1] - 20 - z_ * 34); cx.globalAlpha = 1; continue; }
    if (e.tip === 'kivilcim') { const a = 1 - k / .35; cx.strokeStyle = `rgba(255,232,150,${a})`; cx.lineWidth = 2; cx.lineCap = 'round'; for (let i = 0; i < 9; i++) { const q = i * 2.39 + e.t * 7, r1 = px * (.3 + k * 6), r2 = r1 + px * 1.8; cx.beginPath(); cx.moveTo(p[0] + Math.cos(q) * r1, p[1] + Math.sin(q) * r1 * .8); cx.lineTo(p[0] + Math.cos(q) * r2, p[1] + Math.sin(q) * r2 * .8); cx.stroke(); } continue; }
    if (e.tip === 'tutun') { const a = Math.max(0, (e.koyu ? .5 : .38) * (1 - k / 2.4)), rr = px * (.35 + k * .9), c = e.koyu ? '38,35,33' : '120,116,108'; cx.fillStyle = `rgba(${c},${a})`; cx.beginPath(); cx.arc(p[0] + k * px * .8, p[1] - k * px * 3.2, rr, 0, 7); cx.fill(); continue; }
    if (e.tip === 'alev') { const a = 1 - k / .6, rr = px * (.5 - k * .5) * (.8 + Math.random() * .4); cx.fillStyle = `rgba(255,${120 + Math.random() * 90 | 0},30,${a})`; cx.beginPath(); cx.ellipse(p[0], p[1] - k * px * 2, rr * .7, rr * 1.3, 0, 0, 7); cx.fill(); continue; }
    if (e.tip === 'duman') { for (let i = 0; i < 6; i++) { const q = i * 1.9, rr = px * (.5 + k * 1.6) * (.7 + (i % 3) * .18), a = Math.max(0, .55 - k / 2.6 * .55); cx.fillStyle = `rgba(205,200,188,${a})`; cx.beginPath(); cx.arc(p[0] + Math.cos(q) * rr * .9 + k * px * 1.2, p[1] - k * px * 1.4 - Math.abs(Math.sin(q)) * rr * .5, rr, 0, 7); cx.fill(); } continue; }
    if (e.tip === 'toz2') { const a = Math.max(0, .5 - k / 1.4 * .5), rx = px * (1 + k * 5), ry = rx * .28; cx.fillStyle = `rgba(196,176,128,${a})`; for (let i = -1; i <= 1; i += 2) { cx.beginPath(); cx.ellipse(p[0] + i * rx * .55, p[1], rx * .6, ry, 0, 0, 7); cx.fill(); } continue; }
    if (e.tip === 'agiz') { const a = 1 - k / .15; cx.fillStyle = `rgba(255,236,170,${a})`; cx.beginPath(); cx.arc(p[0], p[1], px * 1.6, 0, 7); cx.fill(); cx.fillStyle = `rgba(255,150,50,${a * .8})`; cx.beginPath(); cx.arc(p[0], p[1], px * 2.6, 0, 7); cx.fill(); continue; }
    const kor = e.tip !== 'toz', son = e.tip === 'patla' ? 2.4 : 1.1, a = 1 - k / son;
    for (let i = 0; i < (e.tip === 'patla' ? 9 : 5); i++) { const q = i * 2.4, rr = px * (0.6 + k * 2.2) * (0.7 + (i % 3) * .2), ox = Math.cos(q) * rr * .6, oy = -k * px * 2.2 - Math.abs(Math.sin(q)) * rr * .4; cx.fillStyle = kor && k < .35 ? `rgba(255,${150 + i * 10},60,${a})` : `rgba(${kor ? 70 : 150},${kor ? 66 : 132},${kor ? 60 : 100},${a * .55})`; cx.beginPath(); cx.arc(p[0] + ox, p[1] + oy, rr, 0, 7); cx.fill(); }
  }
  for (const u of D.birlik) {
    if (u === me || u.olu && zt - u.oluT > 6 || me && u.takim !== me.takim && !benGorur(me, u)) continue; const p = s(u.x, zem(u).y + T(u).H + 2.2, u.z), dost = me ? u.takim === me.takim : u.takim === 0, c = TAKIM[u.takim].css;
    if (p[2] <= 0 || p[0] < -20 || p[0] > w + 20 || p[1] < -20 || p[1] > h + 20) { if (!u.olu && !dost && me) { const a = (yon(me, u) * RAD) + V.cam.yaw, x = w / 2 + Math.sin(a) * Math.min(w, h) * .42, y = h / 2 - Math.cos(a) * Math.min(w, h) * .42; cx.save(); cx.translate(x, y); cx.rotate(a); cx.fillStyle = c; cx.beginPath(); cx.moveTo(0, -11); cx.lineTo(8, 5); cx.lineTo(-8, 5); cx.fill(); cx.restore(); } continue; }
    if (u.olu) continue; const yaz = Math.max(.6, Math.min(1, 60 / p[2] * 1.4));
    cx.fillStyle = c; cx.beginPath(); cx.moveTo(p[0], p[1] + 7 * yaz); cx.lineTo(p[0] - 7 * yaz, p[1] - 3 * yaz); cx.lineTo(p[0] + 7 * yaz, p[1] - 3 * yaz); cx.fill();
    for (const [i, f] of [oran(u, 'g'), oran(u, 'k')].entries()) { const w_ = 30 * yaz, y_ = p[1] - (14 - i * 5) * yaz; cx.fillStyle = '#000a'; cx.fillRect(p[0] - w_ / 2 - 1, y_ - 1, w_ + 2, 4 * yaz + 2); cx.fillStyle = f > .5 ? '#e9f5d0' : f > 0 ? '#ff9e1a' : '#5a1a10'; cx.fillRect(p[0] - w_ / 2, y_, w_ * Math.max(0, Math.min(1, f)), 4 * yaz); }
    if (u.sahip && p[2] < 150) { cx.font = `600 ${Math.round(13 * yaz)}px Saira,sans-serif`; cx.textAlign = 'center'; cx.fillStyle = '#fff'; cx.strokeStyle = '#0008'; cx.lineWidth = 3; cx.strokeText(u.ad, p[0], p[1] - 15 * yaz); cx.fillText(u.ad, p[0], p[1] - 15 * yaz); }
  }
  if (me && !me.olu && me.hedef && !D.bitti) {
    const h_ = me.hedef, n = namlu(me), d = Math.hypot(h_.x - n.x, h_.z - n.z), q = s(n.x + Math.sin(n.a) * d, h_.y, n.z - Math.cos(n.a) * d), t = s(h_.x, h_.y, h_.z), r = RET(), p = kilit && t[2] > 0 ? t : [r[0], r[1], 1];
    const yuk = 1 - Math.max(0, me.dolum) / (me.oz.dolum * (me.kd ? 1.5 : 1)), kc = kilit ? '#ff6a55' : '#f4f7ee';
    if (durbun) { cx.strokeStyle = '#000a'; cx.lineWidth = 4; const a = r[0], b = r[1]; for (const k of [0, 1]) { cx.strokeStyle = k ? kc : '#000a'; cx.lineWidth = k ? 1.6 : 4; cx.beginPath(); cx.moveTo(a - 120, b); cx.lineTo(a - 14, b); cx.moveTo(a + 14, b); cx.lineTo(a + 120, b); cx.moveTo(a, b + 14); cx.lineTo(a, b + 90); for (let i = 1; i <= 4; i++) { cx.moveTo(a - 6, b + 14 + i * 16); cx.lineTo(a + 6, b + 14 + i * 16); } cx.stroke(); } }
    const yR = Math.max(durbun ? 10 : 14, Math.tan((me.yay ?? .3) * RAD * .7) * V.ch / (2 * V.t)); cx.strokeStyle = '#0008'; cx.lineWidth = 4; cx.beginPath(); cx.arc(p[0], p[1], yR, 0, 7); cx.stroke(); cx.strokeStyle = kc; cx.lineWidth = 2; cx.beginPath(); cx.arc(p[0], p[1], yR, 0, 7); cx.stroke(); // nişan çemberi
    cx.strokeStyle = yuk >= 1 ? '#dcf25c' : '#ffffffaa'; cx.lineWidth = 4; cx.beginPath(); cx.arc(p[0], p[1], durbun ? 30 : 24, -Math.PI / 2, -Math.PI / 2 + yuk * 6.283); cx.stroke();
    cx.font = '600 12px Saira,sans-serif'; cx.textAlign = 'left'; cx.fillStyle = '#fffd'; cx.strokeStyle = '#0009'; cx.lineWidth = 3; const m = Math.round(uzaklik) + ' m'; cx.strokeText(m, p[0] + 34, p[1] + 5); cx.fillText(m, p[0] + 34, p[1] + 5); if (D.vurYazi && D.zaman - D.vurYazi.t < 1) { const z_ = D.zaman - D.vurYazi.t; cx.font = `800 ${D.vurYazi.b ? 30 : 20}px "Saira Condensed",sans-serif`; cx.fillStyle = D.vurYazi.c || '#dcf25c'; cx.globalAlpha = 1 - z_; cx.strokeText(D.vurYazi.m, p[0] + 30, p[1] - 22 - z_ * 20); cx.fillText(D.vurYazi.m, p[0] + 30, p[1] - 22 - z_ * 20); cx.globalAlpha = 1; }
    if (q[2] > 0 && me.kd < 2) { const hiza = Math.hypot(q[0] - p[0], q[1] - p[1]) < 6; cx.fillStyle = hiza ? '#dcf25c' : '#ffb347'; cx.beginPath(); cx.arc(q[0], q[1], hiza ? 4 : 5, 0, 7); cx.fill(); if (!hiza) { cx.strokeStyle = '#ffb34799'; cx.lineWidth = 1.5; cx.setLineDash([4, 4]); cx.beginPath(); cx.moveTo(q[0], q[1]); cx.lineTo(p[0], p[1]); cx.stroke(); cx.setLineDash([]); } }
    if ((me.tmIsi || 0) > .02 || me.tmKilit > zt) { const isi = me.tmKilit > zt ? 1 : Math.min(1, me.tmIsi), bw = 44; cx.fillStyle = '#0009'; cx.fillRect(p[0] - bw / 2 - 1, p[1] + 31, bw + 2, 6); cx.fillStyle = me.tmKilit > zt ? '#ff6a55' : isi > .7 ? '#ffb02e' : '#ffd36b'; cx.fillRect(p[0] - bw / 2, p[1] + 32, bw * isi, 4); }
    if (secili) { const h = D.birlik.find(x => x.id === secili); if (h) { const t2 = s(h.x, zem(h).y + T(h).H * .5, h.z); if (t2[2] > 0) { cx.strokeStyle = '#ff6a55'; cx.lineWidth = 3; const rr = Math.max(16, 900 / t2[2] * (durbun ? dZoom : 1)); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { cx.beginPath(); cx.moveTo(t2[0] + a * rr, t2[1] + b * rr * .6); cx.lineTo(t2[0] + a * rr * .6, t2[1] + b * rr * .6); cx.moveTo(t2[0] + a * rr, t2[1] + b * rr * .6); cx.lineTo(t2[0] + a * rr, t2[1] + b * rr * .25); cx.stroke(); } } } }
    if (D.isaret > 0) { cx.strokeStyle = `rgba(255,255,255,${D.isaret * 2.8})`; cx.lineWidth = 3; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { cx.beginPath(); cx.moveTo(p[0] + a * 10, p[1] + b * 10); cx.lineTo(p[0] + a * 20, p[1] + b * 20); cx.stroke(); } }
  }
  { // sis bombaları ve sis perdesi: uzaktan yakına, gri bulutlar
    const odak = V.ch / (2 * V.t), P_ = [];
    for (const m of D.sisM) { const f = Math.min(1, (zt - m.t) / .7), x = m.x0 + (m.x - m.x0) * f, z = m.z0 + (m.z - m.z0) * f, q = s(x, m.y0 + 22 * f * (1 - f), z); if (q[2] > 0) { cx.fillStyle = '#f4f7ee'; cx.beginPath(); cx.arc(q[0], q[1], Math.max(2, .25 * odak / q[2]), 0, 7); cx.fill(); } }
    for (const c of D.sisler) { const r = sisR(c); if (!r) continue; const al = Math.min(1, (zt - c.t0) / .6) * (zt - c.t0 > SIS_SURE - 3 ? (SIS_SURE - (zt - c.t0)) / 3 : 1); for (let i = 0; i < 14; i++) { const a = i * 2.4 + c.x, d = r * .62 * Math.sqrt((i + .5) / 14), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, y = yer(x, z) + 1.2 + (i % 4) * .9; P_.push({ q: s(x, y, z), r: r * (.42 + (i % 3) * .08), al, ton: 205 + (i % 3) * 14 }); } }
    P_.filter(o => o.q[2] > .5).sort((a, b) => b.q[2] - a.q[2]).forEach(o => { cx.fillStyle = `rgba(${o.ton},${o.ton},${o.ton - 6},${(termal ? .16 : .78) * o.al})`; cx.beginPath(); cx.arc(o.q[0], o.q[1], Math.min(w, o.r * odak / o.q[2]), 0, 7); cx.fill(); });
  }
  for (const t of [0, 1]) { // üsler: yerde halka ve ad; mermi ya da can azalınca kendi üssünün yönü
    const b = us(t), y = yer(b.x, b.z) + .15, c = TAKIM[t].css; cx.strokeStyle = c; cx.lineWidth = 3; cx.setLineDash([10, 8]); cx.beginPath(); let ilk_ = true;
    for (let i = 0; i <= 48; i++) { const a = i / 48 * 6.2832, q = s(b.x + Math.cos(a) * b.r, y, b.z + Math.sin(a) * b.r); if (q[2] <= .5) { ilk_ = true; continue; } ilk_ ? cx.moveTo(q[0], q[1]) : cx.lineTo(q[0], q[1]); ilk_ = false; } cx.stroke(); cx.setLineDash([]);
    const m_ = s(b.x, y + 4, b.z), yak = me ? uzak(me, b) : 0; if (m_[2] > 0 && m_[2] < 500 && yak < (t === me?.takim ? 220 : 140)) { cx.font = '800 13px "Saira Condensed",sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 3; cx.strokeStyle = '#0009'; cx.fillStyle = c; const ad = me && t === me.takim ? 'ÜSSÜN' : 'DÜŞMAN ÜSSÜ'; cx.strokeText(ad, m_[0], m_[1]); cx.fillText(ad, m_[0], m_[1]); }
    if (me && !me.olu && t === me.takim && !me.ustte && (me.mermi <= 4 || oran(me, 'g') < .35)) { const a = yon(me, b) * RAD + V.cam.yaw, x = w / 2 + Math.sin(a) * Math.min(w, h) * .36, y_ = h / 2 - Math.cos(a) * Math.min(w, h) * .36; cx.save(); cx.translate(x, y_); cx.rotate(a); cx.fillStyle = '#9fe0a8'; cx.beginPath(); cx.moveTo(0, -16); cx.lineTo(11, 8); cx.lineTo(-11, 8); cx.fill(); cx.restore(); cx.font = '800 15px "Saira Condensed",sans-serif'; cx.textAlign = 'center'; cx.fillStyle = '#9fe0a8'; cx.strokeStyle = '#0009'; cx.lineWidth = 4; const yz = `Üs ${Math.round(uzak(me, b))} m`; cx.font = '800 12px "Saira Condensed",sans-serif'; cx.strokeText(yz, x, y_ + 26); cx.fillText(yz, x, y_ + 26); }
  }
  if (D.aci && me && zt - D.aci.t < .9) { // vurulma: kırmızı kenar ve atışın geldiği yön
    const k = 1 - (zt - D.aci.t) / .9, g = cx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .32, w / 2, h / 2, Math.max(w, h) * .7); g.addColorStop(0, 'rgba(200,20,10,0)'); g.addColorStop(1, `rgba(${D.aci.sek ? '120,170,255' : '200,20,10'},${.55 * k})`); cx.fillStyle = g; cx.fillRect(0, 0, w, h);
    if (D.aci.a !== null) { const a = D.aci.a * RAD + V.cam.yaw - Math.PI / 2, r = Math.min(w, h) * .3; cx.strokeStyle = `rgba(255,${D.aci.sek ? 200 : 70},${D.aci.sek ? 255 : 50},${.9 * k})`; cx.lineWidth = 10; cx.lineCap = 'round'; cx.beginPath(); cx.arc(w / 2, h / 2, r, a - .32, a + .32); cx.stroke(); }
  }
  if (me && !me.olu && zt - D.lamba < 3) { // altıncı his: düşman seni gördü
    const k = zt - D.lamba, a = k < 2.4 ? 1 : (3 - k) / .6, x = w / 2, y = dokun ? 58 : 96; cx.globalAlpha = a; cx.fillStyle = '#ff9e1a'; cx.strokeStyle = '#0009'; cx.lineWidth = 3; cx.beginPath(); cx.arc(x, y, 13, 0, 7); cx.fill(); cx.stroke();
    cx.fillStyle = '#2a1500'; cx.font = '900 19px "Saira Condensed",sans-serif'; cx.textAlign = 'center'; cx.fillText('!', x, y + 7); cx.font = '800 12px "Saira Condensed",sans-serif'; cx.fillStyle = '#ffcf5a'; cx.strokeText('GÖRÜLDÜN', x, y + 28); cx.fillText('GÖRÜLDÜN', x, y + 28); cx.globalAlpha = 1; }
  const odak_ = V.ch / (2 * V.t);
  for (const u of D.birlik) { if (u.olu || !(u.kalkan > zt || (!sahibim(u) && (u.bayrak & 16)))) continue; if (me && u.takim !== me.takim && !benGorur(me, u)) continue; if (u === me && durbun) continue; const q_ = s(u.x, zem(u).y + T(u).H * .5, u.z); if (q_[2] <= .5) continue; const r_ = Math.max(T(u).L, T(u).W) * .52 * odak_ / q_[2];
    cx.fillStyle = `rgba(120,220,255,${.1 + .05 * Math.sin(zt * 8)})`; cx.strokeStyle = 'rgba(160,236,255,.85)'; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(q_[0], q_[1], r_, r_ * .62, 0, 0, 7); cx.fill(); cx.stroke(); }
  for (const s_ of D.sandik) { const [ad, renk, hf] = SANDIK[s_.tur], f = Math.min(1, (zt - s_.t0) / 3), y0 = yer(s_.x, s_.z), q_ = s(s_.x, y0 + .7 + 40 * (1 - f), s_.z); if (q_[2] <= .5) continue; const b_ = Math.max(9, 1.3 * odak_ / q_[2]);
    if (f >= 1) { const u_ = s(s_.x, y0 + 30, s_.z); if (u_[2] > .5) { const g_ = cx.createLinearGradient(q_[0], q_[1], u_[0], u_[1]); g_.addColorStop(0, renk + 'aa'); g_.addColorStop(1, renk + '00'); cx.strokeStyle = g_; cx.lineWidth = Math.max(2, b_ * .35); cx.beginPath(); cx.moveTo(q_[0], q_[1]); cx.lineTo(u_[0], u_[1]); cx.stroke(); } }
    else { cx.strokeStyle = '#ffffffcc'; cx.lineWidth = 1.5; cx.fillStyle = '#f4f7eecc'; cx.beginPath(); cx.arc(q_[0], q_[1] - b_ * 2.2, b_ * 1.6, Math.PI, 0); cx.fill(); cx.beginPath(); cx.moveTo(q_[0] - b_ * 1.6, q_[1] - b_ * 2.2); cx.lineTo(q_[0], q_[1]); cx.lineTo(q_[0] + b_ * 1.6, q_[1] - b_ * 2.2); cx.stroke(); }
    cx.fillStyle = '#1b2a2e'; cx.fillRect(q_[0] - b_ / 2 - 2, q_[1] - b_ / 2 - 2, b_ + 4, b_ + 4); cx.fillStyle = renk; cx.fillRect(q_[0] - b_ / 2, q_[1] - b_ / 2, b_, b_); cx.fillStyle = '#10262b'; cx.font = `900 ${Math.round(b_ * .8)}px "Saira Condensed",sans-serif`; cx.textAlign = 'center'; cx.fillText(hf, q_[0], q_[1] + b_ * .3);
    if (me && Math.hypot(me.x - s_.x, me.z - s_.z) < 90) { cx.font = '800 12px "Saira Condensed",sans-serif'; cx.lineWidth = 3; cx.strokeStyle = '#0009'; cx.fillStyle = renk; cx.strokeText(ad, q_[0], q_[1] - b_ - 6); cx.fillText(ad, q_[0], q_[1] - b_ - 6); } }
  for (const T_ of D.topcu) { const k_ = zt - T_.t0; if (k_ > 2.5) continue; cx.strokeStyle = `rgba(255,90,60,${.5 + .5 * Math.sin(k_ * 14)})`; cx.lineWidth = 2.5; cx.setLineDash([8, 6]); cx.beginPath(); let i0 = true; for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, q_ = s(T_.x + Math.cos(a) * 13, yer(T_.x, T_.z) + .2, T_.z + Math.sin(a) * 13); if (q_[2] <= .5) { i0 = true; continue; } i0 ? cx.moveTo(q_[0], q_[1]) : cx.lineTo(q_[0], q_[1]); i0 = false; } cx.stroke(); cx.setLineDash([]); }
  if (D.gucYazi && zt - D.gucYazi.t < 2.2) { const k_ = zt - D.gucYazi.t, a = k_ < 1.8 ? 1 : (2.2 - k_) / .4; cx.globalAlpha = a; cx.font = `900 ${dokun ? 22 : 28}px "Saira Condensed",sans-serif`; cx.textAlign = 'center'; cx.lineWidth = 5; cx.strokeStyle = '#000a'; cx.fillStyle = '#dcf25c'; const y_ = h * (dokun ? .3 : .24) - Math.min(1, k_ * 4) * 8; cx.strokeText(D.gucYazi.m, w / 2, y_); cx.fillText(D.gucYazi.m, w / 2, y_); cx.globalAlpha = 1; }
  if (me && !D.bitti) miniHarita(w, h, me);
  if (D.bolge) { const B = D.bolge, p = s(B.x, yer(B.x, B.z) + 3, B.z); if (p[2] > 0 && p[0] > 0 && p[0] < w && p[1] > 0 && p[1] < h) { cx.font = '800 16px "Saira Condensed",sans-serif'; cx.textAlign = 'center'; cx.fillStyle = B.sahip < 0 ? '#fff' : TAKIM[B.sahip].css; cx.strokeStyle = '#0009'; cx.lineWidth = 4; const y = B.ilerle ? ` %${Math.round(B.ilerle * 100)}` : ''; cx.strokeText('NOKTA' + y, p[0], p[1]); cx.fillText('NOKTA' + y, p[0], p[1]); } }
}

/* Mini harita: kuzey yukarıda. Dostlar mavi, görülen düşmanlar kırmızı, az önce görülenler soluk; beyaz ok sensin, açık üçgen nişan yönün. */
function miniHarita(w, h, me) { const S = dokun ? Math.min(118, h * .3) : Math.min(180, h * .24), x0 = dokun ? 10 : w - S - 10, y0 = dokun ? (h < 520 ? 52 : 120) : 62, sc = S / (2 * SAHA), X = x => x0 + (x + SAHA) * sc, Z = z => y0 + (z + SAHA) * sc, zt = D.zaman;
  cx.save(); cx.fillStyle = '#0a3640cc'; cx.strokeStyle = '#ffffff40'; cx.lineWidth = 1; cx.fillRect(x0, y0, S, S); cx.strokeRect(x0 + .5, y0 + .5, S - 1, S - 1); cx.beginPath(); cx.rect(x0, y0, S, S); cx.clip();
  cx.strokeStyle = '#ffffff14'; for (let i = 1; i < 4; i++) { cx.beginPath(); cx.moveTo(x0 + S * i / 4, y0); cx.lineTo(x0 + S * i / 4, y0 + S); cx.moveTo(x0, y0 + S * i / 4); cx.lineTo(x0 + S, y0 + S * i / 4); cx.stroke(); }
  for (const e of D.engel) { cx.fillStyle = e.cali ? '#5c8f4a' : '#ffffff30'; cx.beginPath(); cx.arc(X(e.x), Z(e.z), Math.max(1.5, e.r * sc), 0, 7); cx.fill(); }
  for (const t of [0, 1]) { const b = us(t); cx.strokeStyle = TAKIM[t].css; cx.lineWidth = 1.5; cx.setLineDash([3, 3]); cx.beginPath(); cx.arc(X(b.x), Z(b.z), b.r * sc, 0, 7); cx.stroke(); cx.setLineDash([]); }
  if (D.bolge) { const B = D.bolge; cx.strokeStyle = B.sahip < 0 ? '#fff' : TAKIM[B.sahip].css; cx.lineWidth = 2; cx.beginPath(); cx.arc(X(B.x), Z(B.z), B.r * sc, 0, 7); cx.stroke(); }
  for (const c of D.sisler) { const r = sisR(c); if (r) { cx.fillStyle = '#dcdcd280'; cx.beginPath(); cx.arc(X(c.x), Z(c.z), Math.max(2, r * sc), 0, 7); cx.fill(); } }
  for (const s_ of D.sandik) { cx.fillStyle = SANDIK[s_.tur][1]; cx.strokeStyle = '#000'; cx.lineWidth = 1; cx.fillRect(X(s_.x) - 3.5, Z(s_.z) - 3.5, 7, 7); cx.strokeRect(X(s_.x) - 3.5, Z(s_.z) - 3.5, 7, 7); }
  for (const T_ of D.topcu) { cx.strokeStyle = '#ff5a3c'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(X(T_.x), Z(T_.z), Math.max(3, 13 * sc), 0, 7); cx.stroke(); }
  for (const u of D.birlik) { if (u === me) continue; const dost = u.takim === me.takim, gor = dost || benGorur(me, u); let px = u.x, pz = u.z, al = 1;
    if (!gor) { if (u.olu || !u.sonP || zt - u.sonGor > 6) continue; [px, pz] = u.sonP; al = .35; }
    cx.globalAlpha = u.olu ? .45 : al; cx.fillStyle = TAKIM[u.takim].css; if (u.olu) { cx.strokeStyle = cx.fillStyle; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(X(px) - 3, Z(pz) - 3); cx.lineTo(X(px) + 3, Z(pz) + 3); cx.moveTo(X(px) + 3, Z(pz) - 3); cx.lineTo(X(px) - 3, Z(pz) + 3); cx.stroke(); } else { cx.beginPath(); cx.arc(X(px), Z(pz), dost ? 3 : 3.6, 0, 7); cx.fill(); } cx.globalAlpha = 1; }
  if (!me.olu) { const a = nisanYon * RAD, mx = X(me.x), mz = Z(me.z), L = Math.min(S * .45, (D.bolge ? 160 : 220) * sc * 1.4); cx.fillStyle = '#ffffff22'; cx.beginPath(); cx.moveTo(mx, mz); cx.lineTo(mx + Math.sin(a - .35) * L, mz - Math.cos(a - .35) * L); cx.lineTo(mx + Math.sin(a + .35) * L, mz - Math.cos(a + .35) * L); cx.fill();
    const g = me.g * RAD; cx.save(); cx.translate(mx, mz); cx.rotate(g); cx.fillStyle = '#fff'; cx.strokeStyle = '#000a'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(0, -6); cx.lineTo(4.5, 5); cx.lineTo(-4.5, 5); cx.closePath(); cx.fill(); cx.stroke(); cx.restore(); }
  cx.restore(); }
/* ---- ekran ve döngü ---- */
let gucAnahtar = ''; function gucCiz(u) { const z = D.zaman, akt = []; if (u.nitro > z) akt.push(['Nitro', Math.ceil(u.nitro - z) + ' sn', '#5bc8ff']); if (u.kalkan > z) akt.push(['Kalkan', Math.ceil(u.kalkan - z) + ' sn', '#a8ecff']); if (u.tung > 0) akt.push(['Tungsten', u.tung + ' atış', '#d9a8ff']); if (D.iha > z) akt.push(['İHA', Math.ceil(D.iha - z) + ' sn', '#dcf25c']);
  const sonra = Object.entries(GUC).find(([k]) => !D.seriAl[k]), hazir_ = Object.keys(GUC).filter(k => D.guc[k]), an = hazir_.join() + '|' + akt.map(a => a.join()).join() + '|' + Math.floor(D.seri) + '|' + (sonra?.[0] || '');
  if (an === gucAnahtar) return; gucAnahtar = an; const kap = $('guc'); kap.replaceChildren();
  for (const k of hazir_) { const b = document.createElement('button'); b.className = 'gucB'; b.dataset.g = k; b.innerHTML = `<b></b>${dokun ? '' : `<kbd>${GUC[k].tus}</kbd>`}`; b.querySelector('b').textContent = GUC[k].ad; b.title = GUC[k].bil; b.setAttribute('aria-label', `${GUC[k].ad} kullan: ${GUC[k].bil}`); kap.append(b); }
  for (const [a, b, c] of akt) { const e = document.createElement('span'); e.className = 'gucA'; e.style.borderColor = c; e.textContent = `${a} ${b}`; kap.append(e); }
  if (sonra) { const e = document.createElement('span'); e.className = 'gucS'; e.innerHTML = `<i style="--o:${Math.min(1, D.seri / sonra[1].puan)}"></i>`; e.append(`Seri ${Math.floor(D.seri)} / ${sonra[1].puan}: ${sonra[1].ad}`); kap.append(e); } }
function hud() {
  if (!D) return; const y = MODLAR[D.mod].yazi(), u = ben(); $('hA').textContent = y.a; $('hB').textContent = y.b; $('hC').textContent = y.c;
  const t = performance.now(); $('haber').replaceChildren(...haberler.filter(x => t - x.t < (dokun ? 3000 : 4000)).slice(dokun ? -2 : -3).map(x => { const e = document.createElement('p'); e.textContent = x.m; e.style.borderColor = x.c; return e; }));
  if (u) {
    for (const [k, e, c, m] of [['gd', 'dG', 'gc', 'can'], ['kd', 'dK', 'kc', 'kcan']]) { $(e).dataset.d = u[k]; $(e).style.setProperty('--o', Math.max(0, u[c] / u.oz[m])); $(e).querySelector('b').textContent = `${Math.max(0, Math.ceil(u[c]))} / ${u.oz[m]}`; }
    $('dM').querySelector('b').textContent = `${MT[mtur].k} ${mtur === 'kum' ? D.kum : u.mermi + '/' + MERMI_MAX}`; $('dX').querySelector('b').textContent = `${D.kit} · ${u.sis}`; $('dM').dataset.az = u.mermi <= 4 ? 1 : 0; $('bAtesN').textContent = `${MT[mtur].k} ${mtur === 'kum' ? D.kum : u.mermi}`; $('bMermi').querySelector('b').textContent = MT[mtur].k; gucCiz(u); { const isi = Math.min(1, u.tmIsi || 0), kl = u.tmKilit > D.zaman; $('dTM').querySelector('b').textContent = kl ? `Soğuyor ${Math.ceil(u.tmKilit - D.zaman)} sn` : `${Math.floor(u.tmMermi ?? TM_MAX)} · %${Math.round(isi * 100)}`; $('bTaram').style.setProperty('--isi', isi); $('bTaram').dataset.kilit = kl ? 1 : 0; } $('dMT').querySelector('b').textContent = `${MT[mtur].ad}${mtur === 'kum' ? ` (${D.kum})` : ''}`; $('bAtes').dataset.az = u.mermi <= 4 ? 1 : 0; $('dT').querySelector('b').textContent = D.kit; $('dS').querySelector('b').textContent = u.sis; { const A_ = []; if (u.palet > D.zaman) A_.push(`Palet ${Math.ceil(u.palet - D.zaman)} sn`); if (u.motor) A_.push('Motor'); if (u.yangin > D.zaman) A_.push('Yanıyor'); if (u.namlu > D.zaman) A_.push('Namlu'); $('dA').hidden = !A_.length; $('dA').querySelector('b').textContent = A_.join(', '); $('mA').textContent = A_.join(' · '); }
    for (const [e, p, d] of [['mG', 'g', 'gd'], ['mK', 'k', 'kd']]) { $(e).dataset.d = u[d]; $(e).style.setProperty('--o', oran(u, p)); } $('bSis').querySelector('i').textContent = u.sis; $('bSis').disabled = !u.sis || u.olu; $('bTamir').querySelector('i').textContent = D.kit; $('bTamir').disabled = !D.kit || u.olu; $('dI').querySelector('b').textContent = `${D.ist.oldur} tank, ${D.ist.isabet} isabet`;
    { const d_ = Math.round(100 * (1 - Math.max(0, u.dolum) / (u.oz.dolum * (u.kd ? 1.5 : 1) * (u.namlu > D.zaman ? 1.6 : 1)))); $('dolum').style.width = d_ + '%'; $('bAtes').style.setProperty('--d', Math.max(0, Math.min(100, d_))); }
    const c = u.olu && !D.bitti ? `Vuruldun. ${Math.max(0, Math.ceil(MODLAR[D.mod].canlan - (D.zaman - u.oluT)))} saniye sonra yeniden doğacaksın` : ''; $('olu').textContent = c; $('olu').hidden = !c; }
}
function kamera(dt) {
  const me = ben(), izle = me && !me.olu ? me : (me && D.zaman - me.oluT < 3) ? me : D.birlik.find(u => u.takim === me?.takim && !u.olu) || me; if (!izle) return; const C = V.cam;
  if (durbun && izle === me && !me.olu) { // dürbün: kulenin tepesinden, nişan yönünde, yakınlaştırılmış
    const t = T(me), K = kule(me), a = me.g * RAD, f = [Math.sin(a), Math.cos(a)], r = [Math.cos(a), Math.sin(a)], hx = t.kuleP[0], hz = t.kuleP[2];
    C.x = me.x + f[0] * hx + r[0] * hz; C.z = me.z - f[1] * hx + r[1] * hz; C.y = zem(me).y + t.kuleP[1] + (K ? K.hi[1] : 1) + .35; C.d = .05; const tk = D.tepme ? D.zaman - D.tepme : 9; C.pitch = dPitch - (tk < 1.2 ? SALINIM(tk) * .035 : 0); C.y += tk < 1.2 ? SALINIM(tk) * .12 : 0; C.zoom = dZoom;
    const dy = ((-nisanYon * RAD - C.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; C.yaw += dy * (1 - Math.exp(-dt * 18)); return;
  }
  const k = 1 - Math.exp(-dt * 5), ist = -(izle === me ? kamGovde ? me.g : nisanYon : izle.g + izle.k) * RAD, dy = ((ist - C.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; C.yaw += dy * (1 - Math.exp(-dt * (izle === me && !kamGovde ? 12 : 3)));
  if (C.zoom && C.zoom !== 1) { C.zoom = 1; C.d = mesafe; C.x = izle.x; C.z = izle.z; } C.zoom = 1;
  C.x += (izle.x - C.x) * k; C.z += (izle.z - C.z) * k; const zy = zem(izle).y + 2.2; C.y = Number.isFinite(C.y) ? C.y + (zy - C.y) * k : zy; C.d += (mesafe - C.d) * k; C.pitch += (pitch - C.pitch) * k;
  { const tk = D.tepme ? D.zaman - D.tepme : 9; if (izle === me && tk < 1) { C.d += GERI(tk) * 1.6; C.pitch -= SALINIM(tk) * .012; C.x += (Math.random() - .5) * GERI(tk) * .5; C.z += (Math.random() - .5) * GERI(tk) * .5; } }
  if (D.sars > 0) { D.sars -= dt; C.x += (Math.random() - .5) * D.sars * .6; C.z += (Math.random() - .5) * D.sars * .6; }
}
let once = 0, dur = false;
/* Döngü: bir karede hata çıksa da oyun durmaz; hata bir kez haber olarak gösterilir. */
let hataSay = 0; function adim(t) { try { adimIc(t); } catch (e) { if (hataSay++ < 3) { console.error(e); haber('Bir hata oldu: ' + (e && e.message || e), '#ff6a55'); } } requestAnimationFrame(adim); }
function adimIc(t) {
  const dt = Math.min(.05, (t - once) / 1000 || 0); once = t; boyut(); const dikey = dokun && innerHeight > innerWidth && document.body.dataset.ekran === 'oyun'; document.body.classList.toggle('dikey', dikey);
  if (D && !dur && !(dikey && !D.cevrim)) {
    D.zaman += dt; D.isaret = Math.max(0, D.isaret - dt); sisTik(); gorusTik(); for (const u of D.birlik) if (sahibim(u)) yayTik(u, dt);
    { const k = karanlik(), e = k > .5 ? 1 : 0; if (e !== D.geceEvre) { D.geceEvre = e; haber(e ? 'Hava karardı. Görüş kısaldı, periskopta N ile termale geç' : 'Gün ağarıyor', e ? '#9fc9ff' : '#dcf25c'); } }
    for (const u of D.birlik) usTik(u, dt); topcuTik(); sandikTik(dt);
    for (const u of D.birlik) if (u.nitro > D.zaman && !u.olu && Math.abs(u.hiz) > 2 && Math.random() < .5) { const a = u.g * RAD, L = T(u).L * .5; efekt('nitro', [u.x - Math.sin(a) * L, zem(u).y + 1, u.z + Math.cos(a) * L], 1); }
    for (const u of D.birlik) if (u.yangin > D.zaman && !u.olu && sahibim(u)) { u.gc -= 5 * dt; durumla(u); if (u.gc <= 0) oldur(u, u.sonVuran); } // yangın canı yer
    D.tutunZ = (D.tutunZ || 0) - dt; if (D.tutunZ <= 0) { D.tutunZ = .16; for (const u of D.birlik) { if (!hazir(u)) continue; const olu = u.olu && D.zaman - u.oluT < 9, f = Math.min(oran(u, 'g'), oran(u, 'k')); const yan = u.yangin > D.zaman || (u.bayrak & 4); if (u.olu && !olu || !olu && !u.gd && !u.kd && !yan && !u.motor && !(u.bayrak & 2)) continue; const y = zem(u).y + T(u).H * .9, r = () => (Math.random() - .5) * 1.6;
      efekt('tutun', [u.x + r(), y, u.z + r()], olu ? 4.5 : 3, { koyu: olu || f < .3 }); if (olu || f < .2 || yan) efekt('alev', [u.x + r(), y - .4, u.z + r()], olu ? 3 : 2); } }
    for (const u of D.birlik) { const d0 = u.dolum; u.dolum -= dt; if (d0 > 0 && u.dolum <= 0 && u.id === D.benId && !u.olu) ses('dolum'); if (u.olu && sahibim(u) && MODLAR[D.mod].canlan && !(u.bot && D.mod === 'dalga') && !D.bitti && D.zaman - u.oluT > MODLAR[D.mod].canlan) canlandir(u); }
    benimki(dt); if (D.kurucu) for (const u of D.birlik) if (u.bot) { u.bot.tmBas = false; yapay(u, dt); taramaTik(u, dt, u.bot.tmBas); } agYumusat(dt); mermiler(dt); if (D.kurucu && !D.bitti) MODLAR[D.mod].tik(dt); agTik();
    if (D.mod === 'dalga' && D.kurucu) D.birlik = D.birlik.filter(u => !(u.takim === 1 && u.olu && D.zaman - u.oluT > 10));
  }
  if (D) {
    kamera(dt); const L = []; const me_ = ben(); for (const u of D.birlik) if (!(u.olu && D.zaman - u.oluT > 9) && !(durbun && u.id === D.benId) && !(me_ && !u.olu && u.takim !== me_.takim && !benGorur(me_, u))) parcalar(u, L, TAKIM[u.takim].renk); for (const e of D.engel) { const n0 = L.length; parcalar(e, L, [-1, 0, 0]); for (let i = n0; i < L.length; i++) L[i].soguk = 1; }
    for (const [t, son_] of [[me_?.takim ?? 0, D.iha], [1 - (me_?.takim ?? 0), D.ihaK?.[1 - (me_?.takim ?? 0)]]]) if (son_ > D.zaman && TUR.CGF_IHA) { const a = D.zaman * .45 + t * 3, cx_ = me_ ? me_.x + Math.sin(nisanYon * RAD) * 60 : 0, cz_ = me_ ? me_.z - Math.cos(nisanYon * RAD) * 60 : 0, x = cx_ + Math.cos(a) * 55, z = cz_ + Math.sin(a) * 55; parcalar({ id: 'iha' + t, t: 'CGF_IHA', x, z, g: N(Math.atan2(-Math.sin(a), -Math.cos(a)) / RAD), k: 0, gd: 0, kd: 0, irtifa: 24 }, L, TAKIM[t].renk); }
    const B = D.bolge; $('gece').style.opacity = termal ? 0 : (karanlik() * .8).toFixed(3); V.ciz(L, { termal, T: D.zaman, kiyi: -1e5, opak: .6, opakI: .1, dpr: V.dpr, secim: B && (HRT ? [B.x, B.z, B.r, yer(B.x, B.z)] : [B.x, B.z, B.r]), secimRenk: B && B.sahip >= 0 ? (B.sahip ? [1, .42, .33] : [.36, .61, 1]) : [.97, 1, .8] });
    katman(); hud();
  }
}
function boyut() { const vv = window.visualViewport, W_ = Math.round(vv?.width || innerWidth), H_ = Math.round(vv?.height || innerHeight), r = Math.min(devicePixelRatio || 1, Math.min(W_, H_) < 560 ? 1.5 : 2), w = Math.round(W_ * r), h = Math.round(H_ * r); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } V.cw = W_; V.ch = H_; V.dpr = r; V.cam.gor = dokun && H_ < 520 && W_ > H_ ? .44 : .36; } // yatay telefonda dikey görüş açısı geniş: ekran basık görünmesin
/* Telefonda oyun yatay oynanır: oyuna girerken tam ekran açılıp ekran yataya kilitlenir (destekleyen tarayıcılarda); dikeyde çevirme uyarısı çıkar ve tek kişilik oyun bekler. */
function yataya() { if (!dokun) return; try { const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen; const k = () => screen.orientation?.lock?.('landscape').catch(() => {}); if (f && !document.fullscreenElement) Promise.resolve(f.call(d, { navigationUI: 'hide' })).then(k, k).catch(() => {}); else k(); } catch {} }
addEventListener('resize', boyut);

/* ---- menüler ---- */
function ekran(ad) { if (ad !== 'oyun') { fareBirak(); if (D) durbunAc(false); } for (const e of ['giris', 'lobi', 'oyun', 'son', 'durak']) $(e).hidden = e !== ad && !(ad === 'durak' && e === 'oyun') && !(ad === 'son' && e === 'oyun'); document.body.dataset.ekran = ad; }
function durdur() { if (!D || D.bitti) return; if ($('durak').hidden) { ekran('durak'); if (!D.cevrim) dur = true; } else { ekran('oyun'); dur = false; } }
function odul(bitti) { // maçta kazanılan tunç ve deneyim; yüklenip kullanılmayan kitler envantere döner
  if (!D || D.odendi) return null; D.odendi = true; const i = D.ist, me = ben(), k = D.bitti?.kazanan, kazan = bitti && D.mod !== 'dalga' && me && k === me.takim, c = D.cevrim ? 1 : ZOR[D.zor].odul;
  const L = [['Vurulan tank', i.oldur, 120, 100], ['İsabet', i.isabet, 15, 10]]; if (D.mod === 'nokta') L.push(['Nokta alma', i.nokta, 80, 60]); if (D.mod === 'dalga') L.push(['Ulaşılan dalga', D.dalga, 40, 30]); if (kazan) L.push(['Kazanma', 1, 250, 200]); if (bitti) L.push(['Maçı bitirme', 1, 60, 50]);
  let pa = 0, xp = 0; const satir = L.filter(x => x[1] > 0).map(([a, n, p, x]) => { const pp = Math.round(n * p * c), xx = Math.round(n * x * c); pa += pp; xp += xx; return [a, n, pp, xx]; });
  const mad = madalyalar(bitti, kazan); for (const m of mad) { const pp = 60, xx = 40; pa += pp; xp += xx; satir.push(['Madalya: ' + m, 1, pp, xx]); PR.mad[m] = (PR.mad[m] || 0) + 1; }
  const gv = gorevIlerle(i, { kazan, madalya: mad.length, bitti }); for (const g of gv) { pa += g.odul; xp += g.odul / 2; satir.push(['Görev tamam: ' + g.ad, 1, g.odul, g.odul / 2]); }
  const eski = seviye(PR.xp); PR.para += pa; PR.xp += xp; PR.kit += D.kit; D.kit = 0; PR.kum += D.kum || 0; D.kum = 0; kaydetPR(); return { satir, pa, xp, eski, yeni: seviye(PR.xp), c, mad };
}
/* Maç sonu madalyaları: her biri +60 tunç, +40 deneyim. */
const MADALYA = { 'Keskin nişancı': '6+ atışın en az %75’i isabet', 'Hayalet': 'Görülmeden 3 isabet', 'Gözcü': '4 düşmanı ilk sen gör', 'Kaya gibi': 'Zırhından 120+ hasar sektir', 'Yıldırım': '10 saniyede 2 tank imha', 'Ölümsüz': 'Hiç ölmeden en az 2 tank imha' };
function madalyalar(bitti, kazan) { const i = D.ist, L = []; if (i.atis >= 6 && i.isabet / i.atis >= .75) L.push('Keskin nişancı'); if (i.gizli >= 3) L.push('Hayalet'); if (i.gordu >= 4) L.push('Gözcü'); if (i.engel >= 120) L.push('Kaya gibi'); if (i.seri) L.push('Yıldırım'); if (bitti && !i.olum && i.oldur >= 2) L.push('Ölümsüz'); return L; }
/* Günlük görevler: her gün 3 görev; maçlar boyunca birikir, bitince tunç ve deneyim verir. */
const GOREV = { imha: [[3, 5], n => `${n} düşman tankı imha et`, i => i.oldur, 300], hasar: [[500, 900], n => `${n} hasar ver`, i => i.hasar, 250], isabet: [[12, 20], n => `${n} isabet yap`, i => i.isabet, 200],
  gizli: [[3, 6], n => `Görülmeden ${n} isabet yap`, i => i.gizli, 300], gordu: [[4, 8], n => `${n} düşmanı ilk sen gör`, i => i.gordu, 250], kazan: [[1, 2], n => `${n} maç kazan`, (i, o) => o.kazan ? 1 : 0, 350],
  engel: [[150, 300], n => `Zırhınla ${n} hasar sektir`, i => i.engel, 250], madalya: [[2, 3], n => `${n} madalya kazan`, (i, o) => o.madalya, 300], bitir: [[3, 3], n => `${n} maçı sonuna kadar oyna`, (i, o) => o.bitti ? 1 : 0, 150] };
const bugun = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function gorevler() { const g = bugun(); if (PR.gorev?.gun !== g || !Array.isArray(PR.gorev.L)) { let h = 0; for (const c of g) h = (h * 31 + c.charCodeAt(0)) >>> 0; const K = Object.keys(GOREV), L = []; while (L.length < 3) { h = (h * 1103515245 + 12345) >>> 0; const k = K[h % K.length]; if (!L.some(x => x.id === k)) { const [a, b] = GOREV[k][0]; L.push({ id: k, h: a + (h >>> 8) % (b - a + 1), v: 0, ok: 0 }); } } PR.gorev = { gun: g, L }; kaydetPR(); } return PR.gorev.L.filter(x => GOREV[x.id]); }
function gorevIlerle(i, o) { const bit = []; for (const g of gorevler()) { if (g.ok) continue; g.v = Math.min(g.h, g.v + (+GOREV[g.id][2](i, o) || 0)); if (g.v >= g.h) { g.ok = 1; bit.push({ ad: GOREV[g.id][1](g.h), odul: GOREV[g.id][3] }); } } return bit; }
function gorevCiz() { const L = gorevler(); $('gorevL').replaceChildren(...L.map(g => { const e = document.createElement('li'), a = document.createElement('span'), b = document.createElement('i'), c = document.createElement('small'); a.textContent = GOREV[g.id][1](g.h); b.style.setProperty('--o', g.v / g.h); c.textContent = g.ok ? 'Tamam' : `${Math.round(g.v)} / ${g.h} · +${GOREV[g.id][3]} tunç`; e.dataset.ok = g.ok; e.append(a, b, c); return e; })); }
function son(neden) {
  const u = ben(), k = D.bitti.kazanan, kazan = D.mod === 'dalga' ? null : k === -1 ? null : u ? k === u.takim : k === 0, o = odul(!neden);
  $('sB').textContent = neden ? 'Maç bitti' : D.mod === 'dalga' ? `Dalga ${D.dalga}'e kadar dayandın` : k === -1 ? 'Berabere' : kazan ? 'Kazandın' : 'Kaybettin';
  skorCiz();
  $('sA').textContent = (neden || (D.mod === 'dalga' ? `Takım puanı ${D.puan[0]}.` : `Skor: Mavi ${D.puan[0]}, Kırmızı ${D.puan[1]}.`)) + ` Vurduğun tank ${D.ist.oldur}, vurulduğun ${D.ist.olum}.`;
  if (o) { $('sOdul').replaceChildren(...o.satir.map(([a, n, p, x]) => { const e = document.createElement('li'), s1 = document.createElement('span'), s2 = document.createElement('b'); s1.textContent = n > 1 ? `${a} × ${n}` : a; s2.textContent = `+${para(p)} tunç · +${x} deneyim`; e.append(s1, s2); return e; }));
    $('sTop').textContent = `Toplam +${para(o.pa)} tunç, +${o.xp} deneyim${o.c !== 1 ? ` (zorluk çarpanı ×${o.c})` : ''}`; const yeni = TANKLAR().filter(t => KADEME[kademe(t)].sv > o.eski && KADEME[kademe(t)].sv <= o.yeni).map(t => TUR[t].ad);
    $('sSv').hidden = o.yeni === o.eski; $('sSv').textContent = `Seviye ${o.yeni}'e çıktın!` + (yeni.length ? ` Satın alınabilir yeni tanklar: ${yeni.join(', ')}.` : ''); }
  $('son').dataset.s = kazan === true ? 'k' : kazan === false ? 'y' : ''; setTimeout(() => ekran('son'), 1200); $('sYeni').hidden = D.cevrim && !D.kurucu;
}
$('sPay').onclick = async () => { const y = skorYazi(); try { if (navigator.share && dokun) await navigator.share({ title: 'Maç sonucu', text: y }); else { await navigator.clipboard.writeText(y); $('sPay').textContent = 'Kopyalandı'; setTimeout(() => $('sPay').textContent = 'Skoru paylaş', 2000); } } catch { } };
$('sYeni').onclick = () => { if (D && !D.odendi) odul(false); if (D?.cevrim) { const a = lobi.ayar; D = null; ekran('lobi'); lobiCiz(); if (lobi.ben && herkesHazir(lobi.liste || [])) basla(a); } else tekBasina(); };
$('sMenu').onclick = $('dCik').onclick = () => { if (D && !D.odendi) odul(false); if (Ag.oda) { Ag.ayril(); history.replaceState(null, '', location.pathname + (P.get('k') ? '?k=' + P.get('k') : '')); } D = null; dur = false; lobi = { oyuncular: new Map() }; ekran('giris'); girisCiz(); };
$('dDevam').onclick = durdur; $('bDur').onclick = durdur;
$('bSes').onclick = () => { A.ses = A.ses ? 0 : 1; sakla(); sesCiz(); }; const sesCiz = () => { $('bSes').setAttribute('aria-pressed', !!A.ses); $('bSes').setAttribute('aria-label', A.ses ? 'Sesi kapat' : 'Sesi aç'); $('bSes').classList.toggle('kis', !A.ses); };

let secT = null; // garajda incelenen tank
function profilCiz() { const sv = seviye(PR.xp), a = SEVIYE[sv - 1], b = SEVIYE[sv] ?? a; $('pSv').textContent = `Seviye ${sv}`; $('pXp').style.width = (b > a ? Math.min(100, (PR.xp - a) / (b - a) * 100) : 100) + '%'; $('pXpY').textContent = b > a ? `${PR.xp - a} / ${b - a} deneyim` : 'En üst seviye'; $('pPara').textContent = para(PR.para) + ' tunç'; }
function garajCiz() {
  profilCiz(); const K = Object.keys(TUR), sat = Math.ceil(K.length / 17), sv = seviye(PR.xp); secT = secT && TUR[secT] ? secT : A.tank;
  $('tanklar').innerHTML = KADEME.map((kd, i) => `<h3>${i + 1}. kademe <small>${kd.sv > sv ? `Seviye ${kd.sv}'de açılır` : ''}</small></h3>` + Object.keys(kd.tank).filter(k => TUR[k]).map(k => { const j = K.indexOf(k), var_ = PR.sahip.includes(k), kilit = kd.sv > sv; return `<button data-t="${k}" aria-pressed="${k === secT}" class="${var_ ? 'var' : kilit ? 'kilit' : 'al'}"><i style="background-position:${(j % 17) / 16 * 100}% ${Math.floor(j / 17) / (sat - 1) * 100}%"></i>${TUR[k].ad.replace(/&/g, '&amp;').replace(/</g, '&lt;')}<small>${k === A.tank ? 'Seçili' : var_ ? 'Senin' : kilit ? `Seviye ${kd.sv}` : para(kd.tank[k]) + ' tunç'}</small></button>`; }).join('')).join('');
  const t = secT, kd = KADEME[kademe(t)], var_ = PR.sahip.includes(t), g = gel(t), oz = ozellik(t, var_ ? g : {}), m = ozellik('CGF_ALTAY', { zirh: 5, top: 5, motor: 5, dolum: 5 });
  $('gAd').textContent = TUR[t].ad; $('gKd').textContent = `${kademe(t) + 1}. kademe`;
  $('gDeger').innerHTML = [['Dayanıklılık', oz.can, m.can, `${oz.can} gövde, ${oz.kcan} kule`], ['Hasar', oz.hasar, m.hasar, `${oz.hasar} / atış`], ['Hız', oz.hiz, m.hiz, `${(oz.hiz * 3.6).toFixed(0)} km/sa`], ['Atış hızı', 1 / oz.dolum, 1 / m.dolum, `${oz.dolum.toFixed(1)} sn dolum`]].map(([a, v, mx, y]) => `<div><span>${a}</span><i><b style="width:${Math.min(100, v / mx * 100)}%"></b></i><small>${y}</small></div>`).join('');
  const al = $('gAl'); al.hidden = var_; if (!var_) { al.disabled = kd.sv > sv || PR.para < kd.tank[t]; al.textContent = kd.sv > sv ? `Seviye ${kd.sv} gerekir` : PR.para < kd.tank[t] ? `${para(kd.tank[t])} tunç gerekir` : `Satın al: ${para(kd.tank[t])} tunç`; }
  $('gSec').hidden = !var_ || t === A.tank;
  $('gParca').hidden = !var_; $('gParca').innerHTML = var_ ? Object.entries(PARCA).map(([k, [a, b]]) => { const n = g[k], f = parcaFiyat(t, n); return `<div><span><b>${a}</b><small>${b}</small></span><span class="pip">${Array.from({ length: PMAX }, (_, i) => `<i class="${i < n ? 'v' : ''}"></i>`).join('')}</span><button data-p="${k}" ${n >= PMAX || PR.para < f ? 'disabled' : ''}>${n >= PMAX ? 'En üst' : para(f) + ' tunç'}</button></div>`; }).join('') : '';
  gorevCiz(); $('kumV').textContent = `Envanterde ${PR.kum} kumulatif mermi`; $('bKumAl').disabled = PR.para < 100; for (const b of $('kumY').children) b.setAttribute('aria-pressed', +b.dataset.v === PR.kumYuk); $('kitV').textContent = `Envanterde ${PR.kit} kit`; $('bKitAl').disabled = PR.para < KIT; for (const b of $('kitY').children) b.setAttribute('aria-pressed', +b.dataset.v === PR.yuk);
  $('bTek').disabled = !PR.sahip.includes(A.tank); $('bOyna').hidden = false; $('bOyna').textContent = `Oyna: ${TUR[A.tank].ad}`;
}
$('bOyna').onclick = () => $('bTek').click();
function girisCiz() {
  garajCiz();
  for (const [g, v] of [['modlar', A.mod], ['zorluk', A.zor], ['sureS', String(A.sure)]]) for (const b of $(g).children) b.setAttribute('aria-pressed', b.dataset.v === v); $('modB').textContent = MOD[A.mod].bilgi;
  $('ad').value = A.ad; $('sahaD').textContent = HRT ? `Harita: ${P.get('k')}` : 'Düz saha'; $('kIn').value = P.get('k') || ''; for (const b of $('saha').children) b.setAttribute('aria-pressed', b.dataset.v === (HRT ? 'h' : 'd')); $('kAlan').hidden = !HRT && !kAc;
}
$('gAl').onclick = () => { const t = secT, f = fiyat(t); if (PR.sahip.includes(t) || KADEME[kademe(t)].sv > seviye(PR.xp) || PR.para < f) return; PR.para -= f; PR.sahip.push(t); A.tank = t; sakla(); kaydetPR(); ses('tik'); yukle(t).catch(() => {}); garajCiz(); };
$('gSec').onclick = () => { A.tank = secT; sakla(); garajCiz(); };
$('gParca').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; const t = secT, g = gel(t), k = b.dataset.p, f = parcaFiyat(t, g[k]); if (g[k] >= PMAX || PR.para < f) return; PR.para -= f; g[k]++; kaydetPR(); ses('tik'); garajCiz(); };
$('bKumAl').onclick = () => { if (PR.para < 100) return; PR.para -= 100; PR.kum += 5; kaydetPR(); ses('tik'); garajCiz(); };
$('kumY').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { PR.kumYuk = +b.dataset.v; kaydetPR(); garajCiz(); } };
$('bKitAl').onclick = () => { if (PR.para < KIT) return; PR.para -= KIT; PR.kit++; kaydetPR(); ses('tik'); garajCiz(); };
$('kitY').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { PR.yuk = +b.dataset.v; kaydetPR(); garajCiz(); } };
$('sureS').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { A.sure = +b.dataset.v; sakla(); girisCiz(); if (lobi.ben) { lobi.ayar.sure = A.sure; lobiYay(); lobiCiz(); } } };
let kAc = false, odaZ = 0;
$('tanklar').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; secT = b.dataset.t; if (PR.sahip.includes(secT)) { A.tank = secT; sakla(); } yukle(secT).catch(() => {}); garajCiz(); $('tanklar').querySelector(`[data-t="${CSS.escape(secT)}"]`)?.focus(); };
$('modlar').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { A.mod = b.dataset.v; sakla(); girisCiz(); if (lobi.ben) { lobi.ayar.mod = A.mod; lobi.oyuncular.forEach(o => o.takim = undefined); lobiYay(); lobiCiz(); } } };
$('zorluk').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { A.zor = b.dataset.v; sakla(); girisCiz(); } };
$('saha').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; if (b.dataset.v === 'd') { if (HRT) location.search = ''; } else { kAc = true; girisCiz(); $('kIn').focus(); } };
$('kF').onsubmit = e => { e.preventDefault(); const k = HARITA.coz($('kIn').value); $('kH').hidden = !!k; if (!k) { $('kH').textContent = /goo\.gl/.test($('kIn').value) ? "Kısa bağlantının içinde koordinat yok. Google Haritalar'da yere uzun bas, çıkan koordinatı kopyala." : 'Koordinat anlaşılamadı. Örnek: 39.925018, 32.836956'; return; } location.search = '?k=' + k.map(x => +x.toFixed(6)).join(','); };
$('ad').oninput = e => { A.ad = e.target.value.trim().slice(0, 18); sakla(); };
$('bTek').onclick = () => { yataya(); Ag.oda = ''; tekBasina(); };
$('bKur').onclick = () => { const k = Array.from(crypto.getRandomValues(new Uint8Array(4)), b => 'ABCDEFGHJKLMNPRSTUVYZ23456789'[b % 29]).join(''); odaGir(k, true); };
$('jF').onsubmit = e => { e.preventDefault(); const k = $('kod').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); if (k.length < 4) { $('kod').focus(); return; } odaGir(k, false); };
async function odaGir(kod, kurucu) {
  lobi = { oyuncular: new Map(), ben: kurucu, kurucu: kurucu ? null : '', hazir: false, ayar: kurucu ? { mod: A.mod, zor: A.zor, sure: A.sure, k: P.get('k') || '' } : null }; ekran('lobi'); $('lKod').textContent = kod; lobiCiz();
  const q = new URLSearchParams(location.search); q.set('oda', kod); if (kurucu) q.set('kur', '1'); else q.delete('kur'); history.replaceState(null, '', '?' + q);
  try { await Ag.katil(kod); } catch { $('lDurum').textContent = 'Bağlantı açılamadı. Sayfayı yenile.'; return; } if (kurucu) { lobi.kurucu = Ag.id; lobi.oyuncular.set(Ag.id, benKayit()); lobiYay(); }
  benYay(); lobiCiz(); clearInterval(odaZ); odaZ = setInterval(() => { if (lobi.ben && !D) lobiYay(); else if (!D) benYay(); }, 2000);
}
function lobiCiz() {
  if ($('lobi').hidden) return; const L = lobi.liste || [...lobi.oyuncular.values()], k = Ag.acik?.() || 0, h = 'birlik-sahasi'; $('lKur').hidden = !lobi.ben; $('lBekle').hidden = lobi.ben;
  const hz = L.filter(o => o.adVar && o.hazir).length; $('lDurum').textContent = !Ag.id ? 'Bağlanıyor' : k ? (L.length > 1 ? `${L.length} oyuncu odada · ${hz}/${L.length} hazır` : 'Arkadaşın bekleniyor. Kodu ya da bağlantıyı paylaş.') : 'Rölelere bağlanılıyor';
  if (document.activeElement !== $('lAd')) $('lAd').value = A.ad || ''; $('bHazir').disabled = !A.ad; $('bHazir').setAttribute('aria-pressed', !!(lobi.hazir && A.ad)); $('bHazir').textContent = lobi.hazir && A.ad ? 'Hazırım ✓' : 'Hazırım';
  $('lHazirB').textContent = !A.ad ? 'Önce adını yaz, sonra Hazırım\'a bas.' : herkesHazir(L) ? 'Herkes hazır.' : 'Maç, odadaki herkes adını yazıp hazır olunca başlatılabilir.';
  $('lListe').replaceChildren(...L.map(o => { const e = document.createElement('li'), d = document.createElement('i'), a = document.createElement('span'), s = document.createElement('small'); d.style.background = TAKIM[o.takim ?? 0].css; a.textContent = (o.ad || 'Oyuncu') + (o.id === Ag.id ? ' (sen)' : ''); const dr = document.createElement('b'); dr.textContent = !o.adVar ? 'Ad bekleniyor' : o.hazir ? 'Hazır' : 'Hazır değil'; s.append(dr, (TUR[o.tank]?.ad ? ' · ' + TUR[o.tank].ad : '') + (o.id !== Ag.id && Ag.es.has(o.id) ? Ag.dogrudanMi(o.id) ? ' · doğrudan' : ' · röle üzerinden' : '')); e.className = o.adVar && o.hazir ? 'hazir' : ''; e.append(d, a, s);
    if (lobi.ben && lobi.ayar?.mod !== 'dalga') { const tb = document.createElement('button'); tb.className = 'takimB'; tb.dataset.id = o.id; const t = TAKIM[o.takim ?? 0]; tb.textContent = t.ad; tb.style.background = t.css; tb.setAttribute('aria-label', `${o.ad || 'Oyuncu'}: takım ${t.ad}, değiştirmek için bas`); e.append(tb); } // takımı odayı kuran belirler
    return e; }));
  $('lMod').textContent = lobi.ayar ? `${MOD[lobi.ayar.mod].ad} · ${(lobi.ayar.sure || 300) / 60} dk · ${lobi.ayar.k ? 'Harita ' + lobi.ayar.k : 'Düz saha'} · ${ZOR[lobi.ayar.zor || 'normal'].ad}` : 'Oda bilgisi bekleniyor'; $('bBasla').disabled = !lobi.ben || !herkesHazir(L); $('bBasla').title = herkesHazir(L) ? '' : 'Herkes adını yazıp hazır olmalı';
  for (const b of $('lModlar').children) b.setAttribute('aria-pressed', b.dataset.v === lobi.ayar?.mod);
}
$('lListe').onclick = e => { const b = e.target.closest('.takimB'); if (!b || !lobi.ben || lobi.ayar?.mod === 'dalga') return; const o = lobi.oyuncular.get(b.dataset.id); if (!o) return; o.takim = (o.takim ?? 0) ? 0 : 1; lobiYay(); lobiCiz(); };
$('lModlar').onclick = e => { const b = e.target.closest('[data-v]'); if (b && lobi.ben) { A.mod = lobi.ayar.mod = b.dataset.v; sakla(); lobi.oyuncular.forEach(o => o.takim = undefined); lobiYay(); lobiCiz(); } };
$('bKopya').onclick = async () => { const u = location.origin + location.pathname + '?' + new URLSearchParams({ ...(P.get('k') ? { k: P.get('k') } : {}), oda: $('lKod').textContent }); try { await navigator.clipboard.writeText(u); $('bKopya').textContent = 'Kopyalandı'; } catch { $('lLink').hidden = false; $('lLink').textContent = u; } setTimeout(() => $('bKopya').textContent = 'Bağlantıyı kopyala', 2000); };
$('bLobiCik').onclick = () => $('sMenu').click();
$('bBasla').onclick = () => { lobiYay(); if (herkesHazir(lobi.liste || [])) basla(lobi.ayar); else lobiCiz(); };
$('lAd').oninput = e => { const y = e.target.value.trim().slice(0, 18); if (y !== A.ad) { A.ad = y; lobi.hazir = false; sakla(); $('ad').value = A.ad; } benGuncel(); };
$('bHazir').onclick = () => { if (!A.ad) { $('lAd').focus(); return; } lobi.hazir = !lobi.hazir; benGuncel(); };
function basla(ayar) { yataya(); lobiYay(); const tohum0 = Date.now() | 0, o = lobi.liste.map(x => ({ id: x.id, sahip: x.id, ad: x.ad, t: x.tank, oz: x.oz, takim: ayar.mod === 'dalga' ? 0 : x.takim })); Ag.gonder({ t: 'basla', ayar, oyuncular: o, tohum: tohum0 }); kur(ayar, o, true, tohum0); }

/* ---- menüde klavye: oklar tank seçer, 1-3 mod, Enter oynar ---- */
function menuTus(e) {
  const T_ = [...$('tanklar').querySelectorAll('button')], i = T_.findIndex(b => b.dataset.t === secT), sut = Math.max(1, Math.round($('tanklar').clientWidth / (T_[0]?.offsetWidth + 6 || 120)));
  const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: sut, ArrowUp: -sut }[e.code];
  if (d && (e.target === document.body || e.target.closest?.('#tanklar'))) { e.preventDefault(); const b = T_[Math.max(0, Math.min(T_.length - 1, i + d))]; b.click(); return true; }
  if (/^Digit[1-3]$/.test(e.code)) { $('modlar').children[+e.code.slice(5) - 1].click(); return true; }
  if (e.code === 'Enter' && (e.target === document.body || e.target.closest?.('#tanklar'))) { e.preventDefault(); $('bTek').click(); return true; }
  return false;
}
/* ---- açılış ---- */
async function ac() {
  boyut(); try { const r = await fetch(YOL + 'manifest.json'); TUR = katalog(await r.json()); } catch { $('yukM').textContent = 'Model listesi okunamadı. Sayfayı yenile.'; $('yukP').hidden = true; return; }
  PR.sahip = PR.sahip.filter(t => TUR[t]); if (!PR.sahip.length) PR.sahip = ['M48A5T2']; if (!PR.sahip.includes(A.tank)) A.tank = PR.sahip[0];
  if (HRT) { const k = HARITA.coz(P.get('k') || ''); if (k) V.konum(k[0], k[1]); V.arazi().then(ok => !ok && haber('Arazi yüksekliği alınamadı, zemin düz', '#ff9e1a')); }
  girisCiz(); sesCiz(); try { if (localStorage.getItem('birlik-tuslar') === '0') $('tuslar').hidden = true; } catch {} $('yuk').hidden = true; yukle(A.tank).catch(() => {});
  if (P.get('oda')) { ekran('lobi'); odaGir(P.get('oda').toUpperCase(), P.get('kur') === '1'); } else ekran('giris');
  if (!HRT) { V.cam.x = 0; V.cam.z = 40; V.cam.d = 60; } requestAnimationFrame(adim);
}
window.__oyun = { gucKullan, seriEkle, GUC, sandikTik, mturSec, gorevler, madalyalar, MT, mt: () => mtur, termalAc, karanlik, BOLGE, sisCarp, sisAt, tepme, get nisanYonu() { return nisanYon; }, get PR() { return PR; }, tamir, garajCiz, get secili() { return secili; }, get nisanYon() { return nisanYon; }, get durbun() { return durbun; }, durbunAc, kuleCevir, bakCevir, get D() { return D; }, V, adim, Ag, tus, get TUR() { return TUR; }, tekBasina, A, ates: () => ateslemek = true, birak: () => ateslemek = false, nisan };
ac();
}

/* Cesium haritası kipi. Cizim sınıfıyla aynı arayüzü sunar, böylece saha.js iki kipte de değişmeden çalışır.
   Yerel düzlem: x doğu, y yukarı, z güney (metre). Başlangıç noktası verilen koordinattır. */
const HARITA = { UYDU: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', ARAZI: 'https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer' };
// "41.0082, 28.9784", "41,0082 28,9784", 41°00'29.5"N 28°58'42.2"E ya da Google Haritalar'ın uzun bağlantısı
HARITA.coz = m => {
  m = decodeURIComponent(String(m).trim().replace(/%(?![0-9a-f]{2})/gi, '')); let r;
  const tamam = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 85 && Math.abs(b) <= 180 ? [a, b] : null;
  if (/^https?:/i.test(m)) return (r = m.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || m.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || m.match(/[?&/](?:q|ll|query|destination|search)[=/](-?\d+\.\d+),\s*\+?(-?\d+\.\d+)/)) ? tamam(+r[1], +r[2]) : null;
  const d = [...m.matchAll(/(\d+(?:[.,]\d+)?)\s*°\s*(?:(\d+(?:[.,]\d+)?)\s*['′’]\s*)?(?:(\d+(?:[.,]\d+)?)\s*(?:"|″|”|'')\s*)?([NSKGEWDB])/gi)];
  if (d.length === 2) { const s = x => x ? +x.replace(',', '.') : 0, v = d.map(x => (s(x[1]) + s(x[2]) / 60 + s(x[3]) / 3600) * (/[SGWB]/i.test(x[4]) ? -1 : 1)); return tamam(v[0], v[1]); }
  r = m.match(/^\(?\s*(-?\d+\.\d+|-?\d+)\s*[,; ]\s*(-?\d+\.\d+|-?\d+)\s*\)?$/) || m.match(/^(-?\d+,\d+)\s*[,; ]\s*(-?\d+,\d+)$/); return r ? tamam(+r[1].replace(',', '.'), +r[2].replace(',', '.')) : null;
};

class CesiumCizim {
  constructor(cv) {
    this.cv = cv; this.cam = { x: 0, y: 0, z: 0, yaw: -.6, pitch: .62, d: 60 }; this.kay = [0, 0]; this.mod = {}; this.yuva = new Map(); this.url = new Map(); this.yb = new Map(); this.harita = true;
    const dar = Math.min(innerWidth, innerHeight) < 560, r = Math.min(devicePixelRatio || 1, 1.5);
    const v = this.v = new Cesium.Viewer('harita', { baseLayer: new Cesium.ImageryLayer(new Cesium.UrlTemplateImageryProvider({ url: HARITA.UYDU, maximumLevel: 18 })), terrainProvider: new Cesium.EllipsoidTerrainProvider(), creditContainer: 'kaynak', useDefaultRenderLoop: false, animation: false, timeline: false, baseLayerPicker: false, geocoder: false, homeButton: false, sceneModePicker: false, navigationHelpButton: false, infoBox: false, selectionIndicator: false, fullscreenButton: false, shadows: !dar });
    v.useBrowserRecommendedResolution = false; v.resolutionScale = r / (devicePixelRatio || 1);
    { const k = document.createElement('span'); k.textContent = ' Uydu ve arazi: Esri, Maxar, Earthstar Geographics'; k.style.display = 'block'; document.getElementById('kaynak').append(k); }
    const s = v.scene; s.screenSpaceCameraController.enableInputs = false; s.screenSpaceCameraController.enableCollisionDetection = false; s.globe.depthTestAgainstTerrain = true; s.globe.maximumScreenSpaceError = dar ? 2 : 1.6; s.highDynamicRange = false;
    s.shadowMap.maximumDistance = 350; s.shadowMap.size = 2048; s.shadowMap.darkness = .45; s.fog.enabled = true; s.light = new Cesium.DirectionalLight({ direction: new Cesium.Cartesian3(1, 0, 0), intensity: 3.8 });
    this.halka = { no: 'halka', u: () => this.adres('halka', halkaGlb) };
  }
  async arazi() { try { this.v.terrainProvider = await Cesium.ArcGISTiledElevationTerrainProvider.fromUrl(HARITA.ARAZI); return true; } catch { return false; } }
  konum(en, boy) {
    const C = Cesium, p = C.Cartesian3.fromDegrees(boy, en, 0), e = C.Transforms.eastNorthUpToFixedFrame(p); this.en = en; this.boy = boy;
    // sütunlar: doğu, yukarı, güney, konum
    this.F_ = new C.Matrix4(e[0], e[8], -e[4], e[12], e[1], e[9], -e[5], e[13], e[2], e[10], -e[6], e[14], 0, 0, 0, 1); this.Fi = C.Matrix4.inverseTransformation(this.F_, new C.Matrix4()); this.yb.clear();
    this.v.scene.light.direction = this.yonD([.5, -.78, .36]);
  }
  nokta(a) { return Cesium.Matrix4.multiplyByPoint(this.F_, new Cesium.Cartesian3(a[0], a[1], a[2]), new Cesium.Cartesian3()); }
  yonD(a) { return Cesium.Cartesian3.normalize(Cesium.Matrix4.multiplyByPointAsVector(this.F_, new Cesium.Cartesian3(a[0], a[1], a[2]), new Cesium.Cartesian3()), new Cesium.Cartesian3()); }
  koordinat(x, z) { const c = Cesium.Cartographic.fromCartesian(this.nokta([x, 0, z])); return [Cesium.Math.toDegrees(c.latitude), Cesium.Math.toDegrees(c.longitude)]; }
  yukseklik(x, z) { const c = Cesium.Cartographic.fromCartesian(this.nokta([x, 0, z])), h = this.v.scene.globe.getHeight(c); if (h !== undefined) this.son = h; return (h ?? this.son ?? 0) - c.height; }
  zemin(u, egim, L, W) { // birliğin altındaki arazi: yükseklik ve eğim; duran birlik için yarım saniyede bir tazelenir
    const k = this.yb.get(u.id), t = performance.now(); if (k && k.x === u.x && k.z === u.z && k.g === u.g && t - k.t < 500) return k;
    const n = { x: u.x, z: u.z, g: u.g, t, y: this.yukseklik(u.x, u.z), p: 0, r: 0 };
    if (egim) { const a = u.g * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), l = Math.max(1, L * .4), w = Math.max(.8, W * .4), H = (i, j) => this.yukseklik(u.x + s * l * i + c * w * j, u.z - c * l * i + s * w * j), o = H(1, 0), b = H(-1, 0), sg = H(0, 1), sl = H(0, -1); const sin = x => Math.max(-.6, Math.min(.6, x)); n.p = sin(Math.atan2(o - b, 2 * l)); n.r = sin(Math.atan2(sg - sl, 2 * w)); n.y = Math.max(n.y, (o + b) / 2, (sg + sl) / 2); }
    this.yb.set(u.id, n); return n;
  }
  kamera(W, H) {
    const C = this.cam, k = this.kay, p = C.pitch; this.kay = [0, 0];
    for (let i = 0; i < 24; i++) { Cizim.prototype.kamera.call(this, W, H); const d = k[1] * this.t * C.d; this.goz = this.goz.map((x, j) => x - this.U[j] * d); if (this.goz[1] > this.yukseklik(this.goz[0], this.goz[2]) + Math.min(1.5, C.d * .15) || C.pitch > 1.45) break; C.pitch += .05; }
    const d = k[1] * this.t * C.d, T = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, this.U[0] * d, this.U[1] * d, this.U[2] * d, 1]); this.VP = M4.carp(this.VP, T); C.pitch = p; this.kay = k;
  }
  /* ---- GLB parçaları: her düğüm ayrı bir model olur, böylece tek tek saydamlaştırılabilir ---- */
  ekle(ad, buf) {
    const d = new DataView(buf), n = d.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), bin = new Uint8Array(buf, 28 + n);
    this.mod[ad] = j.nodes.filter(x => x.mesh !== undefined).map((x, i) => {
      const q = { no: ad + '#' + i, ad: x.name, o: x.translation || [0, 0, 0] }, anahtar = JSON.stringify;
      q.lo = [9e9, 9e9, 9e9]; q.hi = [-9e9, -9e9, -9e9]; for (const p of j.meshes[x.mesh].primitives) { const c = j.accessors[p.attributes.POSITION]; for (let k = 0; k < 3; k++) { q.lo[k] = Math.min(q.lo[k], c.min[k]); q.hi[k] = Math.max(q.hi[k], c.max[k]); } }
      q.u = renk => this.adres(q.no + '|' + (renk[0] < 0 ? '' : renk), () => {
        const t = JSON.parse(anahtar(j)); t.scenes = [{ nodes: [0] }]; t.nodes = [{ mesh: 0 }]; t.meshes = [t.meshes[x.mesh]];
        for (const m of t.materials) { m.doubleSided = true; if (renk[0] >= 0 && /^boya2?$/.test(m.name)) m.pbrMetallicRoughness.baseColorFactor = [...renk.map(c => Math.pow(c, 2.2) * (m.name === 'boya' ? .78 : .5)), 1]; }
        return glbYaz(t, bin);
      });
      q.kenar = renk => this.adres(q.no + '|k' + renk, () => { const g = GLB.coz(buf)[i].kati; let lo = 9e9, hi = -9e9; for (const v of g.P) { lo = Math.min(lo, v); hi = Math.max(hi, v); } return cizgiGlb(GLB.kenarlar(g.P, g.KI || g.I, hi - lo), renk); });
      return q;
    });
  }
  adres(k, f) { if (!this.url.has(k)) this.url.set(k, URL.createObjectURL(new Blob([f()], { type: 'model/gltf-binary' }))); return this.url.get(k); }
  koy(k, imza, url, M, renk, oran) { // modeli yerine koyar; görünüm değişince yenisi hazır olana dek eskisi kalır
    let y = this.yuva.get(k); if (!y) this.yuva.set(k, y = {}); y.kare = this.kare; const W = Cesium.Matrix4.multiply(this.F_, Cesium.Matrix4.fromArray(Array.from(M)), new Cesium.Matrix4());
    if (y.imza !== imza) {
      y.imza = imza; if (y.yeni) { this.v.scene.primitives.remove(y.yeni); y.yeni = null; }
      Cesium.Model.fromGltfAsync({ url: url(), modelMatrix: W, upAxis: Cesium.Axis.Z, forwardAxis: Cesium.Axis.X, shadows: renk || k.startsWith('halka') ? Cesium.ShadowMode.DISABLED : Cesium.ShadowMode.ENABLED, color: renk, colorBlendMode: Cesium.ColorBlendMode.MIX, colorBlendAmount: oran ?? 0 }).then(m => { if (y.imza !== imza || this.yuva.get(k) !== y) { m.destroy(); return; } y.yeni = this.v.scene.primitives.add(m); this.is = true; }, e => { console.error(e); });
    }
    if (y.yeni?.ready) { if (y.m) this.v.scene.primitives.remove(y.m); y.m = y.yeni; y.yeni = null; }
    for (const m of [y.m, y.yeni]) if (m) m.modelMatrix = W; if (y.m && renk && y.m.color && !y.yeni) { y.m.color = renk; y.m.colorBlendAmount = oran; }
  }
  mesgul() { for (const y of this.yuva.values()) if (y.yeni || !y.m) return true; return !this.v.scene.globe.tilesLoaded; }
  ciz(parcalar, s) {
    const C = Cesium, v = this.v; this.kare = (this.kare || 0) + 1; if (this.olcu !== this.cw + 'x' + this.ch) { this.olcu = this.cw + 'x' + this.ch; v.resize(); } this.kamera(this.cw, this.ch);
    const K = v.camera; K.frustum.fov = 2 * Math.atan(this.a > 1 ? this.t * this.a : this.t); K.frustum.near = .3; K.setView({ destination: this.nokta(this.goz), orientation: { direction: this.yonD(this.F), up: this.yonD(this.U) } });
    for (const p of parcalar) {
      const k = p.id + '|' + p.ust + '|' + p.m.no;
      if (!p.durum) { if (s.termal) this.koy(k, 't' + (p.soguk ? 's' : 'h'), () => p.m.u([-1, 0, 0]), p.M, p.soguk ? new C.Color(.1, .1, .1, 1) : new C.Color(1, 1, .96, 1), p.soguk ? .75 : .85); else this.koy(k, 'd' + p.renk, () => p.m.u(p.renk), p.M); continue; }
      const al = p.durum === 3 ? 0 : Math.max(.02, p.durum === 2 ? s.opakI ?? .1 : s.opak ?? .6), kr = [.006, .007, .006, 1]; // hasarlı ve imha: kendi rengi, yalnız opaklık farklı, koyu çerçeve
      this.koy(k, 'b' + p.renk, () => p.m.u(p.renk), p.M, new C.Color(1, 1, 1, al), 0); this.koy(k + '|k', 'k', () => p.m.kenar(kr), p.M);
    }
    if (s.secim) { const [x, z, R, y = 0] = s.secim, M = M4.don('y', 0, x, y + .12 + R * .02, z); for (const i of [0, 1, 2, 8, 9, 10]) M[i] *= R; if (s.egim) M.set(M4.carp(s.egim, new Float32Array([R, 0, 0, 0, 0, 1, 0, 0, 0, 0, R, 0, 0, .12 + R * .02, 0, 1]))); this.koy('halka', 'h', this.halka.u, M); }
    for (const [k, y] of this.yuva) if (y.kare !== this.kare) { for (const m of [y.m, y.yeni]) if (m) v.scene.primitives.remove(m); this.yuva.delete(k); }
    v.render();
  }
}
for (const k of ['ekran', 'isin', 'yer']) CesiumCizim.prototype[k] = Cizim.prototype[k];

function glbYaz(j, bin) {
  let t = new TextEncoder().encode(JSON.stringify(j)); const p = (4 - t.length % 4) % 4, b = (4 - bin.length % 4) % 4, o = new Uint8Array(28 + t.length + p + bin.length + b), d = new DataView(o.buffer);
  [0x46546C67, 2, o.length, t.length + p, 0x4E4F534A].forEach((x, i) => d.setUint32(i * 4, x, true)); o.fill(32, 20 + t.length, 20 + t.length + p); o.set(t, 20); const q = 20 + t.length + p; d.setUint32(q, bin.length + b, true); d.setUint32(q + 4, 0x004E4942, true); o.set(bin, q + 8); return o;
}
function basitGlb(P, mode, renk, I) {
  const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
  const bin = new Uint8Array(P.byteLength + (I ? I.byteLength : 0)); bin.set(new Uint8Array(P.buffer, P.byteOffset, P.byteLength)); if (I) bin.set(new Uint8Array(I.buffer), P.byteLength);
  return glbYaz({ asset: { version: '2.0' }, extensionsUsed: ['KHR_materials_unlit'], scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 }, mode, material: 0, ...(I ? { indices: 1 } : {}) }] }], materials: [{ doubleSided: true, extensions: { KHR_materials_unlit: {} }, pbrMetallicRoughness: { baseColorFactor: renk } }],
    accessors: [{ bufferView: 0, componentType: 5126, count: P.length / 3, type: 'VEC3', min: lo, max: hi }, ...(I ? [{ bufferView: 1, componentType: 5123, count: I.length, type: 'SCALAR' }] : [])], bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: P.byteLength, target: 34962 }, ...(I ? [{ buffer: 0, byteOffset: P.byteLength, byteLength: I.byteLength, target: 34963 }] : [])], buffers: [{ byteLength: bin.length }] }, bin);
}
const cizgiGlb = (E, renk) => basitGlb(E.length ? E : new Float32Array(6), 1, renk);
function halkaGlb() { const n = 72, P = new Float32Array(n * 6), I = new Uint16Array(n * 6); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, j = (i + 1) % n; P.set([Math.cos(a), 0, Math.sin(a), Math.cos(a) * .955, 0, Math.sin(a) * .955], i * 6); I.set([i * 2, i * 2 + 1, j * 2, j * 2, i * 2 + 1, j * 2 + 1], i * 6); } return basitGlb(P, 4, [.93, 1, .6, 1], I); }

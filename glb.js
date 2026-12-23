/* Küçük GLB okuyucu (glTF 2.0 ikili). Her düğümü tek bir çizim parçasına indirger: malzeme renkleri köşe rengine,
   "boya" malzemeleri takım rengi maskesine (alfa) çevrilir, yarı saydam yüzeyler ayrı tutulur. */
const GLB = {
  coz(buf) {
    const d = new DataView(buf);
    if (d.getUint32(0, true) !== 0x46546C67) throw new Error('GLB dosyası değil');
    let o = 12, j, bin;
    while (o < d.byteLength) { const n = d.getUint32(o, true), t = d.getUint32(o + 4, true); if (t === 0x4E4F534A) j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, o + 8, n))); else if (t === 0x004E4942) bin = o + 8; o += 8 + n; }
    const T = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, K = { SCALAR: 1, VEC3: 3, VEC4: 4 };
    const al = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView]; return new T[a.componentType](buf, bin + (v.byteOffset || 0) + (a.byteOffset || 0), a.count * K[a.type]); };
    const srgb = x => Math.round(255 * Math.min(1, Math.pow(Math.max(0, x), 1 / 2.2)));
    return j.nodes.filter(n => n.mesh !== undefined).map(n => {
      const g = { ad: n.name, o: n.translation || [0, 0, 0], yaw: n.rotation ? 2 * Math.atan2(n.rotation[1], n.rotation[3]) : 0, lo: [9e9, 9e9, 9e9], hi: [-9e9, -9e9, -9e9] }, ps = j.meshes[n.mesh].primitives.map(p => ({ P: al(p.attributes.POSITION), N: al(p.attributes.NORMAL), I: al(p.indices), m: j.materials[p.material] || {} }));
      for (const [ad, sec] of [['kati', p => p.m.alphaMode !== 'BLEND'], ['saydam', p => p.m.alphaMode === 'BLEND']]) {
        const s = ps.filter(sec), nv = s.reduce((a, p) => a + p.P.length / 3, 0), ni = s.reduce((a, p) => a + p.I.length, 0); if (!ni) continue;
        const q = { P: new Float32Array(nv * 3), N: new Float32Array(nv * 3), C: new Uint8Array(nv * 4), I: new Uint32Array(ni) }, KI = []; let v = 0, i = 0;
        for (const p of s) {
          const c = p.m.pbrMetallicRoughness?.baseColorFactor || [.8, .8, .8, 1], r = [srgb(c[0]), srgb(c[1]), srgb(c[2]), ad === 'saydam' ? Math.round(c[3] * 255) : p.m.name === 'boya' ? 255 : p.m.name === 'boya2' ? 170 : 0];
          q.P.set(p.P, v * 3); q.N.set(p.N, v * 3); for (let k = 0; k < p.P.length / 3; k++) q.C.set(r, (v + k) * 4); for (let k = 0; k < p.I.length; k++) q.I[i + k] = p.I[k] + v; if (!/^desen/.test(p.m.name || '')) KI.push([i, i + p.I.length]); v += p.P.length / 3; i += p.I.length;
        }
        for (let k = 0; k < q.P.length; k++) { const x = k % 3; if (q.P[k] < g.lo[x]) g.lo[x] = q.P[k]; if (q.P[k] > g.hi[x]) g.hi[x] = q.P[k]; }
        if (KI.length && KI.reduce((a, [x, y]) => a + y - x, 0) < ni) { q.KI = new Uint32Array(KI.reduce((a, [x, y]) => a + y - x, 0)); let o = 0; for (const [x, y] of KI) { q.KI.set(q.I.subarray(x, y), o); o += y - x; } } // desen katmanları (kamuflaj lekeleri) çerçeveye girmez
        g[ad] = q;
      }
      return g;
    });
  },
  // "İçi boş" görünümün çizgileri: iki yüzün belirgin açı yaptığı ya da açıkta kalan kenarlar
  kenarlar(P, I, L, derece = 38) {
    const id = new Map(), w = new Uint32Array(P.length / 3), K = [], tol = 1 / Math.max(.0004, Math.min(.005, L * .0007)), kisa = Math.min(.09, L * .011);
    for (let i = 0; i < w.length; i++) { const q = Math.round(P[i * 3] * tol) + ',' + Math.round(P[i * 3 + 1] * tol) + ',' + Math.round(P[i * 3 + 2] * tol); let v = id.get(q); if (v === undefined) { v = K.length / 3; id.set(q, v); K.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); } w[i] = v; }
    const m = new Map(), n = K.length / 3, cos = Math.cos(derece * Math.PI / 180);
    for (let i = 0; i < I.length; i += 3) {
      const t = [w[I[i]], w[I[i + 1]], w[I[i + 2]]], [a, b, c] = t.map(x => x * 3);
      const ux = K[b] - K[a], uy = K[b + 1] - K[a + 1], uz = K[b + 2] - K[a + 2], vx = K[c] - K[a], vy = K[c + 1] - K[a + 1], vz = K[c + 2] - K[a + 2];
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z); if (l < 1e-10) continue; x /= l; y /= l; z /= l;
      for (let e = 0; e < 3; e++) { const p = t[e], q = t[(e + 1) % 3], k = p < q ? p * n + q : q * n + p, r = m.get(k); if (!r) m.set(k, [x, y, z, 0]); else if (r[0] * x + r[1] * y + r[2] * z < cos) r[3] = 1; else if (!r[3]) r[3] = -1; }
    }
    const E = [];
    for (const [k, r] of m) { if (r[3] < 0) continue; const a = Math.floor(k / n) * 3, b = (k % n) * 3; if (Math.hypot(K[a] - K[b], K[a + 1] - K[b + 1], K[a + 2] - K[b + 2]) < kisa) continue; E.push(K[a], K[a + 1], K[a + 2], K[b], K[b + 1], K[b + 2]); }
    return new Float32Array(E);
  }
};

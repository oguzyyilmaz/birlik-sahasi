/* Çevrimiçi katman. Sunucu yok: oyuncular oda koduyla herkese açık Nostr röleleri üzerinden birbirini bulur.
   Maç verisi tarayıcıdan tarayıcıya WebRTC ile gider; doğrudan bağlantı kurulamazsa röleler taşır.
   Röledeki her ileti oda kodundan türeyen anahtarla şifrelidir. */
const Ag = (() => {
  const ROLE = window.__ROLELER || ['wss://nos.lol', 'wss://relay.primal.net', 'wss://nostr.mom', 'wss://offchain.pub', 'wss://relay.snort.social'];
  const TUR = 25079, ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }, enc = new TextEncoder(), dec = new TextDecoder();
  let S, sk, anahtar, etiket, socks = [], seen = new Set(), sonRole = 0, selamZ = 0;
  const A = { id: '', oda: '', es: new Map(), on() {}, acik: () => socks.filter(s => s.up).length };
  const hex = b => S.etc.bytesToHex(b), un = h => S.etc.hexToBytes(h), sha = async b => new Uint8Array(await crypto.subtle.digest('SHA-256', b)), cat = (...a) => S.etc.concatBytes(...a), big = b => BigInt('0x' + hex(b)), b32 = n => un(n.toString(16).padStart(64, '0'));
  const tagH = async (t, ...m) => { const h = await sha(enc.encode(t)); return sha(cat(h, h, ...m)); };
  async function imza(msg) { // BIP-340
    const n = S.CURVE.n, G = S.Point.BASE || new S.Point(S.CURVE.Gx, S.CURVE.Gy, 1n), cift = d => { const p = G.multiply(d).toAffine(); return [p.y & 1n ? n - d : d, b32(p.x)]; };
    const [d, px] = cift(big(sk)), a = await tagH('BIP0340/aux', crypto.getRandomValues(new Uint8Array(32))), t = b32(d).map((v, i) => v ^ a[i]), [k, rx] = cift(big(await tagH('BIP0340/nonce', t, px, msg)) % n), e = big(await tagH('BIP0340/challenge', rx, px, msg)) % n;
    return hex(cat(rx, b32((k + e * d) % n)));
  }
  async function kapat(o) { const iv = crypto.getRandomValues(new Uint8Array(12)); return hex(iv) + hex(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, anahtar, enc.encode(JSON.stringify(o))))); }
  async function ac(s) { try { return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(s.slice(0, 24)) }, anahtar, un(s.slice(24))))); } catch { return null; } }
  async function role(o) { // röleye şifreli ileti
    if (!A.acik()) return; const c = Date.now() / 1000 | 0, tags = [['t', etiket]], content = await kapat(o), id = await sha(enc.encode(JSON.stringify([0, A.id, c, TUR, tags, content])));
    const e = { id: hex(id), pubkey: A.id, created_at: c, kind: TUR, tags, content, sig: await imza(id) }; seen.add(e.id); const m = JSON.stringify(['EVENT', e]); for (const s of socks) if (s.up) s.w.send(m);
  }
  function bagla(s) {
    let w; try { w = s.w = new WebSocket(s.u); } catch { return; }
    w.onopen = () => { s.up = true; s.dene = 0; w.send(JSON.stringify(['REQ', 'o', { kinds: [TUR], '#t': [etiket], since: (Date.now() / 1000 | 0) - 30 }])); selam(); A.on('role', A.acik()); };
    w.onmessage = async m => {
      let a; try { a = JSON.parse(m.data); } catch { return; } if (a[0] !== 'EVENT') return; const e = a[2];
      if (!e || seen.has(e.id) || e.pubkey === A.id || !/^[0-9a-f]{64}$/.test(e.pubkey) || String(e.content).length > 60000) return; seen.add(e.id); if (seen.size > 5000) seen.clear();
      const o = await ac(e.content); if (o && typeof o === 'object') gel(e.pubkey, o, true);
    };
    w.onclose = () => { s.up = false; s.dene = (s.dene || 0) + 1; A.on('role', A.acik()); if (A.oda) setTimeout(() => bagla(s), Math.min(30000, 1500 * 2 ** s.dene)); }; w.onerror = () => {};
  }
  function es(id) { let p = A.es.get(id); if (!p) { A.es.set(id, p = { id, son: Date.now(), k: {} }); A.on('es', id, true); } p.son = Date.now(); return p; }
  function kanal(p, c) { c.onopen = () => { p.k[c.label] = c; if (c.label === 'g') A.on('dogrudan', p.id, true); }; c.onclose = () => { delete p.k[c.label]; }; c.onmessage = m => { let o; try { o = JSON.parse(m.data); } catch { return; } gel(p.id, o, false); }; }
  function rtc(p, teklif) {
    const pc = p.pc = new RTCPeerConnection(ICE); pc.onicecandidate = e => e.candidate && role({ t: '_ice', a: p.id, c: e.candidate.toJSON() });
    pc.ondatachannel = e => kanal(p, e.channel); pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState) && p.pc === pc) { p.pc = null; p.k = {}; } };
    if (teklif) { kanal(p, pc.createDataChannel('g')); kanal(p, pc.createDataChannel('h', { ordered: false, maxRetransmits: 0 })); pc.createOffer().then(d => pc.setLocalDescription(d)).then(() => role({ t: '_sdp', a: p.id, d: pc.localDescription.toJSON() })).catch(() => {}); }
    return pc;
  }
  async function gel(kim, o, roleden) {
    if (o.a && o.a !== A.id) return; const p = es(kim);
    if (o.t === '_selam') { if (!p.pc && A.id < kim && window.RTCPeerConnection) try { rtc(p, true); } catch {} return; }
    if (o.t === '_sdp') { if (!window.RTCPeerConnection) return; try { if (o.d.type === 'offer') { if (p.pc) p.pc.close(); const pc = rtc(p, false); await pc.setRemoteDescription(o.d); await pc.setLocalDescription(await pc.createAnswer()); role({ t: '_sdp', a: kim, d: pc.localDescription.toJSON() }); } else if (p.pc) await p.pc.setRemoteDescription(o.d); } catch {} return; }
    if (o.t === '_ice') { try { await p.pc?.addIceCandidate(o.c); } catch {} return; }
    if (o.t === '_hep' && roleden) { for (const m of o.m) A.on('mesaj', kim, m); return; }
    A.on('mesaj', kim, o);
  }
  function selam() { role({ t: '_selam' }); selamZ = Date.now(); }
  // hizli: kaybolabilir sık ileti (konum). Doğrudan kanal yoksa rölelerden en çok 3 kez/sn gider.
  let bekleyen = [];
  A.gonder = (o, hizli) => {
    let eksik = false; for (const p of A.es.values()) { const c = p.k[hizli ? 'h' : 'g'] || p.k.g; if (c && c.readyState === 'open') { try { c.send(JSON.stringify(o)); } catch { eksik = true; } } else eksik = true; }
    if (!eksik) return; if (!hizli) return role(o); bekleyen = bekleyen.filter(x => x.t !== o.t || x.k !== o.k).concat(o);
  };
  A.dogrudanMi = id => !!A.es.get(id)?.k.g;
  setInterval(() => {
    if (!A.oda) return; const t = Date.now();
    if (bekleyen.length && t - sonRole > 330) { sonRole = t; const m = bekleyen; bekleyen = []; role({ t: '_hep', m }); }
    if (t - selamZ > 2500) selam();
    for (const [id, p] of A.es) if (t - p.son > 9000) { p.pc?.close(); A.es.delete(id); A.on('es', id, false); }
  }, 120);
  A.katil = async kod => {
    if (!S) S = await import('./secp256k1.js'); let k; try { k = sessionStorage.getItem('birlik-ag-anahtar'); } catch {} if (!/^[0-9a-f]{64}$/.test(k || '')) { k = hex(S.utils.randomPrivateKey()); try { sessionStorage.setItem('birlik-ag-anahtar', k); } catch {} }
    sk = un(k); A.id = hex(S.getPublicKey(sk, true)).slice(2); A.oda = kod; etiket = 'birlik-sahasi-' + kod;
    anahtar = await crypto.subtle.importKey('raw', await sha(enc.encode('birlik-sahasi:' + kod)), 'AES-GCM', false, ['encrypt', 'decrypt']);
    socks = ROLE.map(u => ({ u })); socks.forEach(bagla);
  };
  A.ayril = () => { A.oda = ''; for (const s of socks) { s.dene = 99; try { s.w?.close(); } catch {} } for (const p of A.es.values()) p.pc?.close(); A.es.clear(); socks = []; };
  return A;
})();

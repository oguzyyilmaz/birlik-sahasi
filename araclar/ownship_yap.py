"""Kule yerine silahı dönen ownship'ler: kule gövdeye katılır (sabit), dönen parça silah dosyasıdır.
- Kulesi olup ayrı silahı olmayanlar: ana top namlusu kule ağından ayrılıp <ad>_Gun.glb olur, kule merkezinde (turretPivot) döner.
- Kule + silah (UKSS) olanlar: kule gövdeye katılır, silahın dönüş noktası gövdeye göre (turretPivot + gunPivot) olur.
- Kirpi Sarp Mono/Dual: Kirpi 1 gövdesi + M60 SARP Mono/Dual silahı, Kirpi'nin silah dönüş noktasında.
CGF türlerinin paylaştığı dosyalara dokunulmaz: o ownship'ler kendi adlarıyla yeni dosya alır.
Kullanım: python3 araclar/ownship_yap.py   (modeller/ ve basit/ birlikte; ardından yap2b.py ve hedef_yap.py 2b)"""
import json, os, struct, sys
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAT = 'Hedefler ve OWNSHIP'
# ad: yeni dosya kökü (None: dosyalar yerinde değişir, yalnız bu ada ait)
NAMLU = {'M60A3': None, 'M48A5T2': None, 'LEO2T': None, 'PARS': None,
         'M60T': 'kara/M60T', 'Leopard 2A4': 'hedef/Leopard_2A4', 'Leopard 1T': 'hedef/Leopard_1T'}
AYNI = {'Modernize M60T': 'M60T'}            # aynı dosyaları kullanır
UKSS = ['Leopard2A4 UKSS', 'M60 UKSS']        # kule gövdeye katılır, var olan silah gövdeye bağlanır
UKSS_TUR = {'Leopard2A4 UKSS': 'OWNSHIP_MODLEO2A4'}  # aynı dosyaları kullanan ownship türü de güncellenir
SARP_M60 = ['M60 SARP MONO', 'M60 SARP DUAL', 'M60 SHARP-SHOOTER']  # zaten gövde + silah; 2B için sabit kule noktası yazılır
KIRPI = {'Kirpi Sarp Mono': 'M60 SARP MONO', 'Kirpi Sarp Dual': 'M60 SARP DUAL'}

def oku(yol):
    b = open(yol, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[20 + n + 8:]
    def dizi(ai, tip='f'):
        a = j['accessors'][ai]; v = j['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        ct = {5126: 'f', 5125: 'I', 5123: 'H', 5121: 'B'}[a['componentType']]
        return list(struct.unpack_from('<%d%s' % (a['count'] * k, ct), B, v.get('byteOffset', 0) + a.get('byteOffset', 0))), k
    P = []  # [(malzeme_json, {attr:(liste,boyut)}, indisler)]
    for nd in j['nodes']:
        if 'mesh' not in nd: continue
        for pr in j['meshes'][nd['mesh']]['primitives']:
            at = {a: dizi(i) for a, i in pr['attributes'].items()}
            I = dizi(pr['indices'])[0] if 'indices' in pr else list(range(len(at['POSITION'][0]) // 3))
            P.append((j['materials'][pr['material']] if 'material' in pr else {'name': 'bos'}, at, I))
    return P

def yaz(yol, ad, P):
    bin_ = bytearray(); acc = []; bv = []; prims = []; mats = []; tri = 0
    def ekle(veri, hedef):
        while len(bin_) % 4: bin_.append(0)
        o = len(bin_); bin_.extend(veri); bv.append({'buffer': 0, 'byteOffset': o, 'byteLength': len(veri), 'target': hedef}); return len(bv) - 1
    for mt, at, I in P:
        if not I: continue
        pa = {}
        for a in ('POSITION', 'NORMAL', 'TEXCOORD_0'):
            if a not in at: continue
            L, k = at[a]; d = {'bufferView': ekle(struct.pack('<%df' % len(L), *L), 34962), 'componentType': 5126, 'count': len(L) // k, 'type': {2: 'VEC2', 3: 'VEC3'}[k]}
            if a == 'POSITION': d['min'] = [min(L[i::3]) for i in range(3)]; d['max'] = [max(L[i::3]) for i in range(3)]
            acc.append(d); pa[a] = len(acc) - 1
        acc.append({'bufferView': ekle(struct.pack('<%dI' % len(I), *I), 34963), 'componentType': 5125, 'count': len(I), 'type': 'SCALAR'})
        mats.append(mt); prims.append({'attributes': pa, 'indices': len(acc) - 1, 'material': len(mats) - 1}); tri += len(I) // 3
    j = {'asset': {'version': '2.0', 'generator': 'birlik-sahasi ownship_yap'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': ad, 'mesh': 0}], 'meshes': [{'primitives': prims}], 'materials': mats, 'accessors': acc, 'bufferViews': bv, 'buffers': [{'byteLength': len(bin_)}]}
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); bin_ += b'\0' * (-len(bin_) % 4)
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    open(yol, 'wb').write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_))
    return tri

def tasi(P, d):  # bütün köşeleri d kadar kaydır
    o = []
    for mt, at, I in P:
        at = dict(at); L, k = at['POSITION']; at['POSITION'] = ([L[i] + d[i % 3] for i in range(len(L))], k); o.append((mt, at, I))
    return o

def alt(at, I, secim):  # seçilen üçgenlerden yeni (at, I)
    eski = {}; yeni = {a: ([], k) for a, (L, k) in at.items()}; J = []
    for t in secim:
        for i in I[3 * t:3 * t + 3]:
            if i not in eski:
                eski[i] = len(eski)
                for a, (L, k) in at.items(): yeni[a][0].extend(L[i * k:i * k + k])
            J.append(eski[i])
    return yeni, J

def namlu_ayir(T):
    """kule ağı (kule merkezine göre) -> (namlu, kalan). Namlu: önde (+X) ince (yz kesiti < 0,5 m) uzanan kısım."""
    V = [(L[i], L[i + 1], L[i + 2]) for _, at, _ in T for L in [at['POSITION'][0]] for i in range(0, len(L), 3)]
    V.sort(key=lambda p: -p[0]); y0 = y1 = V[0][1]; z0 = z1 = V[0][2]; xf = V[0][0]
    for x, y, z in V:  # xf: ince kısmın bittiği (ilk geniş köşenin) x'i
        y0, y1, z0, z1 = min(y0, y), max(y1, y), min(z0, z), max(z1, z); xf = x
        if y1 - y0 > .5 or z1 - z0 > .5: break
    n, k = [], []
    for mt, at, I in T:
        L = at['POSITION'][0]; on, ar = [], []
        for t in range(len(I) // 3):
            cx = sum(L[3 * I[3 * t + q]] for q in range(3)) / 3; (on if cx > xf else ar).append(t)
        if on: n.append((mt,) + alt(at, I, on))
        if ar: k.append((mt,) + alt(at, I, ar))
    return n, k, xf, V[0][0]

def isle(pk):
    mf = f'{KOK}/{pk}/manifest.json'; m = json.load(open(mf)); rapor = []; sil = set()
    for ad, kok in NAMLU.items():
        v = m['names'][ad]; f = v['files']; tp = v['turretPivot']
        B = oku(f'{KOK}/{pk}/{f["body"]}'); T = oku(f'{KOK}/{pk}/{f["turret"]}')
        n, k, xf, uc = namlu_ayir(T)
        govde = kok + '.glb' if kok else f['body']; silah = (kok or f['body'][:-4]) + '_Gun.glb'
        tb = yaz(f'{KOK}/{pk}/{govde}', os.path.basename(govde)[:-4], B + tasi(k, tp)); tg = yaz(f'{KOK}/{pk}/{silah}', os.path.basename(silah)[:-4], n)
        if not kok: sil.add(f['turret'])
        v.pop('turretPivot', None); v.pop('sameAs', None)
        v.update({'kind': 'gun', 'files': {'body': govde, 'gun': silah}, 'gunPivot': tp, 'gunParent': 'body', 'triangles': {'body': tb, 'gun': tg},
                  'ownship': 'kule gövdede sabit; ana top namlusu silah dosyasında, kule merkezinde döner', 'fixedTurretPivot': tp, 'ownshipGun': 'namlu'})
        rapor.append(f'{pk}: {ad}: namlu {uc - xf:.2f} m ({tg} üçgen), gövde {tb} üçgen -> {govde}, {silah}')
    for ad, ilk in AYNI.items():
        v = m['names'][ad]; w = m['names'][ilk]
        for x in ('turretPivot', 'sameAs'): v.pop(x, None)
        v.update({k_: json.loads(json.dumps(w[k_])) for k_ in ('kind', 'files', 'gunPivot', 'gunParent', 'triangles', 'ownship', 'fixedTurretPivot', 'ownshipGun')}); v['sameAs'] = ilk
    for ad in UKSS:
        v = m['names'][ad]; f = v['files']; tp, gp = v['turretPivot'], v['gunPivot']
        B = oku(f'{KOK}/{pk}/{f["body"]}'); T = oku(f'{KOK}/{pk}/{f["turret"]}')
        tb = yaz(f'{KOK}/{pk}/{f["body"]}', os.path.basename(f['body'])[:-4], B + tasi(T, tp)); sil.add(f['turret'])
        yeni = {'kind': 'gun', 'files': {'body': f['body'], 'gun': f['gun']}, 'gunPivot': [round(tp[i] + gp[i], 4) for i in range(3)], 'gunParent': 'body',
                'triangles': {'body': tb, 'gun': v.get('triangles', {}).get('gun')}, 'ownship': 'kule gövdede sabit; UKSS silahı döner', 'fixedTurretPivot': tp, 'ownshipGun': 'ukss'}
        for e in [v] + ([m['types'][UKSS_TUR[ad]]] if ad in UKSS_TUR else []):
            e.pop('turretPivot', None); e.update(json.loads(json.dumps(yeni)))
        rapor.append(f'{pk}: {ad}: kule gövdeye katıldı ({tb} üçgen), silah dönüş noktası {yeni["gunPivot"]}')
    for ad in SARP_M60:
        e = m['names'][ad]; e.update({'fixedTurretPivot': [0.35, 1.645, 0.0], 'ownshipGun': 'ukss', 'ownship': 'kule gövdede sabit; SARP silahı döner'})
        if e.get('sameAs') in m['types']: m['types'][e['sameAs']].update({'fixedTurretPivot': [0.35, 1.645, 0.0], 'ownshipGun': 'ukss'})
    k1 = m['names']['Kirpi 1']
    for ad, sarp in KIRPI.items():
        s = m['names'][sarp]
        v = json.loads(json.dumps(k1)); v.pop('sameAs', None)
        v.update({'category': CAT, 'kind': 'gun', 'files': {'body': k1['files']['body'], 'gun': s['files']['gun']}, 'gunPivot': k1['gunPivot'], 'gunParent': 'body',
                  'triangles': {'body': k1.get('triangles', {}).get('body'), 'gun': s.get('triangles', {}).get('gun')}, 'ownship': f'Kirpi 1 gövdesi, {sarp} silahı'})
        if pk == 'basit' and 'icon' in k1: v['icon'] = k1['icon']
        m['names'][ad] = v; rapor.append(f'{pk}: {ad}: {v["files"]}')
    kullanilan = {f for b in ('names', 'types') for e in m[b].values() for f in e['files'].values()}
    for f in sil:
        if f not in kullanilan and os.path.exists(f'{KOK}/{pk}/{f}'): os.remove(f'{KOK}/{pk}/{f}'); rapor.append(f'{pk}: silindi {f}')
    json.dump(m, open(mf, 'w'), ensure_ascii=False, indent=1)
    return rapor

if __name__ == '__main__':
    for pk in ('modeller', 'basit'): print('\n'.join(isle(pk)))

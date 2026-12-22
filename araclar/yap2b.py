"""Basit paketin üstten görünüm SVG'lerinden düz (2B) GLB modeller üretir.
Her SVG'de govde / kule / silah grupları ayrı dosyaya gider; kule ve silah kendi dönüş noktasına göre yerel koordinatta.
SVG x -> model +Z (sağ), SVG y -> model -X (ileri yukarıda). Yüzeyler +Y'ye bakar, katmanlar milimetrik yükselir."""
import json, re, struct, os, math, shutil, sys
KAY, HED = sys.argv[1], sys.argv[2]
m = json.load(open(os.path.join(KAY, 'manifest.json')))

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]
def boyanir(h):
    c = [int(h.lstrip('#')[i:i+2], 16) for i in (0, 2, 4)]; l = sum(c) / 3
    return l >= 55 and max(c) - min(c) <= 90

def ucgenle(P):  # kulak kesme; P: [(x,y)] basit çokgen
    n = len(P)
    if n < 3: return []
    alan = sum(P[i][0] * P[(i+1) % n][1] - P[(i+1) % n][0] * P[i][1] for i in range(n)) / 2
    idx = list(range(n)) if alan > 0 else list(range(n))[::-1]
    def cr(a, b, c): return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])
    def icinde(p, a, b, c): return cr(a, b, p) >= -1e-12 and cr(b, c, p) >= -1e-12 and cr(c, a, p) >= -1e-12
    T = []; g = 0
    while len(idx) > 3 and g < 10000:
        g += 1; k = len(idx); kesildi = False
        for i in range(k):
            a, b, c = idx[i-1], idx[i], idx[(i+1) % k]
            if cr(P[a], P[b], P[c]) <= 1e-12: continue
            if any(icinde(P[j], P[a], P[b], P[c]) for j in idx if j not in (a, b, c)): continue
            T.append((a, b, c)); idx.pop(i); kesildi = True; break
        if not kesildi: break
    if len(idx) == 3: T.append(tuple(idx))
    elif len(idx) > 3: T += [(idx[0], idx[i], idx[i+1]) for i in range(1, len(idx) - 1)]
    return T

def yollar(g):  # [(renk, saydamlık, [(x,y)])]
    o = []
    for p in re.finditer(r'<path([^>]*)/?>', g):
        a = p.group(1); f = re.search(r'fill="([^"]+)"', a); d = re.search(r' d="([^"]+)"', a); op = re.search(r'fill-opacity="([^"]+)"', a) or re.search(r' opacity="([^"]+)"', a)
        if not f or not d or f.group(1) == 'none': continue
        nk = [tuple(map(float, x)) for x in re.findall(r'[ML]\s*(-?[\d.]+)[ ,](-?[\d.]+)', d.group(1))]
        if len(nk) > 1 and abs(nk[0][0] - nk[-1][0]) < 1e-6 and abs(nk[0][1] - nk[-1][1]) < 1e-6: nk.pop()
        o.append((f.group(1).lower(), float(op.group(1)) if op else 1.0, nk))
    return o

def glb_yaz(ad, parcalar, dosya):
    """parcalar: [(malzeme_adi, renk_lin, alfa, [pos...], [idx...])] -> tek düğümlü GLB"""
    bin_ = bytearray(); acc = []; bv = []; prims = []; mats = []
    def ekle(veri, tip, hedef):
        while len(bin_) % 4: bin_.append(0)
        o = len(bin_); bin_.extend(veri); bv.append({'buffer': 0, 'byteOffset': o, 'byteLength': len(veri), 'target': hedef}); return len(bv) - 1
    for mi, (mad, c, al, P, I) in enumerate(parcalar):
        if not I: continue
        xs, ys, zs = P[0::3], P[1::3], P[2::3]
        pv = ekle(struct.pack('<%df' % len(P), *P), 0, 34962); nv = ekle(struct.pack('<%df' % len(P), *([0, 1, 0] * (len(P) // 3))), 0, 34962); iv = ekle(struct.pack('<%dI' % len(I), *I), 0, 34963)
        acc += [{'bufferView': pv, 'componentType': 5126, 'count': len(P) // 3, 'type': 'VEC3', 'min': [min(xs), min(ys), min(zs)], 'max': [max(xs), max(ys), max(zs)]},
                {'bufferView': nv, 'componentType': 5126, 'count': len(P) // 3, 'type': 'VEC3'}, {'bufferView': iv, 'componentType': 5125, 'count': len(I), 'type': 'SCALAR'}]
        mt = {'name': mad, 'pbrMetallicRoughness': {'baseColorFactor': c + [al], 'metallicFactor': 0, 'roughnessFactor': .95}, 'doubleSided': True}
        if al < .999: mt['alphaMode'] = 'BLEND'
        mats.append(mt); prims.append({'attributes': {'POSITION': len(acc) - 3, 'NORMAL': len(acc) - 2}, 'indices': len(acc) - 1, 'material': len(mats) - 1})
    if not prims:  # boş parça: görünmez tek üçgen
        return glb_yaz(ad, [('bos', [0, 0, 0], .0, [0, 0, 0, .001, 0, 0, 0, 0, .001], [0, 2, 1])], dosya)
    j = {'asset': {'version': '2.0', 'generator': 'birlik-sahasi yap2b'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': ad, 'mesh': 0}], 'meshes': [{'primitives': prims}],
         'materials': mats, 'accessors': acc, 'bufferViews': bv, 'buffers': [{'byteLength': len(bin_)}]}
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); bin_ += b'\0' * (-len(bin_) % 4)
    out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_)
    os.makedirs(os.path.dirname(dosya), exist_ok=True); open(dosya, 'wb').write(out); return len(out)

def parca_yap(grup, pivot, taban, cizgi_w, boya_rengi):
    """SVG grubunu düz katmanlara çevirir: dolgu çokgenleri ve ince koyu kenar şeritleri"""
    kova = {}; y = taban; adim = .004
    def kv(mad, c, al): return kova.setdefault((mad, round(al, 3)), (mad, c, al, [], []))
    for renk, al, nk in yollar(grup):
        if len(nk) < 3: continue
        mad = 'boya' if renk == boya_rengi else 'renk_' + renk.lstrip('#'); k = kv(mad, lin(renk), al)
        P2 = [(x - pivot[0], yy - pivot[1]) for x, yy in nk]
        b0 = len(k[3]) // 3
        for x, yy in P2: k[3].extend([-yy, y, x])  # model X = -svg y, Z = svg x
        for a, b, c in ucgenle(P2):  # +Y'ye bakan yön: XZ'de saat yönü (yukarıdan bakınca)
            A, B, C = [(-P2[i][1], P2[i][0]) for i in (a, b, c)]
            cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])
            k[4].extend([b0 + a, b0 + c, b0 + b] if cr > 0 else [b0 + a, b0 + b, b0 + c])
        # kenar şeridi
        if cizgi_w > 0:
            kc = kv('cizgi', lin('#15181a'), 1.0); n = len(P2)
            for i in range(n):
                (x1, y1), (x2, y2) = P2[i], P2[(i + 1) % n]; dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy)
                if L < 1e-9: continue
                ox, oy = -dy / L * cizgi_w / 2, dx / L * cizgi_w / 2; b1 = len(kc[3]) // 3
                for px, py in ((x1 + ox, y1 + oy), (x2 + ox, y2 + oy), (x2 - ox, y2 - oy), (x1 - ox, y1 - oy)): kc[3].extend([-py, y + adim / 2, px])
                kc[4].extend([b1, b1 + 1, b1 + 2, b1, b1 + 2, b1 + 3, b1, b1 + 2, b1 + 1, b1, b1 + 3, b1 + 2])
        y += adim
    return list(kova.values()), y

TAB = {'body': .32, 'turret': .14, 'gun': .1}   # gövde zeminden, kule gövdenin, silah ebeveyninin üstünde
yazilan = {}; m2 = json.loads(json.dumps(m)); topl = 0
for bol in ('types', 'names'):
    for ad, v in m[bol].items():
        ik = v.get('icon')
        if not ik: continue
        svg = open(os.path.join(KAY, ik['svg'])).read()
        G = {g.group(1): (g.group(3), tuple(map(float, g.group(2).split()))) for g in re.finditer(r'<g id="(\w+)" data-pivot="([^"]+)"[^>]*>(.*?)</g>', svg, re.S)}
        sw = float((re.search(r'stroke-width="([\d.]+)"', svg) or [0, '.05'])[1]) * .9
        # gövdedeki en geniş boyanabilir renk takım rengine boyanır
        def boya_bul(gid):
            alanlar = {}
            for renk, al, nk in yollar(G.get(gid, ('', ()))[0]):
                if boyanir(renk) and len(nk) > 2: alanlar[renk] = alanlar.get(renk, 0) + abs(sum(nk[i][0] * nk[(i+1) % len(nk)][1] - nk[(i+1) % len(nk)][0] * nk[i][1] for i in range(len(nk)))) / 2
            return max(alanlar, key=alanlar.get) if alanlar else None
        e = m2[bol][ad]
        for parca, gid in (('body', 'govde'), ('turret', 'kule'), ('gun', 'silah')):
            f = v['files'].get(parca)
            if not f or f in yazilan: continue
            grup, piv = G.get(gid, ('', (0, 0)))
            if parca == 'body': piv = (0, 0)
            k, _ = parca_yap(grup, piv, TAB['body'] if parca == 'body' else 0.0, sw, boya_bul(gid))
            topl += glb_yaz(os.path.splitext(os.path.basename(f))[0], k, os.path.join(HED, f)); yazilan[f] = 1
        # dönüş noktaları düz modele göre: yükseklikler katman katman
        if v.get('turretPivot'): e['turretPivot'] = [v['turretPivot'][0], TAB['body'] + .07, v['turretPivot'][2]]
        if v.get('gunPivot'): e['gunPivot'] = [v['gunPivot'][0], (TAB['turret'] if v.get('gunParent') == 'turret' else TAB['body'] + .1), v['gunPivot'][2]]
        e.pop('icon', None); e['flat2d'] = True
m2['_conventions']['flat2d'] = '2B paket: basit paketin ustten gorunum cizimleri duz model olarak; ayni dosya adlari, kule ve silah donus noktalari; yuzeyler +Y bakar, govde zeminden 0.32 m yukarida'
json.dump(m2, open(os.path.join(HED, 'manifest.json'), 'w'), ensure_ascii=False, indent=1)
print(len(yazilan), 'dosya', topl // 1000, 'KB')

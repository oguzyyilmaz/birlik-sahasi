"""Atış hedefleri: PDF'deki ölçülerle (cm) kamuflaj ya da tuğla desenli basit 3B panolar ve 2B semboller.
Kullanım: python3 araclar/hedef_yap.py 3b   -> modeller/ (yalnız yeni hedefler), basit/ GLB, ikon ve manifestler
          python3 araclar/hedef_yap.py 2b   -> 2b/ GLB ve manifest (yap2b.py'den sonra çalıştırılır)
Pano: ileri +X'e bakar, genişlik Z, yükseklik Y; atıcının sağı -Z. 2B: silüet haritaya yatırılır, hedefin üstü ileri (+X)."""
import json, os, sys, math, random, hashlib, struct
sys.path.insert(0, os.path.dirname(__file__))
from yap2b_ortak import ucgenle, lin

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KUM, TEN, GRI, KAH = '#e3d49a', '#c4ad78', '#a59684', '#7c4b2b'   # PDF'deki çöl kamuflajı
TUGLA, HARC, KENAR = '#953735', '#4f1b1a', '#2a2620'

def yay(cx, cy, r, a0, a1, n=12): return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
def dik(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def ayna(sag):  # sağ yarı, tepeden (x=0) aşağı uca (x=0): sol yarıyla kapalı simetrik çokgen
    return sag + [(-x, y) for x, y in reversed(sag) if x > 1e-9]

AVCI = ayna([(0, 222), (8, 221), (14, 218), (18, 214), (20, 211), (20, 209), (11, 209), (11, 203), (9, 199), (16, 196), (21, 190), (22.5, 180), (21, 168), (18, 158), (17, 150), (18, 140), (20, 130), (22.5, 120), (18, 95), (12, 70), (6, 45), (3.5, 25), (2.5, 25), (2.5, 8), (0, 0)])
AVCI = [(x + 22.5, y) for x, y in AVCI]
BARINAK = [(0, 0), (600, 0), (600, 200)] + yay(400, 200, 200, 0, 90)[1:] + yay(200, 200, 200, 90, 180)[1:]
BUST = [(85, 60), (155, 60), (155, 92), (148, 100), (134, 104), (129, 106), (128, 110)] + yay(120, 121, 11, -45, 225, 14)[1:-1] + [(112, 110), (111, 106), (106, 104), (92, 100), (85, 92)]

# ad: (dosya, [(desen, çokgen)], açıklama)  çokgenler cm, x sağa, y yukarı, zemin y=0
HEDEF = {
 'Tank Cephe Hedefi': ('Tank_Cephe_Hedefi', [('k', [(0, 0), (50, 0), (50, 40), (285, 40), (285, 0), (335, 0), (335, 140), (295, 140), (277.5, 220), (57.5, 220), (40, 140), (0, 140)])], 'Tankın açıkta önden görünümü, 335×220 cm'),
 'Sütre Gerisindeki Tank Cephe Hedefi': ('Sutre_Gerisindeki_Tank_Cephe_Hedefi', [('k', [(0, 0), (335, 0), (335, 40), (295, 40), (277.5, 120), (57.5, 120), (40, 40), (0, 40)])], 'Tankın 1 m sütre gerisinden önden görünümü, 335×120 cm'),
 'Tank Geniş Cephe Hedefi': ('Tank_Genis_Cephe_Hedefi', [('k', [(0, 0), (700, 0), (700, 140), (500, 140), (460, 220), (240, 220), (200, 140), (0, 140)])], 'Tankın yandan görünümü, 700×220 cm'),
 'Tank Kule Hedefi': ('Tank_Kule_Hedefi', [('k', [(0, 0), (250, 0), (235, 80), (15, 80)])], 'Tankın kule mevzisinden görünümü, 250×80 cm'),
 'Helikopter Hedefi': ('Helikopter_Hedefi', [('k', [(183, 0), (305, 0), (336, 31), (336, 122), (488, 122), (488, 183), (336, 183), (336, 274), (305, 305), (183, 305), (152, 274), (152, 183), (0, 183), (0, 122), (152, 122), (152, 31)])], 'Helikopterin önden görünümü, 488×305 cm'),
 'ZMA Cephe Hedefi': ('ZMA_Cephe_Hedefi', [('k', [(0, 0), (30, 0), (30, 40), (280, 40), (280, 0), (310, 0), (310, 180), (270, 180), (244.5, 220), (65.5, 220), (40, 180), (0, 180)])], 'ZMA\'nın önden görünümü, 310×220 cm'),
 'ZMA Geniş Cephe Hedefi': ('ZMA_Genis_Cephe_Hedefi', [('k', [(102, 0), (541, 0), (541, 140), (320, 140), (302, 170), (188, 170), (170, 140), (0, 140)])], 'ZMA\'nın yandan görünümü, 541×170 cm'),
 'Kamyon Cephe Hedefi': ('Kamyon_Cephe_Hedefi', [('k', [(0, 0), (30, 0), (30, 40), (230, 40), (230, 0), (260, 0), (260, 260), (0, 260)])], 'Kamyonun önden görünümü, 260×260 cm'),
 'Tanksavar Hedefi': ('Tanksavar_Hedefi', [('k', [(0, 0), (30.5, 0), (30.5, 46), (91.5, 46), (91.5, 0), (122, 0), (122, 122), (0, 122)])], 'Tanksavar hedefi, 122×122 cm'),
 'Avcı Hedefi': ('Avci_Hedefi', [('k', AVCI)], 'Tank silahlarıyla atışta kullanılan avcı hedefi, 45×222 cm (25 cm kazık dahil)'),
 'Terörist Unsur Barınağı Hedefi': ('Terorist_Unsur_Barinagi_Hedefi', [('k', BARINAK)], 'MMTM mürettebat muharebe atışı, terörist unsur barınağı, 600×400 cm'),
 'Beton Barikat Hedefi': ('Beton_Barikat_Hedefi', [('t', dik(0, 0, 260, 150))], 'MMTM mürettebat muharebe atışı, beton barikat, 260×150 cm'),
 'Bina İçerisinde Terörist Hedefi': ('Bina_Icerisinde_Terorist_Hedefi', [('t', [(0, 0), (120, 0), (120, 60), (60, 60), (60, 180), (120, 180), (120, 240), (0, 240)]), ('t', [(120, 0), (240, 0), (240, 240), (120, 240), (120, 180), (180, 180), (180, 60), (120, 60)]), ('k', BUST)], 'MMTM mürettebat muharebe atışı, bina içerisinde terörist, 240×240 cm, pencere 120×120 cm'),
}
YENI = ['ZMA Cephe Hedefi', 'ZMA Geniş Cephe Hedefi', 'Kamyon Cephe Hedefi', 'Tanksavar Hedefi', 'Avcı Hedefi', 'Terörist Unsur Barınağı Hedefi', 'Beton Barikat Hedefi', 'Bina İçerisinde Terörist Hedefi']
KAT = 'Hedefler ve OWNSHIP'

def sinir(H):
    P = [p for _, c in H for p in c]; xs = [p[0] for p in P]; ys = [p[1] for p in P]; return min(xs), min(ys), max(xs), max(ys)
def icinde(p, C):
    x, y = p; ic = False
    for i in range(len(C)):
        (x0, y0), (x1, y1) = C[i - 1], C[i]
        if (y0 > y) != (y1 > y) and x < x0 + (y - y0) * (x1 - x0) / (y1 - y0): ic = not ic
    return ic

def gurultu(ad):  # iki katlı değer gürültüsü, ad'a göre sabit
    r = random.Random(int(hashlib.md5(ad.encode()).hexdigest()[:8], 16)); K = {}
    def g(ix, iy, k): return K.setdefault((ix, iy, k), r.random())
    def n(x, y, k, s):
        x, y = x / s, y / s; ix, iy = math.floor(x), math.floor(y); fx, fy = x - ix, y - iy; fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
        a, b, c, d = g(ix, iy, k), g(ix + 1, iy, k), g(ix, iy + 1, k), g(ix + 1, iy + 1, k); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy
    return lambda x, y, k, s: .65 * n(x, y, k, s) + .35 * n(x, y, k + 9, s * .45)

def desen(ad, H):
    """[(renk, [dikdörtgen çokgen])]: kamuflaj lekeleri ve tuğla harçları; yalnız tam içerde kalan hücreler"""
    x0, y0, x1, y1 = sinir(H); A = max(x1 - x0, y1 - y0); s = max(2.5, min(7, A / 85)); N = gurultu(ad); o = []
    for tur, C in H:
        if tur == 'k':
            cx0, cy0, cx1, cy1 = sinir([(tur, C)]); ny = int((cy1 - cy0) / s) + 1; nx = int((cx1 - cx0) / s) + 1; olc = max(28, A * .11)
            for j in range(ny):
                run = None
                for i in range(nx + 1):
                    x, y = cx0 + i * s, cy0 + j * s; renk = None
                    if i < nx and all(icinde(q, C) for q in ((x + .01, y + .01), (x + s - .01, y + .01), (x + .01, y + s - .01), (x + s - .01, y + s - .01))):
                        a, b = N(x, y, 1, olc), N(x + 500, y, 2, olc * .8)
                        renk = KAH if b > .70 else GRI if a > .64 else TEN if a < .36 else None
                    if run and run[0] != renk: o.append((run[0], dik(run[1], y, x, y + s))); run = None
                    if renk and not run: run = (renk, x)
        else:  # tuğla: yatay harç her sıra, düşey harç sıra kaydırmalı
            bx0, by0, bx1, by1 = sinir(H); bh = 50 if by1 - by0 <= 150 else 80; bw = 86.7 if bh == 50 else 80; w = 2.4
            qx0, qy0, qx1, qy1 = sinir([(tur, C)])
            def kes(a, b, c, d):
                a, b, c, d = max(a, qx0), max(b, qy0), min(c, qx1), min(d, qy1)
                if c - a > .5 and d - b > .5: o.append((HARC, dik(a, b, c, d)))
            y = by0 + bh
            while y < by1 - 1: kes(qx0, y - w / 2, qx1, y + w / 2); y += bh
            for r_ in range(int((by1 - by0) / bh) + 1):
                ya, yb = by0 + r_ * bh, by0 + (r_ + 1) * bh; x = bx0 + (bw / 2 if r_ % 2 else bw)
                while x < bx1 - 1: kes(x - w / 2, ya, x + w / 2, yb); x += bw
    return o

def kenar_seritleri(C, w):  # çokgen kenarı boyunca içe doğru ince koyu şerit
    n = len(C); alan = sum(C[i][0] * C[(i + 1) % n][1] - C[(i + 1) % n][0] * C[i][1] for i in range(n)); sg = 1 if alan > 0 else -1; o = []
    for i in range(n):
        (ax, ay), (bx, by) = C[i], C[(i + 1) % n]; l = math.hypot(bx - ax, by - ay)
        if l < 1e-6: continue
        nx, ny = -(by - ay) / l * sg * w, (bx - ax) / l * sg * w; o.append([(ax, ay), (bx, by), (bx + nx, by + ny), (ax + nx, ay + ny)])
    return o

class Kova:
    def __init__(s): s.k = {}
    def ekle(s, mad, renk, V, Nn, T):
        P, Nl, I = s.k.setdefault(mad, (renk, [], [], []))[1:]
        b = len(P) // 3
        for v in V: P.extend(v); Nl.extend(Nn)
        I.extend(b + t for tr in T for t in tr)
def glb(ad, kova, dosya):
    bin_ = bytearray(); acc = []; bv = []; prims = []; mats = []
    def ekle(veri, hedef):
        while len(bin_) % 4: bin_.append(0)
        o = len(bin_); bin_.extend(veri); bv.append({'buffer': 0, 'byteOffset': o, 'byteLength': len(veri), 'target': hedef}); return len(bv) - 1
    say = 0
    for mad, (renk, P, Nl, I) in kova.k.items():
        if not I: continue
        xs, ys, zs = P[0::3], P[1::3], P[2::3]; say += len(I) // 3
        pv = ekle(struct.pack('<%df' % len(P), *P), 34962); nv = ekle(struct.pack('<%df' % len(Nl), *Nl), 34962); iv = ekle(struct.pack('<%dI' % len(I), *I), 34963)
        acc += [{'bufferView': pv, 'componentType': 5126, 'count': len(P) // 3, 'type': 'VEC3', 'min': [min(xs), min(ys), min(zs)], 'max': [max(xs), max(ys), max(zs)]},
                {'bufferView': nv, 'componentType': 5126, 'count': len(P) // 3, 'type': 'VEC3'}, {'bufferView': iv, 'componentType': 5125, 'count': len(I), 'type': 'SCALAR'}]
        mats.append({'name': mad, 'pbrMetallicRoughness': {'baseColorFactor': lin(renk) + [1], 'metallicFactor': 0, 'roughnessFactor': .95}, 'doubleSided': True})
        prims.append({'attributes': {'POSITION': len(acc) - 3, 'NORMAL': len(acc) - 2}, 'indices': len(acc) - 1, 'material': len(mats) - 1})
    j = {'asset': {'version': '2.0', 'generator': 'birlik-sahasi hedef_yap'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': ad, 'mesh': 0}], 'meshes': [{'primitives': prims}], 'materials': mats, 'accessors': acc, 'bufferViews': bv, 'buffers': [{'byteLength': len(bin_)}]}
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); bin_ += b'\0' * (-len(bin_) % 4)
    out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_)
    os.makedirs(os.path.dirname(dosya), exist_ok=True); open(dosya, 'wb').write(out); return say

def taban_renk(tur): return KUM if tur == 'k' else TUGLA
def yuz(C): return ucgenle(C)

def pano(ad, H):  # basit 3B: dikey pano, kalınlık 4 cm, ön yüzde desen
    x0, y0, x1, y1 = sinir(H); cx = (x0 + x1) / 2; T = .04; K = Kova()
    m = lambda u, v, x: (x, v / 100, -(u - cx) / 100)
    for tur, C in H:
        tr = yuz(C); mad = 'renk_' + taban_renk(tur).lstrip('#')
        K.ekle(mad, taban_renk(tur), [m(u, v, T / 2) for u, v in C], (1, 0, 0), tr)
        K.ekle(mad, taban_renk(tur), [m(u, v, -T / 2) for u, v in C], (-1, 0, 0), [(a, c, b) for a, b, c in tr])
        n = len(C)
        for i in range(n):
            (ua, va), (ub, vb) = C[i], C[(i + 1) % n]; l = math.hypot(ub - ua, vb - va) or 1
            K.ekle(mad, taban_renk(tur), [m(ua, va, T / 2), m(ub, vb, T / 2), m(ub, vb, -T / 2), m(ua, va, -T / 2)], (0, (ub - ua) / l, (vb - va) / l), [(0, 1, 2), (0, 2, 3)])
    for sg in (1, -1):  # desen iki yüzde de
        for renk, R in desen(ad, H): K.ekle('desen_' + renk.lstrip('#'), renk, [m(u, v, sg * (T / 2 + .004)) for u, v in R], (sg, 0, 0), [(0, 1, 2), (0, 2, 3)])
        for tur, C in H:
            for R in kenar_seritleri(C, 2.5): K.ekle('desen_kenar', KENAR, [m(u, v, sg * (T / 2 + .006)) for u, v in R], (sg, 0, 0), [(0, 1, 2), (0, 2, 3)])
    return K, (T, (y1 - y0) / 100, (x1 - x0) / 100)

def duz(ad, H):  # 2B: silüet haritaya yatırılmış, hedefin üstü ileri (+X), atıcının sağı +Z (harita sağı)
    x0, y0, x1, y1 = sinir(H); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; TAB = .32; K = Kova()
    m = lambda u, v, y: ((v - cy) / 100, y, (u - cx) / 100)
    for tur, C in H:
        tr = yuz(C); K.ekle('renk_' + taban_renk(tur).lstrip('#'), taban_renk(tur), [m(u, v, TAB) for u, v in C], (0, 1, 0), [(a, c, b) for a, b, c in tr])
    for renk, R in desen(ad, H): K.ekle('desen_' + renk.lstrip('#'), renk, [m(u, v, TAB + .004) for u, v in R], (0, 1, 0), [(0, 2, 1), (0, 3, 2)])
    w = max(2.5, max(x1 - x0, y1 - y0) / 120)
    for tur, C in H:
        for R in kenar_seritleri(C, w): K.ekle('desen_kenar', KENAR, [m(u, v, TAB + .008) for u, v in R], (0, 1, 0), [(0, 2, 1), (0, 3, 2)])
    return K

def svg(ad, H):  # basit paketin önden ikon SVG'si (yap2b'nin okuyabileceği govde grubu)
    x0, y0, x1, y1 = sinir(H); V = max(x1 - x0, y1 - y0) * 1.06 / 100; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    yol = lambda C: 'M' + ' L'.join(f'{(u - cx) / 100:.3f} {-(v - cy) / 100:.3f}' for u, v in C) + ' Z'
    g = ''.join(f'<path fill="{taban_renk(t)}" d="{yol(C)}"/>' for t, C in H) + ''.join(f'<path fill="{r}" d="{yol(R)}"/>' for r, R in desen(ad, H)) + ''.join(f'<path fill="none" stroke="{KENAR}" stroke-width="{V * .012:.3f}" d="{yol(C)}"/>' for t, C in H)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-V / 2:.3f} {-V / 2:.3f} {V:.3f} {V:.3f}" width="256" height="256"><g id="govde" data-pivot="0 0">{g}</g></svg>', V

def png(ad, H, dosya, px=256):
    from PIL import Image, ImageDraw
    x0, y0, x1, y1 = sinir(H); V = max(x1 - x0, y1 - y0) * 1.06; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; S = 4; k = px * S / V
    im = Image.new('RGBA', (px * S, px * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); q = lambda C: [((u - cx) * k + px * S / 2, -(v - cy) * k + px * S / 2) for u, v in C]
    for t, C in H: d.polygon(q(C), fill=taban_renk(t))
    for r, R in desen(ad, H): d.polygon(q(R), fill=r)
    for t, C in H: d.line(q(C) + q(C)[:1], fill=KENAR, width=max(2, int(px * S * .012)), joint='curve')
    os.makedirs(os.path.dirname(dosya), exist_ok=True); im.resize((px, px), Image.LANCZOS).save(dosya)

def kayit(v, ad, dosya, olcu, tri, basit):
    v.update({'category': KAT, 'kind': 'body', 'files': {'body': f'hedef/{dosya}.glb'}, 'origin': 'ground', 'triangles': {'body': tri}})
    v['target'] = {'pdfSize_cm': [round(olcu[2] * 100, 1), round(olcu[1] * 100, 1)], 'note': HEDEF[ad][2]}
    if basit: v['simple'] = True; v['detailedSize_LHW_m'] = v.get('detailedSize_LHW_m') or [round(x, 3) for x in olcu]
    return v

if __name__ == '__main__':
    kip = sys.argv[1] if len(sys.argv) > 1 else '3b'
    if kip == '3b':
        mA = json.load(open(f'{KOK}/modeller/manifest.json')); mB = json.load(open(f'{KOK}/basit/manifest.json'))
        for ad, (dosya, H, _) in HEDEF.items():
            K, olcu = pano(ad, H); tri = glb(ad, K, f'{KOK}/basit/hedef/{dosya}.glb')
            s, V = svg(ad, H); os.makedirs(f'{KOK}/basit/ikon_svg/hedef', exist_ok=True); open(f'{KOK}/basit/ikon_svg/hedef/{dosya}.svg', 'w').write(s); png(ad, H, f'{KOK}/basit/ikon_png/hedef/{dosya}.png')
            vb = mB['names'].setdefault(ad, {}); kayit(vb, ad, dosya, olcu, tri, True); vb['icon'] = {'svg': f'ikon_svg/hedef/{dosya}.svg', 'png': f'ikon_png/hedef/{dosya}.png', 'viewSize_m': round(V, 3), 'view': 'front'}
            if ad in YENI:  # ayrıntılı modeli yok: ayrıntılı pakette de basit pano
                glb(ad, K, f'{KOK}/modeller/hedef/{dosya}.glb'); va = mA['names'].setdefault(ad, {}); kayit(va, ad, dosya, olcu, tri, False); va['bodySize_LHW_m'] = [round(x, 3) for x in olcu]; va['detailed'] = False
            print(f'{ad}: {tri} üçgen')
        for f, m in ((f'{KOK}/modeller/manifest.json', mA), (f'{KOK}/basit/manifest.json', mB)): json.dump(m, open(f, 'w'), ensure_ascii=False, indent=1)
    else:
        m2 = json.load(open(f'{KOK}/2b/manifest.json')); mB = json.load(open(f'{KOK}/basit/manifest.json'))
        for ad, (dosya, H, _) in HEDEF.items():
            tri = glb(ad, duz(ad, H), f'{KOK}/2b/hedef/{dosya}.glb'); e = m2['names'].setdefault(ad, json.loads(json.dumps(mB['names'][ad])))
            e.pop('icon', None); e['flat2d'] = True; e['symbol2d'] = 'hedef'; e['triangles'] = {'body': tri}; e['target'] = mB['names'][ad]['target']
            print(f'{ad}: {tri} üçgen (2B)')
        json.dump(m2, open(f'{KOK}/2b/manifest.json', 'w'), ensure_ascii=False, indent=1)

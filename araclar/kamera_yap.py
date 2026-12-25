"""Video kamera: kullanıcının GLB'si (araclar/kaynak/video_kamera.glb) üç ayaklı sehpaya oturtulur.
Gövde = sehpa (sabit), silah = kamera (pan başıyla birlikte döner, gunPivot sehpa başı).
- Ayrıntılı: kaynak kamera; doku renkleri üçgen başına malzemeye aktarılır (düz saha çizici doku okumaz), mercek ileri (+X) döndürülür.
- Basit: aynı yerleşim kutu ve borularla.
- 2B: tepeden sehpa ayakları, kamera ve yarı saydam görüş açısı (kamerayla döner).
Kullanım: python3 araclar/kamera_yap.py 3b ; (yap2b.py basit 2b, hedef_yap.py 2b sonrası) python3 araclar/kamera_yap.py 2b"""
import json, os, struct, sys, io, math
sys.path.insert(0, os.path.dirname(__file__))
from ownship_yap import yaz
from yap2b_ortak import ucgenle, lin
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AD, DOSYA, KAT = 'Video Kamera', 'yapi_nesne/Video_Kamera', 'Yapılar ve nesneler'
BAS_Y = 1.36                      # sehpa başı (kameranın dönüş noktası), m
AYAK_R, AYAK_Y = .62, 1.22        # ayak uçlarının yarıçapı ve ayak bileziği yüksekliği
RENK = {'ayak': '#2b2c30', 'metal': '#7d8086', 'kolon': '#3a3c40', 'govde': '#cfd1d3', 'mercek': '#3c3d40', 'siper': '#242427', 'turuncu': '#f08a30', 'tutamak': '#2f3034'}

def mat(renk, ad=None, alfa=1.0):
    m = {'name': ad or 'renk_' + renk.lstrip('#'), 'pbrMetallicRoughness': {'baseColorFactor': lin(renk) + [alfa], 'metallicFactor': 0, 'roughnessFactor': .9}, 'doubleSided': True}
    if alfa < 1: m['alphaMode'] = 'BLEND'
    return m

class Kova:  # malzeme -> (mat, P, N, I)
    def __init__(s): s.k = {}
    def ucgen(s, renk, A, B, C, n=None, alfa=1.0, ad=None):
        if n is None:
            u = [B[i] - A[i] for i in range(3)]; v = [C[i] - A[i] for i in range(3)]; n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
            l = math.sqrt(sum(x * x for x in n)) or 1; n = [x / l for x in n]
        m_, P, N, I = s.k.setdefault(ad or renk + str(alfa), (mat(renk, ad, alfa), [], [], []))
        for p in (A, B, C): I.append(len(P) // 3); P.extend(p); N.extend(n)
    def dortgen(s, renk, A, B, C, D, **k): s.ucgen(renk, A, B, C, **k); s.ucgen(renk, A, C, D, **k)
    def cokgen(s, renk, C3, n, **k):
        for a, b, c in ucgenle([(p[0], p[2]) for p in C3]): s.ucgen(renk, C3[a], C3[c], C3[b], n=n, **k)
    def parcalar(s): return [(m_, {'POSITION': (P, 3), 'NORMAL': (N, 3)}, I) for m_, P, N, I in s.k.values()]

def boru(K, renk, a, b, r0, r1=None, n=8):  # a'dan b'ye n kenarlı boru (uçları kapalı)
    r1 = r0 if r1 is None else r1; d = [b[i] - a[i] for i in range(3)]; L = math.sqrt(sum(x * x for x in d)); d = [x / L for x in d]
    t = [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0]; u = [d[1] * t[2] - d[2] * t[1], d[2] * t[0] - d[0] * t[2], d[0] * t[1] - d[1] * t[0]]; ul = math.sqrt(sum(x * x for x in u)); u = [x / ul for x in u]
    w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]
    hal = lambda c, r: [[c[i] + r * (math.cos(2 * math.pi * k / n + math.pi / n) * u[i] + math.sin(2 * math.pi * k / n + math.pi / n) * w[i]) for i in range(3)] for k in range(n)]
    A_, B_ = hal(a, r0), hal(b, r1)
    for k in range(n):
        q = (k + 1) % n; K.dortgen(renk, A_[k], A_[q], B_[q], B_[k])
    for k in range(1, n - 1): K.ucgen(renk, A_[0], A_[k + 1], A_[k]); K.ucgen(renk, B_[0], B_[k], B_[k + 1])

def kutu(K, renk, x0, y0, z0, x1, y1, z1):
    v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; V = lambda i: list(v[i])
    for a, b, c, d in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)): K.dortgen(renk, V(a), V(b), V(c), V(d))

def sehpa(K, n):  # gövde: üç ayak, kolon, bilezik
    bil = [0, AYAK_Y, 0]
    for k in range(3):
        a = 2 * math.pi * k / 3; uc = [AYAK_R * math.cos(a), 0, -AYAK_R * math.sin(a)]; ust = [.06 * math.cos(a), AYAK_Y, -.06 * math.sin(a)]
        boru(K, RENK['ayak'], ust, uc, .019, .013, n); boru(K, RENK['metal'], [uc[0], 0, uc[2]], [uc[0], .03, uc[2]], .022, .02, n)  # ayak ve ucu
        orta = [ust[i] * .6 + uc[i] * .4 for i in range(3)]; boru(K, RENK['metal'], [0, .55, 0], orta, .008, .008, n)  # yayıcı kol
    boru(K, RENK['metal'], [0, AYAK_Y - .04, 0], [0, AYAK_Y + .04, 0], .07, .07, max(n, 12))  # bilezik
    boru(K, RENK['kolon'], [0, .5, 0], [0, BAS_Y - .02, 0], .022, .022, n)               # orta kolon
    boru(K, RENK['metal'], [0, BAS_Y - .06, 0], [0, BAS_Y, 0], .05, .05, max(n, 12))       # pan tabanı

def kaynak_kamera(K):  # kullanıcının kamerası: doku rengi -> malzeme, mercek +Z'den +X'e
    from PIL import Image
    b = open(f'{KOK}/araclar/kaynak/video_kamera.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[20 + n + 8:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; ct = {5126: 'f', 5125: 'I', 5123: 'H'}[a['componentType']]
        return struct.unpack_from('<%d%s' % (a['count'] * k, ct), B, v.get('byteOffset', 0) + a.get('byteOffset', 0))
    pr = j['meshes'][0]['primitives'][0]; P = acc(pr['attributes']['POSITION']); N = acc(pr['attributes']['NORMAL']); UV = acc(pr['attributes']['TEXCOORD_0']); I = acc(pr['indices'])
    im = j['images'][j['textures'][j['materials'][pr['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]; v = j['bufferViews'][im['bufferView']]
    T = Image.open(io.BytesIO(B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])).convert('RGB'); W, H = T.size; px = T.load()
    xs, zs = P[0::3], P[2::3]; cz = (min(xs) + max(xs)) / 2  # dönünce x -> -z: yanal ortalama
    don = lambda x, y, z: (z, y + .015, -(x - cz))           # Ry(90°): +Z (mercek) -> +X; tabla payı 1,5 cm
    for t in range(0, len(I), 3):
        i0, i1, i2 = I[t:t + 3]; u = (UV[2 * i0] + UV[2 * i1] + UV[2 * i2]) / 3; w = (UV[2 * i0 + 1] + UV[2 * i1 + 1] + UV[2 * i2 + 1]) / 3
        c = px[min(W - 1, max(0, int(u * W))), min(H - 1, max(0, int(w * H)))]; renk = '#%02x%02x%02x' % c
        q = [don(*P[3 * i:3 * i + 3]) for i in (i0, i1, i2)]; nn = N[3 * i0:3 * i0 + 3]; K.ucgen(renk, *q, n=[nn[2], nn[1], -nn[0]])
    kutu(K, RENK['metal'], -.06, 0, -.045, .06, .015, .045)  # tabla

def pan_kolu(K, n): boru(K, RENK['tutamak'], [-.04, -.03, 0], [-.46, -.12, .05], .011, .011, n)

def basit_kamera(K):
    kutu(K, RENK['govde'], -.13, .035, -.055, .09, .155, .055); kutu(K, RENK['mercek'], .09, .05, -.045, .17, .14, .045); kutu(K, RENK['turuncu'], .09, .048, -.047, .1, .142, .047)
    kutu(K, RENK['siper'], .17, .04, -.065, .225, .15, .065); kutu(K, RENK['tutamak'], -.06, .155, -.015, .06, .185, .015); kutu(K, RENK['siper'], -.18, .07, -.03, -.13, .13, .03)
    kutu(K, RENK['metal'], -.06, 0, -.045, .06, .035, .045)

def duz_govde(K, y):  # 2B gövde: üç ayak şeridi ve merkez
    w = .03
    for k in range(3):
        a = 2 * math.pi * k / 3; c, s_ = math.cos(a), -math.sin(a)
        A_, B_ = [-w * s_, y, w * c], [AYAK_R * c - w * s_, y, AYAK_R * s_ + w * c]; C_, D_ = [AYAK_R * c + w * s_, y, AYAK_R * s_ - w * c], [w * s_, y, -w * c]
        K.dortgen(RENK['ayak'], A_, D_, C_, B_, n=[0, 1, 0])
    K.cokgen(RENK['metal'], [[.08 * math.cos(2 * math.pi * k / 16), y + .002, .08 * math.sin(2 * math.pi * k / 16)] for k in range(16)], [0, 1, 0])

def duz_kamera(K, y):  # 2B silah: kamera dikdörtgeni, mercek, siper ve görüş açısı (yarı saydam)
    dik = lambda x0, z0, x1, z1, yy: [[x0, yy, z0], [x1, yy, z0], [x1, yy, z1], [x0, yy, z1]]
    a = math.radians(22); L = 3.2; x0 = .23
    K.cokgen('#ffd84d', [[x0, y, 0], [x0 + L, y, -L * math.tan(a)], [x0 + L, y, L * math.tan(a)]], [0, 1, 0], alfa=.28, ad='desen_gorus')
    for (renk, x_0, z_0, x_1, z_1, dy) in (('#121518', -.15, -.075, .25, .075, .004), (RENK['govde'], -.13, -.055, .09, .055, .008), (RENK['mercek'], .09, -.045, .17, .045, .008), (RENK['siper'], .17, -.065, .225, .065, .008), (RENK['tutamak'], -.06, -.015, .06, .015, .012)):
        K.cokgen(renk, dik(x_0, z_0, x_1, z_1, y + dy), [0, 1, 0])

def kayit(v, tri, olcu, gp):
    v.update({'category': KAT, 'kind': 'gun', 'files': {'body': DOSYA + '.glb', 'gun': DOSYA + '_Gun.glb'}, 'gunPivot': gp, 'gunParent': 'body', 'origin': 'ground', 'triangles': tri,
              'note': 'Üç ayaklı sehpada video kamera; kamera pan başıyla birlikte döner'})
    return v

def ikon(dosya_svg, dosya_png):  # basit paketin tepeden ikonu
    from PIL import Image, ImageDraw
    V = 1.5; S = 256; k = S / V; q = lambda x, z: (S / 2 + z * k, S / 2 - x * k)
    im = Image.new('RGBA', (S * 4, S * 4), (0, 0, 0, 0)); d = ImageDraw.Draw(im); q4 = lambda x, z: tuple(4 * c for c in q(x, z))
    yollar = []
    for kk in range(3):
        a = 2 * math.pi * kk / 3; d.line([q4(0, 0), q4(AYAK_R * math.cos(a), -AYAK_R * math.sin(a))], fill=RENK['ayak'], width=int(4 * .035 * k)); yollar.append(f'<line x1="0" y1="0" x2="{-AYAK_R * math.sin(a):.3f}" y2="{-AYAK_R * math.cos(a):.3f}" stroke="{RENK["ayak"]}" stroke-width=".035"/>')
    for renk, x0, z0, x1, z1 in ((RENK['govde'], -.13, -.055, .09, .055), (RENK['mercek'], .09, -.045, .17, .045), (RENK['siper'], .17, -.065, .225, .065)):
        d.rectangle([q4(x1, z0), q4(x0, z1)], fill=renk, outline='#121518', width=6); yollar.append(f'<rect x="{z0}" y="{-x1}" width="{z1 - z0:.3f}" height="{x1 - x0:.3f}" fill="{renk}" stroke="#121518" stroke-width=".01"/>')
    im.resize((S, S), Image.LANCZOS).save(dosya_png)
    open(dosya_svg, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-V / 2} {-V / 2} {V} {V}" width="256" height="256"><g id="govde" data-pivot="0 0">{"".join(yollar)}</g></svg>')
    return V

if __name__ == '__main__':
    kip = sys.argv[1] if len(sys.argv) > 1 else '3b'
    if kip == '3b':
        for pk, n in (('modeller', 8), ('basit', 4)):
            G = Kova(); sehpa(G, n); S_ = Kova()
            (kaynak_kamera if pk == 'modeller' else basit_kamera)(S_); pan_kolu(S_, n)
            tb = yaz(f'{KOK}/{pk}/{DOSYA}.glb', 'Video_Kamera', G.parcalar()); tg = yaz(f'{KOK}/{pk}/{DOSYA}_Gun.glb', 'Video_Kamera_Gun', S_.parcalar())
            mf = f'{KOK}/{pk}/manifest.json'; m = json.load(open(mf)); olcu = [round(2 * AYAK_R * .87, 2), round(BAS_Y + .2, 2), round(2 * AYAK_R, 2)]
            v = kayit(m['names'].setdefault(AD, {}), {'body': tb, 'gun': tg}, olcu, [0.0, BAS_Y, 0.0])
            if pk == 'modeller': v['bodySize_LHW_m'] = olcu; v['source'] = 'araclar/kaynak/video_kamera.glb (kullanıcı), sehpa eklendi'
            else:
                v['simple'] = True; v['detailedSize_LHW_m'] = olcu; os.makedirs(f'{KOK}/basit/ikon_svg/yapi_nesne', exist_ok=True); os.makedirs(f'{KOK}/basit/ikon_png/yapi_nesne', exist_ok=True)
                V = ikon(f'{KOK}/basit/ikon_svg/{DOSYA}.svg', f'{KOK}/basit/ikon_png/{DOSYA}.png'); v['icon'] = {'svg': f'ikon_svg/{DOSYA}.svg', 'png': f'ikon_png/{DOSYA}.png', 'viewSize_m': V, 'view': 'top'}
            json.dump(m, open(mf, 'w'), ensure_ascii=False, indent=1); print(pk, 'gövde', tb, 'kamera', tg, 'üçgen')
    else:
        G = Kova(); duz_govde(G, .32); S_ = Kova(); duz_kamera(S_, 0.0)
        tb = yaz(f'{KOK}/2b/{DOSYA}.glb', 'Video_Kamera', G.parcalar()); tg = yaz(f'{KOK}/2b/{DOSYA}_Gun.glb', 'Video_Kamera_Gun', S_.parcalar())
        mf = f'{KOK}/2b/manifest.json'; m = json.load(open(mf)); mB = json.load(open(f'{KOK}/basit/manifest.json'))
        e = m['names'].setdefault(AD, json.loads(json.dumps(mB['names'][AD]))); e.pop('icon', None)
        kayit(e, {'body': tb, 'gun': tg}, None, [0.0, .34, 0.0]); e.update({'flat2d': True, 'symbol2d': 'kamera'})
        json.dump(m, open(mf, 'w'), ensure_ascii=False, indent=1); print('2b gövde', tb, 'kamera', tg)

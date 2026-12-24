"""2B paket: modelleri harita yüzeyine yatırılmış düz sembollere çevirir (askerî işaret diliyle).
Araçlar şekil sınıfına göre: TNK dikdörtgen, taktik tekerlekli zırhlı (BTR, BMP) elips + kule, tekerlekli araç düz elips, ZMA baklava, ZPT ev biçimi;
pulluklu ve köprücü tank, kurtarıcı, istihkam ve uçaksavar için araç işaretlerinden esinlenen ekler. Kule siyah kare, namlu siyah çizgi.
Askerler: silahına göre "hafif" silah işaretleri (tüfek, makinalı tüfek, tabanca, tanksavar roketatar); silahsız Y figürü. Gruplar birden çok işaret.
Hava ve deniz araçları sade siluet; yapılar, alanlar ve hedefler basit paketin üstten görünümünden.
Kullanım: python3 araclar/yap2b.py basit 2b"""
import json, os, re, sys, math, struct
sys.path.insert(0, os.path.dirname(__file__))
from yap2b_ortak import ucgenle, glb_yaz, parca_yap, yollar, boyanir
KAY, HED = sys.argv[1], sys.argv[2]; KAY_AYR = os.path.join(os.path.dirname(os.path.abspath(KAY)), 'modeller')  # gemi topları ayrıntılı paketteki düğümlerden
m = json.load(open(os.path.join(KAY, 'manifest.json')))
BOYA, SIYAH, BEYAZ, KIZIL = '#8b8f73', '#121518', '#f2f2ee', '#d71920'

# ---- sınıflar ----
TNK = set('M60A3,Challenger 2,M1A1,T-72,T-55,T-62,PT-91,M48A5T2,M60T,T-80,T-90,Merkava,T14 Armata,M60 SARP MONO,M60 SARP DUAL,M60 SHARP-SHOOTER,Leopard2A4 UKSS,M60 UKSS,LEO2T,Leopard 2A4,Leopard 1T,Modernize M60T,CGF_T-64,CGF_LEO1A5,CGF_LEO2A6,CGF_M1A2,CGF_ALTAY,CGF_M60TM_FIRAT,CGF_M60TM_VOLKAN'.split(','))
PULLUK = {'MINE PLOUGH TANK', 'Pulluklu Tank'}; KOPRU = {'TANK WITH SCISSOR BRIDGE', 'Köprücü Tank', 'Armoured Vehicle Launched Bridge'}
ZMA = set('ZMA-FNSS,ACV300,MARDER-1A3,SABER-25,CGF_ARMORED_COMBAT_VEHICLE,Leonidas-2,OWNSHIP_ZPTZMA,Kaplan Silah Taşıyıcı'.split(','))
UCAKSAVAR = {'ZSU-23-4'}
ZPT = set('M113 A1,CGF_M113_A2,GZPT-FNSS,CGF_ADVANCED ARMORED PERSONNEL CARRIER'.split(','))
TTZA = set('Kirpi Sarp Mono,Kirpi Sarp Dual,BTR 60,BTR-80,BTR-90,VAB,Mowag Piranha II,PARS,PARS III 8X8,PARS III 8X8 (RUAG),RUAG,BMP-1,BMP-2,BMP-3,BMP-1P,BRDM,AV8,M1126 Stryker,Kobra-1 Keskin,Kobra-2,Cobra 1,Kirpi-2,Kirpi 1,Vuran,Ejder Yalçın,HIZIR,Amazon,Aktan (Zırhlı),Aktan (Zırhsız),Pars Silah Taşıyıcı,CGF_TTZA,CGF_ASKERI_TEKERLEKLI,CGF_90,Humvee,Jeep Comanche,Panhard VBL,Vuran SarpDual,Vuran SarpMono'.split(','))
OBUS = {'MKE Yavuz T-155'}; KURTAR = {'M-88 Tank Kurtarıcı'}; ISTIHKAM = {'İstihkam Savaş Aracı'}
AMBUL = {'Ambulans', 'Zırhlı Ambulans'}

def ev(W, L):  # ZPT gövdesi: dikdörtgen, önü üçgen; üçgen boyu uzun araçta genişliğe bağlı kalır
    u = -L / 2 + min(L * .4, W * .75); return [(0, -L / 2), (W / 2, u), (W / 2, L / 2), (-W / 2, L / 2), (-W / 2, u)]
ZIRHLI = re.compile(r'z[ıi]rhl[ıi]|(?<!un)armou?red', re.I)
zirhli = lambda ad, k: k in ('ttza', 'amb', 'obus') and bool(ZIRHLI.search(ad))  # silahlı ya da ambulans zırhlılar ZPT gövdesi alır; tekerlekli araçlar (tank taşıyıcı vb.) elips kalır
def sinif(ad, v, kat):
    for k, S in (('pulluk', PULLUK), ('kopru', KOPRU), ('tnk', TNK), ('zma', ZMA), ('usv', UCAKSAVAR), ('zpt', ZPT), ('ttza', TTZA), ('obus', OBUS), ('kurtar', KURTAR), ('istihkam', ISTIHKAM)):
        if ad in S: return k
    if kat in ('Kara araçları', 'Araçlar') or ad.startswith('CGF_') and kat == 'Araçlar': return 'amb' if ad in AMBUL else 'teker'
    if kat == 'Piyade / personel': return 'asker'
    if kat == 'Hava araçları': return 'hava'
    if kat == 'Deniz araçları': return 'deniz'
    return None

# ---- çizim yardımcıları (SVG koordinatı: x sağ, y geri; ileri -y; birim metre) ----
def dik(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def elips(cx, cy, rx, ry, n=40): return [(cx + rx * math.sin(2 * math.pi * i / n), cy - ry * math.cos(2 * math.pi * i / n)) for i in range(n)]
def serit(a, b, w):
    dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1; ox, oy = -dy / L * w / 2, dx / L * w / 2
    return [(a[0] + ox, a[1] + oy), (b[0] + ox, b[1] + oy), (b[0] - ox, b[1] - oy), (a[0] - ox, a[1] - oy)]
def ucgen(a, b, c): return [a, b, c]
def hilal(cx, cy, R, n=28):
    """dış daire R, içte sağa kaymış daire: ağzı sağa açık hilal"""
    r, d = R * .8, R * .42; x = (R * R - r * r + d * d) / (2 * d); y = math.sqrt(max(0, R * R - x * x)); t1 = math.atan2(y, x)
    dis = [(cx + R * math.cos(t1 + (2 * math.pi - 2 * t1) * i / n), cy - R * math.sin(t1 + (2 * math.pi - 2 * t1) * i / n)) for i in range(n + 1)]
    p1 = math.atan2(-y, x - d); p0 = math.atan2(y, x - d); p1 = p1 + 2 * math.pi if p1 < p0 else p1
    ic = [(cx + d + r * math.cos(p1 - (p1 - p0) * i / n), cy - r * math.sin(p1 - (p1 - p0) * i / n)) for i in range(1, n)]
    return dis + ic
def svg_grup(P): return ''.join(f'<path fill="{r}"{f" fill-opacity=\"{al}\"" if al < 1 else ""} d="M ' + ' L '.join(f'{x:.4f} {y:.4f}' for x, y in nk) + ' Z"/>' for r, al, nk in P)

def kule_namlu(px, py, kare, nl, nw, cift=False):
    """kule merkezi (px,py); kare kenarı; namlu kule merkezinden nl metre ileri"""
    P = [(SIYAH, 1, dik(px - kare / 2, py - kare / 2, px + kare / 2, py + kare / 2))]
    for dx in ((-nw * .9, nw * .9) if cift else (0,)): P.append((SIYAH, 1, dik(px + dx - nw / 2, py - nl, px + dx + nw / 2, py)))
    return P

def arac(ad, v, k):
    """gövde, kule ve silah dosyalarına giden çokgenler: {'body':[...], 'turret':[...], 'gun':[...]} ve dönüş noktaları"""
    Ls, _, Ws = v.get('detailedSize_LHW_m') or v.get('bodySize_LHW_m') or [6, 2, 3]; L, W = Ls, Ws
    f = v['files']; tp = v.get('turretPivot') or [0, 0, 0]; gp = v.get('gunPivot') or [0, 0, 0]
    kp = (tp[2], -tp[0])                                    # kule dönüş noktası (svg)
    gpa = (kp[0] + gp[2], kp[1] - gp[0]) if v.get('gunParent') == 'turret' else (gp[2], -gp[0])  # silah dönüş noktası (svg, mutlak)
    kare = min(W, L) * .6; nw = max(.14, W * .1); onu = -L / 2
    G = []; Tt = []; Gn = []
    if k in ('tnk', 'pulluk', 'kopru', 'kurtar', 'istihkam'): G.append((BOYA, 1, dik(-W / 2, -L / 2, W / 2, L / 2)))
    elif zirhli(ad, k): G.append((BOYA, 1, ev(W, L)))
    elif k in ('ttza', 'teker', 'amb', 'obus'): G.append((BOYA, 1, elips(0, 0, W / 2, L / 2)))
    elif k in ('zma', 'usv'): G.append((BOYA, 1, [(0, -L / 2), (W * .62, 0), (0, L / 2), (-W * .62, 0)]))
    elif k == 'zpt': G.append((BOYA, 1, ev(W, L)))
    # kule ve namlu: kule dosyası varsa ona, yoksa silah dosyasına, o da yoksa gövdeye
    silahli = k in ('tnk', 'pulluk', 'zma', 'usv', 'ttza', 'obus') and (f.get('turret') or f.get('gun') or k in ('pulluk',)) or k == 'zpt' and (f.get('turret') or f.get('gun'))  # ZPT: silah kulesi
    if silahli:
        nl_ek = L * (.55 if k == 'obus' else .32); cift = k == 'usv'
        if f.get('turret'):
            c = kp; nl = (c[1] - onu) + nl_ek
            if f.get('gun'):  # kule kare, namlu silah dosyasında
                Tt += kule_namlu(c[0], c[1], kare, 0, nw)[:1]; Gn += kule_namlu(gpa[0], gpa[1], 0, (gpa[1] - onu) + nl_ek, nw, cift)[1:]
            else: Tt += kule_namlu(c[0], c[1], kare, nl, nw, cift)
        elif f.get('gun') and v.get('fixedTurretPivot'):  # ownship: kule gövdede sabit, dönen parça silah dosyasında
            ft = v['fixedTurretPivot']; c = (ft[2], -ft[0])
            if v.get('ownshipGun') == 'ukss':  # ana kule ve top sabit; UKSS küçük kare ve kısa namlu
                G += kule_namlu(c[0], c[1], kare, (c[1] - onu) + nl_ek, nw); Gn += [(BEYAZ, 1, P_) for _, _, P_ in kule_namlu(gpa[0], gpa[1], kare * .34, kare * .8, nw * .7)]  # UKSS beyaz: siyah kule üstünde seçilsin
            else:  # namlu: kare gövdede, namlu kule merkezinden döner
                G += kule_namlu(c[0], c[1], kare, 0, nw)[:1]; Gn += kule_namlu(gpa[0], gpa[1], 0, (gpa[1] - onu) + nl_ek, nw, cift)[1:]
        elif f.get('gun'):
            c = gpa; Gn += kule_namlu(c[0], c[1], kare * (.8 if k == 'ttza' else .55 if k == 'zpt' else 1), (c[1] - onu) + nl_ek * (.7 if k == 'zpt' else 1), nw * (.8 if k == 'zpt' else 1), cift)
        else:
            G += kule_namlu(0, L * .05, kare, (L * .05 - onu) + nl_ek, nw, cift)
    if k == 'pulluk':  # öne iki pulluk çubuğu, ortada namlu boşluğu
        t = L * .07; y0 = onu - t * 1.6
        G += [(SIYAH, 1, dik(-W * .66, y0, -W * .2, y0 + t)), (SIYAH, 1, dik(W * .2, y0, W * .66, y0 + t))]
    if k == 'kopru':  # önde köprü çubuğu ve makaslı köprü işareti
        t = L * .07; G.append((SIYAH, 1, dik(-W * .25, onu - t * .5, W * .25, onu + t * .5))); w = W * .07
        for s in (-1, 1):
            a, b, c, d = (s * W * .32, -L * .3), (s * W * .1, -L * .08), (s * W * .1, L * .08), (s * W * .32, L * .3)
            G += [(SIYAH, 1, serit(a, b, w)), (SIYAH, 1, serit(b, c, w)), (SIYAH, 1, serit(c, d, w))]
    if k == 'istihkam':  # ön dozer bıçağı
        t = L * .08; G.append((SIYAH, 1, dik(-W * .6, onu - t * 1.5, W * .6, onu - t * .5)))
    if k == 'kurtar':  # tank kurtarıcı: tank dikdörtgeni içinde kurtarma işareti (iki yan dikme, üstü kubbeli blok, alt taban çubuğu)
        z = min(W, L) * .78; t = z * .13
        G += [(SIYAH, 1, dik(-z * .5, -z * .36, -z * .5 + t, z * .36)), (SIYAH, 1, dik(z * .5 - t, -z * .36, z * .5, z * .36)),  # yan dikmeler
              (SIYAH, 1, dik(-z * .5, z * .22, z * .5, z * .22 + t))]  # taban çubuğu
        r = z * .27; kub = [(-r, z * .16), (r, z * .16), (r, -z * .1)] + [(r * math.cos(a), -z * .1 - r * .95 * math.sin(a)) for a in [math.pi * q / 16 for q in range(1, 16)]] + [(-r, -z * .1)]
        G.append((SIYAH, 1, kub))  # üstü kubbeli blok
    if k == 'amb':  # beyaz zemin üstünde kızıl hilal
        r = min(W, L) * .3; G += [(BEYAZ, 1, elips(0, 0, r, r, 32)), (KIZIL, 1, hilal(0, 0, r * .78))]
    return {'body': G, 'turret': Tt, 'gun': Gn}, kp, gpa

# ---- askerler: silah işaretleri, 2 m boyunda, ileri yukarı ----
def isaret(tur, cx, cy, h=2.0):
    w = h * .09; tepe = cy - h / 2; dip = cy + h / 2; ok = h * .18; P = []
    def ok_ucu(y): return (BOYA, 1, ucgen((cx, y - ok * .1), (cx + ok * .55, y + ok), (cx - ok * .55, y + ok)))
    if tur == 'silahsiz':  # Y figürü: gövde çizgisi, iki bacak
        orta = cy + h * .12; P += [(BOYA, 1, serit((cx, tepe), (cx, orta), w * 1.2)), (BOYA, 1, serit((cx, orta), (cx - h * .3, dip), w * 1.2)), (BOYA, 1, serit((cx, orta), (cx + h * .3, dip), w * 1.2)), (BOYA, 1, elips(cx, tepe, w * 1.4, w * 1.4, 16))]
        return P
    if tur == 'tabanca': tepe = cy - h * .25
    P += [(BOYA, 1, serit((cx, tepe + ok * .8), (cx, dip), w * 1.2)), ok_ucu(tepe)]
    if tur == 'mt': P.append((BOYA, 1, serit((cx - h * .2, cy + h * .05), (cx + h * .2, cy + h * .05), w)))
    if tur == 'tas':  # tanksavar roketatar: ok ucunun altında geniş bir şapka (^) ve altta kısa çizgi
        y = cy - h * .02; P += [(BOYA, 1, serit((cx - h * .26, y + h * .2), (cx, y), w)), (BOYA, 1, serit((cx, y), (cx + h * .26, y + h * .2), w)), (BOYA, 1, serit((cx - h * .16, dip - h * .12), (cx + h * .16, dip - h * .12), w))]
    if tur == 'bomba': P.append((SIYAH, 1, elips(cx, cy + h * .1, h * .17, h * .17, 20)))
    return P
def asker(ad):
    a = ad.lower(); n = 5 if a.startswith('kisim') or a.startswith('kısım') else 4 if a.startswith('takim') or a.startswith('takım') else 3 if a.startswith('manga') else 2 if a.startswith('ti̇m') or a.startswith('tim') or 'timi' in a else 1
    tur = ('silahsiz' if any(s in a for s in ('silahsız', 'unarmed', 'civilian', 'erkek', 'kadın', 'çocuk')) else 'bomba' if 'bomba' in a else 'tas' if 'tas' in a.split() or 'tas timi' in a else
           'mt' if 'makineli' in a or 'machine' in a or 'type 2' in a else 'tabanca' if 'tabanca' in a else 'tufek')
    h = 1.3 if 'çocuk' in a else 2.0; ara = h * (.75 if tur == 'tas' else .55); P = []
    for i in range(n): P += isaret(tur, (i - (n - 1) / 2) * ara, 0, h)
    return P, tur, n

# ---- hava ve deniz: sade siluetler ----
HAVA_TUR = {}
def hava(ad, v):
    L, _, W = v.get('detailedSize_LHW_m') or [10, 3, 10]; a = ad.lower(); P = []; HAVA_TUR[ad] = 'helikopter'
    if any(s in a for s in ('heli', 'mi ', 'mi-', 'ah', 'lynx', 'nh90', 'atak', 'kamov', 'cobra', 'blackhawk', 'chinook', 'k-50')):
        r = max(L, W) * .5; pw = max(.3, r * .075); P += [(BOYA, 1, elips(0, -L * .12, W * .12 + .5, L * .3)), (BOYA, 1, serit((0, 0), (0, L * .5), max(.25, L * .05)))]  # rotor diski yok, paller vurgulu
        P += [(SIYAH, 1, serit((-r * .95, -L * .12), (r * .95, -L * .12), pw)), (SIYAH, 1, serit((0, -L * .12 - r * .95), (0, -L * .12 + r * .95), pw)), (SIYAH, 1, elips(0, -L * .12, pw * 1.3, pw * 1.3, 20))]
        P += [(SIYAH, 1, serit((-r * .16, L * .5), (r * .16, L * .5), pw * .6))]  # kuyruk rotoru
    elif any(s in a for s in ('drone', 'fpv', 'bombalı', 'serçe')):
        HAVA_TUR[ad] = 'drone'
        r = max(L, W) * .5; w = max(.04, r * .12)
        for s1 in (-1, 1):
            for s2 in (-1, 1): P += [(BOYA, 1, serit((0, 0), (s1 * r * .7, s2 * r * .7), w)), (SIYAH, 1, elips(s1 * r * .7, s2 * r * .7, r * .28, r * .28, 18))]
        P.append((BOYA, 1, elips(0, 0, r * .25, r * .25, 18)))
    elif 'paramotor' in a:
        HAVA_TUR[ad] = 'paramotor'
        P += [(BOYA, 1, elips(0, 0, W / 2, L * .2)), (SIYAH, 1, elips(0, L * .2, .3, .3, 16))]
    else:  # uçak: gövde, kanat, kuyruk
        HAVA_TUR[ad] = 'uçak'; fw = max(.5, W * .1); uav = any(s in a for s in ('iha', 'uav', 'predator', 'heron', 'anka', 'bayraktar', 'keşif'))
        P += [(BOYA, 1, [(0, -L / 2), (fw / 2, -L * .36), (fw / 2, L / 2), (-fw / 2, L / 2), (-fw / 2, -L * .36)])]
        if uav: HAVA_TUR[ad] = 'İHA'
        if uav: P += [(BOYA, 1, dik(-W / 2, -L * .08, W / 2, L * .06)), (BOYA, 1, dik(-W * .16, L * .38, W * .16, L * .46))]
        else: P += [(BOYA, 1, [(0, -L * .2), (W / 2, L * .18), (W / 2, L * .26), (0, L * .14), (-W / 2, L * .26), (-W / 2, L * .18)]), (BOYA, 1, [(0, L * .32), (W * .2, L * .47), (-W * .2, L * .47)])]
    return P
def gemi_ekleri(v):
    """ayrıntılı gemideki top, yakın savunma ve radar düğümleri: [(ad, [x,0,z], svg_parcalar)]; adlar sahada aynı rolü alır (Top* kule gibi döner, Radar döner)"""
    L, _, W = v.get('detailedSize_LHW_m') or [60, 10, 10]; o = []
    b = open(os.path.join(KAY_AYR, v['files']['body']), 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n])
    for d in j['nodes']:
        a = d.get('name', ''); t = d.get('translation', [0, 0, 0])
        if 'mesh' not in d or not a or not re.search(r'^Top|YakinSavunma|RAM|Radar', a): continue
        if re.match(r'^Top', a): P = kule_namlu(0, 0, W * .3, W * .7, W * .07)
        elif re.search(r'YakinSavunma|RAM', a): P = kule_namlu(0, 0, W * .2, W * .3, W * .05, True)
        else: r = W * (.3 if a == 'Radar' else .18); P = [(SIYAH, 1, dik(-r, -W * .035, r, W * .035)), (SIYAH, 1, dik(-W * .06, -W * .06, W * .06, W * .06))]
        o.append((a, [t[0], 0, t[2]], P))
    return o

def deniz(ad, v):
    L, _, W = v.get('detailedSize_LHW_m') or [60, 10, 10]
    return [(BOYA, 1, [(0, -L / 2), (W / 2, -L * .25), (W / 2, L / 2), (-W / 2, L / 2), (-W / 2, -L * .25)]), ('#5b6168', 1, dik(-W * .22, -L * .1, W * .22, L * .2))]  # üst yapı koyu gri: üstündeki siyah radar ve silahlar seçilsin

# ---- yazım ----
TAB = .32; yazilan = {}; m2 = json.loads(json.dumps(m)); topl = 0; say = {}
kul = {v['files']['body'] for v in m['names'].values()}
GERI = {'Aktan (Zırhlı)': 1.2, 'CGF_AKTAN_ARMORED': 1.2}  # 2B'de silah dönüş noktası (ileri, m): öndeki silah geriye alınır
for bol in ('names', 'types'):
    for ad, v in m[bol].items():
        if ad in GERI and v.get('gunPivot'): v = json.loads(json.dumps(v)); v['gunPivot'][0] = GERI[ad]
        kat = v.get('category') or ('Hava araçları' if v['files']['body'].startswith('hava') else 'Araçlar')
        k = sinif(ad, v, kat); e = m2[bol][ad]; f = v['files']; say[k or 'resim'] = say.get(k or 'resim', 0) + 1
        sw = .05
        if k in ('tnk', 'pulluk', 'kopru', 'zma', 'usv', 'zpt', 'ttza', 'teker', 'amb', 'obus', 'kurtar', 'istihkam'):
            P, kp, gpa = arac(ad, v, k)
            for parca, piv in (('body', (0, 0)), ('turret', kp), ('gun', gpa)):
                if f.get(parca) and f[parca] not in yazilan:
                    kk, _ = parca_yap(svg_grup(P[parca]), piv, TAB if parca == 'body' else 0, sw, BOYA); topl += glb_yaz(os.path.splitext(os.path.basename(f[parca]))[0], kk, os.path.join(HED, f[parca])); yazilan[f[parca]] = 1
        elif k in ('asker', 'hava', 'deniz'):
            P = asker(ad)[0] if k == 'asker' else hava(ad, v) if k == 'hava' else deniz(ad, v)
            ek = [(a, t, parca_yap(svg_grup(Pe), (0, 0), TAB + .12, sw, BOYA)[0]) for a, t, Pe in gemi_ekleri(v)] if k == 'deniz' else []
            for parca in ('body', 'turret', 'gun'):
                if f.get(parca) and f[parca] not in yazilan:
                    kk, _ = parca_yap(svg_grup(P if parca == 'body' else []), (0, 0), TAB if k != 'hava' else TAB + .1, sw * (.5 if k == 'asker' else 1), BOYA); topl += glb_yaz(os.path.splitext(os.path.basename(f[parca]))[0], kk, os.path.join(HED, f[parca]), ek if parca == 'body' else ()); yazilan[f[parca]] = 1
        else:  # yapı, alan, hedef: basit paketin üstten görünümü
            ik = v.get('icon')
            if ik:
                svg = open(os.path.join(KAY, ik['svg'])).read()
                G = {g.group(1): (g.group(3), tuple(map(float, g.group(2).split()))) for g in re.finditer(r'<g id="(\w+)" data-pivot="([^"]+)"[^>]*>(.*?)</g>', svg, re.S)}
                for parca, gid in (('body', 'govde'), ('turret', 'kule'), ('gun', 'silah')):
                    if f.get(parca) and f[parca] not in yazilan:
                        grup, piv = G.get(gid, ('', (0, 0)))
                        kk, _ = parca_yap(grup, (0, 0) if parca == 'body' else piv, TAB if parca == 'body' else 0, .045, None); topl += glb_yaz(os.path.splitext(os.path.basename(f[parca]))[0], kk, os.path.join(HED, f[parca])); yazilan[f[parca]] = 1
        if v.get('turretPivot'): e['turretPivot'] = [v['turretPivot'][0], TAB + .07, v['turretPivot'][2]]
        if v.get('gunPivot'): e['gunPivot'] = [v['gunPivot'][0], (.14 if v.get('gunParent') == 'turret' else TAB + .1), v['gunPivot'][2]]
        e.pop('icon', None); e['flat2d'] = True; e['symbol2d'] = k or 'ustten'
        if k == 'asker': e['symbol2d_alt'] = asker(ad)[1] + (f'×{asker(ad)[2]}' if asker(ad)[2] > 1 else '')
        if k == 'hava': e['symbol2d_alt'] = HAVA_TUR.get(ad, 'uçak')
        if zirhli(ad, k): e['symbol2d_alt'] = 'zırhlı'
m2['_conventions']['flat2d'] = '2B paket: harita yuzeyine yatirilmis duz semboller (TNK dikdortgen, TTZA elips, ZMA baklava, ZPT ev, tekerlekli elips; askerler silah isaretiyle). Ayni dosya adlari, kule ve silah donus noktalari; yuzeyler +Y bakar.'
json.dump(m2, open(os.path.join(HED, 'manifest.json'), 'w'), ensure_ascii=False, indent=1)
print(len(yazilan), 'dosya', topl // 1000, 'KB', say)

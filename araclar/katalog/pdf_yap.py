"""Model kataloğu PDF'i: kapak ve içindekiler, sonra kategori kategori, sayfa başına 12 model (4 x 3).
python3 pdf_yap.py <kare klasörü> <çıkış.pdf> <sürüm adı>"""
import json, sys, datetime
from PIL import Image, ImageDraw, ImageFont
KLAS, CIKIS, SURUM = sys.argv[1], sys.argv[2], sys.argv[3]
L = json.load(open('liste_tam.json'))
W, H, M = 1754, 1240, 70                    # A4 yatay, 150 dpi
F = lambda b, s: ImageFont.truetype(f'/usr/share/fonts/truetype/dejavu/DejaVuSans{"-Bold" if b else ""}.ttf', s)
ZEM, MUR, ACC, KOY, ACIK = '#ffffff', '#0b4552', '#7b8f1f', '#1b2a2e', '#5f7378'
ACIKLAMA = {'Ayrıntılı': 'Oyundaki ve 3B sahadaki ayrıntılı modeller (GLB_Paketi_v2).', 'Basit': 'Az üçgenli basit modeller; aynı dosya adları, eksenler ve dönüş noktaları (GLB_Paketi_v2_basit).',
            '2B': 'Harita yüzeyine yatırılmış düz askerî semboller (GLB_Paketi_v2_2B). Mavi taraf renginde gösterilmiştir.'}

# kategorilere göre sayfalar
gruplar = []
for i, u in enumerate(L):
    if not gruplar or gruplar[-1][0] != u['kat']: gruplar.append([u['kat'], []])
    gruplar[-1][1].append(i)
sayfalar = []
for kat, ix in gruplar:
    for j in range(0, len(ix), 12): sayfalar.append((kat, ix[j:j + 12], j // 12 + 1, (len(ix) + 11) // 12))
tarih = datetime.date.today().strftime('%d.%m.%Y')

def ust(d, baslik, no):
    d.rectangle((0, 0, W, 96), fill=MUR); d.text((M, 26), 'Birlik sahası · Model kataloğu', fill='#ffffff', font=F(1, 34))
    d.text((W - M, 30), f'{SURUM} sürüm', fill='#dcf25c', font=F(1, 28), anchor='ra')
    d.text((M, 118), baslik, fill=KOY, font=F(1, 30))
    d.text((W / 2, H - 40), f'{no} / {len(sayfalar) + 1}', fill=ACIK, font=F(0, 20), anchor='mm'); d.text((W - M, H - 40), 'oguzyyilmaz.github.io/birlik-sahasi/indir/', fill=ACIK, font=F(0, 20), anchor='rm')

# kapak
kap = Image.new('RGB', (W, H), ZEM); d = ImageDraw.Draw(kap); ust(d, '', 1)
d.text((M, 170), f'{SURUM} modeller', fill=KOY, font=F(1, 64)); d.text((M, 260), ACIKLAMA[SURUM], fill=KOY, font=F(0, 26))
d.text((M, 310), f'{len(L)} model · {len(sayfalar) + 1} sayfa · {tarih} · düz sahada, 3B görünüm', fill=ACIK, font=F(0, 24))
d.text((M, 400), 'İçindekiler', fill=KOY, font=F(1, 32)); y = 456; s = 2
for kat, ix in gruplar:
    d.text((M, y), kat, fill=KOY, font=F(0, 26)); d.text((M + 560, y), f'{len(ix)} model', fill=ACIK, font=F(0, 26)); d.text((M + 800, y), f'sayfa {s}', fill=ACIK, font=F(0, 26))
    y += 46; s += (len(ix) + 11) // 12
# kapakta örnek kareler
ornek = [i for i, u in enumerate(L) if u['ad'] in ('Altay', 'CGF_ALTAY', 'BMP-3', 'AH-64 Apache', 'Korvet')][:4]
for n, i in enumerate(ornek):
    try: im = Image.open(f'{KLAS}/{i:03d}.jpg').resize((440, 330))
    except FileNotFoundError: continue
    x, y0 = 1180 + (n % 2) * 0 , 170 + n * 0
    kap.paste(im.resize((260, 195)), (1150 + (n % 2) * 280, 400 + (n // 2) * 225))
d.text((1150, 360), 'Örnekler', fill=ACIK, font=F(0, 22))
d.text((M, H - 110), 'Model adları, dosyalar, kule ve silah dönüş noktaları her paketteki manifest.json dosyasındadır. Ölçüler: boy × en × yükseklik (metre).', fill=ACIK, font=F(0, 20))

S = [kap]
CW, CH = (W - 2 * M - 3 * 24) // 4, 300
for no, (kat, ix, a, b) in enumerate(sayfalar, start=2):
    p = Image.new('RGB', (W, H), ZEM); d = ImageDraw.Draw(p); ust(d, kat + (f'  ({a}/{b})' if b > 1 else ''), no)
    for c, i in enumerate(ix):
        u = L[i]; x = M + (c % 4) * (CW + 24); y = 170 + (c // 4) * (CH + 52)
        try: im = Image.open(f'{KLAS}/{i:03d}.jpg')
        except FileNotFoundError: im = Image.new('RGB', (560, 420), '#ccd')
        im = im.resize((CW, int(CW * im.height / im.width))); oy = max(0, (im.height - (CH - 64)) // 2); im = im.crop((0, oy, CW, oy + CH - 64)); p.paste(im, (x, y)); d.rectangle((x, y, x + CW - 1, y + CH - 65), outline='#c9d3d3')
        ad = u['ad']; f = F(1, 22)
        while d.textlength(ad, font=f) > CW and len(ad) > 4: ad = ad[:-2] + '…' if not ad.endswith('…') else ad[:-2] + '…'
        d.text((x, y + CH - 56), ad, fill=KOY, font=f)
        olc = f"{u['L']:.1f} × {u['W']:.1f} × {u['H']:.1f} m".replace('.', ',')
        d.text((x, y + CH - 26), olc + ('' if u['ad'] == u['k'] else f' · {u["k"]}'), fill=ACIK, font=F(0, 16))
    S.append(p)
S[0].save(CIKIS, save_all=True, append_images=S[1:], resolution=150, quality=82)
print(CIKIS, len(S), 'sayfa')

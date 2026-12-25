import json
from openpyxl import Workbook
from openpyxl.drawing.image import Image as XImg
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
from openpyxl.utils import get_column_letter
L=json.load(open('/home/claude/w/kat/liste_tam.json')); m2=json.load(open('/home/claude/birlik-sahasi/2b/manifest.json')); mA=json.load(open('/home/claude/birlik-sahasi/modeller/manifest.json'))
v2=lambda k: m2['names'].get(k) or m2['types'][k]
AD={'tnk':'TNK (tank)','pulluk':'Pulluklu tank','kopru':'Köprücü tank','ttza':'Taktik tekerlekli zırhlı araç (BTR, BMP vb.)','teker':'Tekerlekli araç','amb':'Ambulans','zma':'ZMA (zırhlı muharebe aracı)','usv':'Uçaksavar','zpt':'ZPT (zırhlı personel taşıyıcı)','obus':'Kundağı motorlu obüs','kurtar':'Tank kurtarıcı','istihkam':'İstihkam aracı','deniz':'Gemi'}
ASK={'tufek':'Tüfekli asker','mt':'Makineli tüfekli asker','tabanca':'Tabancalı asker','tas':'TAS (tanksavar) asker','bomba':'Canlı bomba','silahsiz':'Silahsız / sivil'}
ACI={'tnk':'Dikdörtgen gövde, siyah kare kule, siyah namlu','pulluk':'TNK + öne iki pulluk çubuğu','kopru':'Dikdörtgen + ön çubuk + makaslı köprü işareti','ttza':'Elips gövde, kule ve namlu','teker':'Düz elips','amb':'Elips + beyaz zeminde kızıl hilal','zma':'Baklava gövde, kule ve namlu','usv':'Baklava, kule ve çift namlu','zpt':'Ev biçimi; silah kulesi olanlarda kule ve namlu','obus':'Elips, kule ve uzun namlu','kurtar':'Tank dikdörtgeni içinde kurtarma işareti (yan dikmeler, kubbeli blok, taban)','istihkam':'Dikdörtgen + dozer bıçağı','deniz':'Sivri gövde + üst yapı; toplar, yakın savunma silahları ve radarlar ayrı parça (top kule gibi döner, radar döner)'}
def grup(i,u):
    v=v2(u['k']); k=v.get('symbol2d'); alt=v.get('symbol2d_alt','')
    if k=='asker':
        t,_,n=alt.partition('×'); ad=ASK.get(t,t)+(f' ({ {"2":"tim","3":"manga","4":"takım","5":"kısım"}.get(n,n)}: {n} işaret)' if n else '')
        return ('asker',alt),ad,'Hafif silah işareti'+(' (ok)' if t=='tufek' else ' (ok + çizgi)' if t=='mt' else ' (kısa ok)' if t=='tabanca' else ' (ok + şapka + çizgi)' if t=='tas' else ' (ok + siyah daire)' if t=='bomba' else ': Y figürü' if t=='silahsiz' else '')
    if k=='hava': return ('hava',alt),{'uçak':'Uçak','helikopter':'Helikopter','İHA':'İHA','drone':'Drone / FPV','paramotor':'Paramotor'}[alt],{'uçak':'Gövde, ok kanat, kuyruk','helikopter':'Gövde, kuyruk, kalın rotor palleri ve kuyruk rotoru','İHA':'İnce gövde, uzun düz kanat','drone':'Dört kol ve pervane','paramotor':'Kanat yayı ve pilot'}[alt]
    if k=='kamera': return ('kamera',''),'Video kamera','Havada gezen kamera (Hava araçları); tepeden kamera çizimi, hüzme yok'
    if k=='hedef':
        import sys as _s; _s.path.insert(0,'/home/claude/birlik-sahasi/araclar'); import hedef_yap as _h
        t,C=_h.HEDEF[u['k']][1][0]; return ('hedef',u['k']),u['ad'],_h.HEDEF[u['k']][2]+('; tuğla desenli' if any(x=='t' for x,_ in _h.HEDEF[u['k']][1]) else '; çöl kamuflajlı')+' silüet, haritaya yatırılmış'
    if k=='ustten': return ('ustten',u['k']),u['ad'],'Basit paketin üstten görünümü ('+u['kat'].lower()+')'
    if alt=='zırhlı':
        ZAD={'amb':'Zırhlı ambulans','ttza':'Zırhlı taktik tekerlekli araç','teker':'Zırhlı tekerlekli araç','obus':'Zırhlı obüs'}
        ZAC={'amb':'ZPT gövdesi (önü üçgen) + beyaz zeminde kızıl hilal','ttza':'ZPT gövdesi (önü üçgen), kule ve namlu','teker':'ZPT gövdesi (önü üçgen)','obus':'ZPT gövdesi, kule ve uzun namlu'}
        return (k,'z'),ZAD[k],ZAC[k]
    return (k,''),AD[k],ACI[k]
G={}
for i,u in enumerate(L):
    g,ad,ac=grup(i,u); G.setdefault(g,{'ad':ad,'ac':ac,'i':i,'L':[]})['L'].append(u)
_M2=json.load(open('/home/claude/birlik-sahasi/2b/manifest.json'))
for d in G.values():  # grubun örneği: kulesi duran ilk üye (yoksa ilk üye)
    for u in d['L']:
        v_=_M2['names'].get(u['k']) or _M2['types'][u['k']]
        if v_['files'].get('turret'): d['i']=next(i for i,x in enumerate(L) if x['k']==u['k']); break
json.dump([d['i'] for d in G.values()],open('temsil.json','w'))
INCE=Side(style='thin',color='C9D3D3'); KEN=Border(top=INCE,bottom=INCE,left=INCE,right=INCE)
BAS=Font(name='Arial',bold=True,color='FFFFFF',size=11); NOR=Font(name='Arial',size=10); KAL=Font(name='Arial',size=10,bold=True); DIM=Font(name='Arial',size=9,color='5F7378')
def baslik(ws,cols,w):
    for c,(t,wd) in enumerate(zip(cols,w),1):
        x=ws.cell(1,c,t); x.font=BAS; x.fill=PatternFill('solid',fgColor='0B4552'); x.alignment=Alignment(vertical='center',horizontal='left',wrap_text=True); x.border=KEN; ws.column_dimensions[get_column_letter(c)].width=wd
    ws.row_dimensions[1].height=26; ws.freeze_panes='A2'
wb=Workbook(); ws0=wb.active; ws0.title='Taraf renkleri'
import math, openpyxl as _ox
BASF=PatternFill('solid',fgColor='0B4552')
KUL=_ox.load_workbook('/home/claude/w/yorum/k.xlsx')['Semboller']
DEG={KUL.cell(r,5).value:KUL.cell(r,9).value for r in range(3,KUL.max_row+1) if KUL.cell(r,5).value}
DEG['Tekerlekli araç']='(Zırhlı tekerlekli araç satırına) '+(DEG.pop('Zırhlı tekerlekli araç',None) or '')
YAP={'Zırhlı taktik tekerlekli araç':'2B\'de silahın dönüş noktası geriye alındı (ön uçtan gövdenin ön omzuna).',
     'Tekerlekli araç':'Zırhlı Tank Taşıyıcı bu satıra alındı: artık tekerlekli araç gibi düz elips.',
     'Tank kurtarıcı':'Vinç kolu kaldırıldı; tank dikdörtgeni içinde gönderdiğiniz örnekteki kurtarma işareti (iki yan dikme, üstü kubbeli blok, alt taban çubuğu).',
     'Helikopter':'Rotor diski kaldırıldı; paller kalınlaştı, kuyruk rotoru eklendi.',
     'Gemi':'Not alındı; gerçek boyunda kalıyor. Ayrıntılı modeldeki toplar, yakın savunma silahları ve radarlar 2B\'ye eklendi.',
     'ZPT (zırhlı personel taşıyıcı)':'Silah kulesi 2B\'ye eklendi (M113 A1, M113 A2, GZPT-FNSS, Gelişmiş ZPT); kule dönüyor ve hasar alabiliyor.',
     'Helikopter Hedefi':'Tank hedefleri çalışmanızı paylaşırsanız hedef sembollerini ona göre düzenleriz.'}
for _a in ('Tank Cephe Hedefi','Sütre Gerisindeki Tank Cephe Hedefi','Tank Geniş Cephe Hedefi','Tank Kule Hedefi','Helikopter Hedefi'): YAP[_a]='Paylaştığınız PDF\'e göre yeniden çizildi: gerçek ölçüde, kamuflaj desenli silüet (basit 3B pano ve 2B).'
YAP['Video kamera']='Yeni: gönderdiğiniz kamera havada gezen hava aracı olarak eklendi (sehpa yok, sahada 4 m yükseklikte uçar, tek parça döner). 2B hüzme kaldırıldı. Ayrıntılı (doku renkleri malzemeye aktarıldı), basit ve 2B.'
for _a in ('ZMA Cephe Hedefi','ZMA Geniş Cephe Hedefi','Kamyon Cephe Hedefi','Tanksavar Hedefi','Avcı Hedefi','Terörist Unsur Barınağı Hedefi','Beton Barikat Hedefi','Bina İçerisinde Terörist Hedefi'): YAP[_a]='Yeni: PDF\'teki ölçüyle basit 3B pano ve 2B sembol olarak eklendi (ayrıntılı modeli yok).'
# --- 1. sayfa: tek örnek, dört taraf, dört durum ---
ws0.column_dimensions['A'].width=26
for c in 'BCDE': ws0.column_dimensions[c].width=20.5
ws0.column_dimensions['F'].width=40
ws0['A1']='Taraf renkleri ve durumlar'; ws0['A1'].font=Font(name='Arial',bold=True,size=14)
ws0['A2']='Örnek: T-72 (TNK sembolü). "Semboller" sayfasındaki bütün semboller renksiz gösterilmiştir; sahada taraf seçilince boyalı yüzey bu renklere döner.'; ws0['A2'].font=DIM
for c,t in enumerate(['Taraf','Sağlam','Kule hasarlı','Gövde hasarlı','İmha','Sahada'],1):
    x=ws0.cell(4,c,t); x.font=BAS; x.fill=BASF; x.border=KEN; x.alignment=Alignment(vertical='center',horizontal='center' if 2<=c<=5 else 'left')
ws0.row_dimensions[4].height=22
SAT=[('Dost','mavi','00A8DC',0,'"Mavi" düğmesi'),('Düşman','kırmızı','E8302A',4,'"Kırmızı" düğmesi'),('Tarafsız','yeşil','1FAF3A',8,'"Yeşil" düğmesi'),('Renksiz','kendi rengi','6B6F55',12,'"Kendi rengi"; "Semboller" sayfası bu görünümle')]
for k,(ad,renk,hx,j0,nt) in enumerate(SAT):
    r=5+k; ws0.row_dimensions[r].height=110
    x=ws0.cell(r,1,f'{ad} ({renk})'); x.font=Font(name='Arial',bold=True,size=12,color='FFFFFF'); x.fill=PatternFill('solid',fgColor=hx); x.alignment=Alignment(vertical='center',indent=1); x.border=KEN
    for j in range(4):
        im=XImg(f'ornk4/004_{j0+j}.jpg'); im.width=im.height=140; ws0.add_image(im,f'{"BCDE"[j]}{r}'); ws0.cell(r,2+j).border=KEN
    x=ws0.cell(r,6,nt); x.font=NOR; x.alignment=Alignment(vertical='center',wrap_text=True); x.border=KEN
for k,t in enumerate(['Kule (ve kuleye bağlı silah) yalnızca sağlam ya da hasarlı olur; kulesi gövdede sabit olan ownship\'lerde (M60A3, Leopard 2A4, UKSS ve SARP\'lı modeller vb.) bu durum dönen silaha uygulanır; hasarlı kulenin içi boştur, yalnız çerçevesi kalır. Bütün paketlerde (ayrıntılı, basit, 2B) böyledir.',
 'Gövde: hasarlıda kendi renginde %60 opaklık, imhada %10 opaklık; ikisinde de koyu çerçeve kalır. Opaklık 3B sahanın ayarlarından değiştirilebilir. "İmha" sütunu: gövde imha, kule hasarlı.',
 'Taraf renkleri net ve opaktır (NATO sembol renklerine yakın): dost #00A8DC, düşman #E8302A, tarafsız #1FAF3A. Bütün paketlerde aynıdır.',
 'Renksiz nesneler (bina, yol, ağaç vb.) taraf seçilse de kendi renginde kalır.']):
    ws0.cell(10+k,1,t).font=DIM
# --- 2. sayfa: semboller ---
ws=wb.create_sheet('Semboller')
basl=['İkon','Sağlam','Kule hasarlı','Gövde hasarlı','İmha','Sembol','Çizim','Kullanan tipler','Adet','Değerlendirmeler','Yapılan']; gen=[15,16.5,16.5,16.5,16.5,26,26,70,7,30,34]
for c,(t,wd) in enumerate(zip(basl,gen),1):
    for rr in (1,2):
        x=ws.cell(rr,c); x.font=BAS; x.fill=BASF; x.border=KEN; x.alignment=Alignment(vertical='center',horizontal='center' if 2<=c<=5 else 'left',wrap_text=True)
    ws.column_dimensions[get_column_letter(c)].width=wd
    if 2<=c<=5: ws.cell(2,c,t)
    else: ws.cell(1,c,t); ws.merge_cells(start_row=1,start_column=c,end_row=2,end_column=c)
ws.cell(1,2,'Haritada (renksiz; renkler için "Taraf renkleri" sayfası)'); ws.merge_cells('B1:E1')
ws.row_dimensions[1].height=30; ws.row_dimensions[2].height=22; ws.freeze_panes='B3'
M2=json.load(open('/home/claude/birlik-sahasi/2b/manifest.json'))
_GL=list(G.items()); _hd=[x for x in _GL if x[0][0]=='hedef']; _i0=min(i for i,x in enumerate(_GL) if x[0][0]=='hedef'); _GL=[x for x in _GL if x[0][0]!='hedef']; _GL[_i0:_i0]=_hd; G=dict(_GL)  # hedefler bir arada
import struct
def ekdugum(f):  # gövde dosyasında top/radar gibi ayrı düğümler (gemiler)
    b=open('/home/claude/birlik-sahasi/2b/'+f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); return sum('mesh' in d for d in j['nodes'])>1
def dolu(f):  # 2B GLB'de çizilmiş üçgen var mı
    b=open('/home/claude/birlik-sahasi/2b/'+f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n])
    A=j['accessors']; return any(max(x-y for x,y in zip(A[p['attributes']['POSITION']]['max'],A[p['attributes']['POSITION']]['min']))>.01 for m_ in j.get('meshes',[]) for p in m_['primitives'])  # boş yer tutucu üçgen sayılmaz
r=3; yazilan=0
for g,d in G.items():
    if d['ad'] not in DEG and d['ad'] not in ('Zırhlı tekerlekli araç',) and g[0] not in ('hedef','kamera'): continue  # kullanıcının çıkardığı alan/hat satırları
    v=M2['names'].get(L[d['i']]['k']) or M2['types'][L[d['i']]['k']]; kuleli=any(dolu(v['files'][p]) for p in ('turret','gun') if v['files'].get(p)) or ekdugum(v['files']['body'])
    im=XImg(f"ikon_renksiz/{d['i']:03d}.png"); im.width=im.height=96; ws.add_image(im,f'A{r}')
    for j in range(4):
        c=2+j; ws.cell(r,c).border=KEN
        if j==1 and not kuleli:
            x=ws.cell(r,c,'kule yok'); x.font=DIM; x.alignment=Alignment(horizontal='center',vertical='center'); continue
        im=XImg(f"durk4/{d['i']:03d}_{j}.jpg"); im.width=im.height=112; ws.add_image(im,f'{get_column_letter(c)}{r}')
    tipler=', '.join(f"{u['ad']}" + ('' if u['ad']==u['k'] else f"  ({u['k']})") for u in d['L'])
    for c,val,f in ((6,d['ad'],KAL),(7,d['ac'],NOR),(8,tipler,NOR),(9,len(d['L']),NOR),(10,DEG.get(d['ad']),NOR),(11,YAP.get(d['ad']),NOR)):
        x=ws.cell(r,c,val); x.font=f; x.alignment=Alignment(vertical='top',wrap_text=True); x.border=KEN
    ws.cell(r,1).border=KEN
    ws.row_dimensions[r].height=max(88,13.5*math.ceil(len(tipler)/72)+8); r+=1; yazilan+=1
ws.cell(r,8,'Toplam').font=KAL; ws.cell(r,9,f'=SUM(I3:I{r-1})').font=KAL
ws.cell(r+2,1,'İkonlar 2B paketin GLB dosyalarından tepeden çizilmiştir; durum kareleri 3B sahada haritanın üstünden çekilmiştir. Kaynak: oguzyyilmaz.github.io/birlik-sahasi/indir/').font=DIM
wb.save('/home/claude/w/xl/Karasim_2D_Sembol.xlsx'); print(yazilan,'sembol satırı')
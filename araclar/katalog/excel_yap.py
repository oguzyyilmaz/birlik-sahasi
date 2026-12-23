import json
from openpyxl import Workbook
from openpyxl.drawing.image import Image as XImg
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
from openpyxl.utils import get_column_letter
L=json.load(open('/home/claude/w/kat/liste_tam.json')); m2=json.load(open('/home/claude/birlik-sahasi/2b/manifest.json')); mA=json.load(open('/home/claude/birlik-sahasi/modeller/manifest.json'))
v2=lambda k: m2['names'].get(k) or m2['types'][k]
AD={'tnk':'TNK (tank)','pulluk':'Pulluklu tank','kopru':'Köprücü tank','ttza':'Taktik tekerlekli zırhlı araç (BTR, BMP vb.)','teker':'Tekerlekli araç','amb':'Ambulans','zma':'ZMA (zırhlı muharebe aracı)','usv':'Uçaksavar','zpt':'ZPT (zırhlı personel taşıyıcı)','obus':'Kundağı motorlu obüs','kurtar':'Tank kurtarıcı','istihkam':'İstihkam aracı','deniz':'Gemi'}
ASK={'tufek':'Tüfekli asker','mt':'Makineli tüfekli asker','tabanca':'Tabancalı asker','tas':'TAS (tanksavar) asker','bomba':'Canlı bomba','silahsiz':'Silahsız / sivil'}
ACI={'tnk':'Dikdörtgen gövde, siyah kare kule, siyah namlu','pulluk':'TNK + öne iki pulluk çubuğu','kopru':'Dikdörtgen + ön çubuk + makaslı köprü işareti','ttza':'Elips gövde, kule ve namlu','teker':'Düz elips','amb':'Elips + beyaz zeminde kızıl hilal','zma':'Baklava gövde, kule ve namlu','usv':'Baklava, kule ve çift namlu','zpt':'Ev biçimi','obus':'Elips, kule ve uzun namlu','kurtar':'Dikdörtgen + vinç kolu','istihkam':'Dikdörtgen + dozer bıçağı','deniz':'Sivri gövde + üst yapı'}
def grup(i,u):
    v=v2(u['k']); k=v.get('symbol2d'); alt=v.get('symbol2d_alt','')
    if k=='asker':
        t,_,n=alt.partition('×'); ad=ASK.get(t,t)+(f' ({ {"2":"tim","3":"manga","4":"takım","5":"kısım"}.get(n,n)}: {n} işaret)' if n else '')
        return ('asker',alt),ad,'Hafif silah işareti'+(' (ok)' if t=='tufek' else ' (ok + çizgi)' if t=='mt' else ' (kısa ok)' if t=='tabanca' else ' (ok + şapka + çizgi)' if t=='tas' else ' (ok + siyah daire)' if t=='bomba' else ': Y figürü' if t=='silahsiz' else '')
    if k=='hava': return ('hava',alt),{'uçak':'Uçak','helikopter':'Helikopter','İHA':'İHA','drone':'Drone / FPV','paramotor':'Paramotor'}[alt],{'uçak':'Gövde, ok kanat, kuyruk','helikopter':'Gövde, kuyruk, saydam rotor diski','İHA':'İnce gövde, uzun düz kanat','drone':'Dört kol ve pervane','paramotor':'Kanat yayı ve pilot'}[alt]
    if k=='ustten': return ('ustten',u['k']),u['ad'],'Basit paketin üstten görünümü ('+u['kat'].lower()+')'
    if alt=='zırhlı':
        ZAD={'amb':'Zırhlı ambulans','ttza':'Zırhlı taktik tekerlekli araç','teker':'Zırhlı tekerlekli araç','obus':'Zırhlı obüs'}
        ZAC={'amb':'ZPT gövdesi (önü üçgen) + beyaz zeminde kızıl hilal','ttza':'ZPT gövdesi (önü üçgen), kule ve namlu','teker':'ZPT gövdesi (önü üçgen)','obus':'ZPT gövdesi, kule ve uzun namlu'}
        return (k,'z'),ZAD[k],ZAC[k]
    return (k,''),AD[k],ACI[k]
G={}
for i,u in enumerate(L):
    g,ad,ac=grup(i,u); G.setdefault(g,{'ad':ad,'ac':ac,'i':i,'L':[]})['L'].append(u)
json.dump([d['i'] for d in G.values()],open('temsil.json','w'))
INCE=Side(style='thin',color='C9D3D3'); KEN=Border(top=INCE,bottom=INCE,left=INCE,right=INCE)
BAS=Font(name='Arial',bold=True,color='FFFFFF',size=11); NOR=Font(name='Arial',size=10); KAL=Font(name='Arial',size=10,bold=True); DIM=Font(name='Arial',size=9,color='5F7378')
def baslik(ws,cols,w):
    for c,(t,wd) in enumerate(zip(cols,w),1):
        x=ws.cell(1,c,t); x.font=BAS; x.fill=PatternFill('solid',fgColor='0B4552'); x.alignment=Alignment(vertical='center',horizontal='left',wrap_text=True); x.border=KEN; ws.column_dimensions[get_column_letter(c)].width=wd
    ws.row_dimensions[1].height=26; ws.freeze_panes='A2'
wb=Workbook(); ws0=wb.active; ws0.title='Taraf renkleri'
import math
BASF=PatternFill('solid',fgColor='0B4552')
# --- örnek sayfası: tek sembol, üç taraf rengi ve renksiz; her biri üç durumda ---
ws0.column_dimensions['A'].width=30
for c in 'BCD': ws0.column_dimensions[c].width=20.5
ws0.column_dimensions['E'].width=46
ws0['A1']='Taraf renkleri ve durumlar'; ws0['A1'].font=Font(name='Arial',bold=True,size=14)
ws0['A2']='Örnek: M60A3 (TNK sembolü). Tablodaki bütün semboller renksiz gösterilmiştir; sahada taraf seçilince boyalı yüzey bu renklere döner.'; ws0['A2'].font=DIM
for c,t in enumerate(['Taraf','Sağlam','Hasarlı (%60)','İmha (%10)','Not'],1):
    x=ws0.cell(4,c,t); x.font=BAS; x.fill=BASF; x.border=KEN; x.alignment=Alignment(vertical='center',horizontal='center' if 2<=c<=4 else 'left')
ws0.row_dimensions[4].height=22
SAT=[('Dost','mavi','3D5C80',0,'Sahada "Mavi" düğmesi'),('Düşman','kırmızı','84453A',3,'Sahada "Kırmızı" düğmesi'),('Tarafsız','yeşil','3E7040',6,'Sahada "Yeşil" düğmesi'),('Renksiz','kendi rengi','6B6F55',9,'Sahada "Kendi rengi"; tablonun geri kalanı bu görünümle')]
for k,(ad,renk,hx,j0,nt) in enumerate(SAT):
    r=5+k; ws0.row_dimensions[r].height=110
    x=ws0.cell(r,1,f'{ad} ({renk})'); x.font=Font(name='Arial',bold=True,size=12,color='FFFFFF'); x.fill=PatternFill('solid',fgColor=hx); x.alignment=Alignment(vertical='center',indent=1); x.border=KEN
    for j in range(3):
        im=XImg(f'ornk/001_{j0+j}.jpg'); im.width=im.height=140; ws0.add_image(im,f'{"BCD"[j]}{r}'); ws0.cell(r,2+j).border=KEN
    x=ws0.cell(r,5,nt); x.font=NOR; x.alignment=Alignment(vertical='center',wrap_text=True); x.border=KEN
for k,t in enumerate(['Hasarlı: kendi renginde %60 opaklık; imha: %10 opaklık. İkisinde de koyu çerçeve kalır. Opaklık 3B sahanın ayarlarından değiştirilebilir.',
 'Sahada hasar parça parça verilir (gövde, kule, silah, rotor); kareler bütün parçalar aynı durumdayken çekilmiştir.',
 'Renksiz nesneler (bina, yol, ağaç vb.) taraf seçilse de kendi renginde kalır.']):
    ws0.cell(10+k,1,t).font=DIM
# --- semboller ---
ws=wb.create_sheet('Semboller')
basl=['İkon','Sağlam','Hasarlı (%60)','İmha (%10)','Sembol','Çizim','Kullanan tipler','Adet']; gen=[15,16.5,16.5,16.5,28,28,90,7]
for c,(t,wd) in enumerate(zip(basl,gen),1):
    for rr in (1,2):
        x=ws.cell(rr,c); x.font=BAS; x.fill=BASF; x.border=KEN; x.alignment=Alignment(vertical='center',horizontal='center' if 2<=c<=4 else 'left',wrap_text=True)
    ws.column_dimensions[get_column_letter(c)].width=wd
    if 2<=c<=4: ws.cell(2,c,t)
    else: ws.cell(1,c,t); ws.merge_cells(start_row=1,start_column=c,end_row=2,end_column=c)
ws.cell(1,2,'Haritada (renksiz; renkler için "Taraf renkleri" sayfası)'); ws.merge_cells('B1:D1')
ws.row_dimensions[1].height=30; ws.row_dimensions[2].height=22; ws.freeze_panes='B3'
r=3
for g,d in G.items():
    im=XImg(f"ikon_renksiz/{d['i']:03d}.png"); im.width=im.height=96; ws.add_image(im,f'A{r}')
    for j in range(3):
        im=XImg(f"durk_r/{d['i']:03d}_{j}.jpg"); im.width=im.height=112; ws.add_image(im,f'{get_column_letter(2+j)}{r}'); ws.cell(r,2+j).border=KEN
    tipler=', '.join(f"{u['ad']}" + ('' if u['ad']==u['k'] else f"  ({u['k']})") for u in d['L'])
    for c,val,f in ((5,d['ad'],KAL),(6,d['ac'],NOR),(7,tipler,NOR),(8,len(d['L']),NOR)):
        x=ws.cell(r,c,val); x.font=f; x.alignment=Alignment(vertical='top',wrap_text=True); x.border=KEN
    ws.cell(r,1).border=KEN
    ws.row_dimensions[r].height=max(88,13.5*math.ceil(len(tipler)/92)+8); r+=1
ws.cell(r,7,'Toplam').font=KAL; ws.cell(r,8,f'=SUM(H3:H{r-1})').font=KAL
ws.cell(r+2,1,'İkonlar 2B paketin GLB dosyalarından tepeden çizilmiştir; durum kareleri 3B sahada haritanın üstünden çekilmiştir. Üç sürümün haritadaki görünümü "Tüm modeller" sayfasındadır. Kaynak: oguzyyilmaz.github.io/birlik-sahasi/indir/').font=DIM
ws2=wb.create_sheet('Tüm modeller')
baslik(ws2,['İkon','Ayrıntılı (haritada)','Basit (haritada)','2B (haritada)','Model adı','Teknik ad','Kategori','2B sembol','Boy (m)','En (m)','Yükseklik (m)','GLB dosyaları'],[15,32,32,32,28,28,18,30,9,9,12,44])
for n,u in enumerate(L):
    r=n+2; ws2.row_dimensions[r].height=126; im=XImg(f'ikon_renksiz/{n:03d}.png'); im.width=im.height=96; ws2.add_image(im,f'A{r}')
    for c,pk in (('B','ayr'),('C','basit'),('D','2b')):
        im=XImg(f'har/{pk if pk!='2b' else '2b_r'}/{n:03d}.jpg'); im.width,im.height=216,162; ws2.add_image(im,f'{c}{r}'); ws2[f'{c}{r}'].border=KEN
    v=mA['names'].get(u['k']) or mA['types'][u['k']]; g,ad,ac=grup(n,u)
    for c,val in enumerate([u['ad'],u['k'],u['kat'],ad,round(u['L'],2),round(u['W'],2),round(u['H'],2),'\n'.join(v['files'].values())],5):
        x=ws2.cell(r,c,val); x.font=KAL if c==5 else NOR; x.alignment=Alignment(vertical='top',wrap_text=True); x.border=KEN
        if c in (9,10,11): x.number_format='0.00'
    ws2.cell(r,1).border=KEN
ws2.auto_filter.ref=f'E1:L{len(L)+1}'
wb.save('/home/claude/w/xl/Birlik_2B_semboller.xlsx'); print(len(G),'sembol satırı',len(L),'model')

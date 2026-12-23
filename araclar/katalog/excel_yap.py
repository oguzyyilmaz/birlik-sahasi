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
wb=Workbook(); ws=wb.active; ws.title='Semboller'
import math
BASF=PatternFill('solid',fgColor='0B4552'); DOST=PatternFill('solid',fgColor='3D5C80'); DUS=PatternFill('solid',fgColor='84453A')
basl=['İkon']+['Sağlam','Hasarlı (%60)','İmha (%10)']*2+['Sembol','Çizim','Kullanan tipler','Adet']; gen=[15]+[16.5]*6+[28,26,80,7]
for c,(t,wd) in enumerate(zip(basl,gen),1):
    for rr in (1,2):
        x=ws.cell(rr,c); x.font=BAS; x.fill=BASF; x.border=KEN; x.alignment=Alignment(vertical='center',horizontal='center' if 2<=c<=7 else 'left',wrap_text=True)
    ws.column_dimensions[get_column_letter(c)].width=wd
    if 2<=c<=7: ws.cell(2,c,t); ws.cell(2,c).fill=DOST if c<=4 else DUS
    else: ws.cell(1,c,t); ws.merge_cells(start_row=1,start_column=c,end_row=2,end_column=c)
ws.cell(1,2,'Dost (mavi)'); ws.merge_cells('B1:D1'); ws.cell(1,5,'Düşman (kırmızı)'); ws.merge_cells('E1:G1')
ws['B1'].fill=DOST; ws['E1'].fill=DUS
ws.row_dimensions[1].height=22; ws.row_dimensions[2].height=22; ws.freeze_panes='B3'
r=3
for g,d in G.items():
    im=XImg(f"ikon_mavi/{d['i']:03d}.png"); im.width=im.height=96; ws.add_image(im,f'A{r}')
    for j in range(6):
        im=XImg(f"durk/{d['i']:03d}_{j}.jpg"); im.width=im.height=112; ws.add_image(im,f'{get_column_letter(2+j)}{r}'); ws.cell(r,2+j).border=KEN
    tipler=', '.join(f"{u['ad']}" + ('' if u['ad']==u['k'] else f"  ({u['k']})") for u in d['L'])
    for c,val,f in ((8,d['ad'],KAL),(9,d['ac'],NOR),(10,tipler,NOR),(11,len(d['L']),NOR)):
        x=ws.cell(r,c,val); x.font=f; x.alignment=Alignment(vertical='top',wrap_text=True); x.border=KEN
    ws.cell(r,1).border=KEN
    ws.row_dimensions[r].height=max(88,13.5*math.ceil(len(tipler)/82)+8); r+=1
ws.cell(r,10,'Toplam').font=KAL; ws.cell(r,11,f'=SUM(K3:K{r-1})').font=KAL
for k,t in enumerate(['Taraf: dost mavi, düşman kırmızı. Renksiz nesneler (bina, yol, ağaç vb.) iki tarafta aynı görünür.',
 'Durum: sağlam tam dolu; hasarlı kendi renginde %60 opaklık, imha %10 opaklık; ikisinde de koyu çerçeve kalır. Opaklık 3B sahanın ayarlarından değiştirilebilir.',
 'Sahada hasar parça parça verilir (gövde, kule, silah, rotor); buradaki kareler bütün parçalar aynı durumdayken çekilmiştir.',
 'İkonlar 2B paketin GLB dosyalarından tepeden çizilmiştir; durum kareleri 3B sahada haritanın üstünden çekilmiştir. Üç sürümün haritadaki görünümü "Tüm modeller" sayfasındadır. Kaynak: oguzyyilmaz.github.io/birlik-sahasi/indir/']):
    ws.cell(r+2+k,1,t).font=DIM
ws2=wb.create_sheet('Tüm modeller')
baslik(ws2,['İkon','Ayrıntılı (haritada)','Basit (haritada)','2B (haritada)','Model adı','Teknik ad','Kategori','2B sembol','Boy (m)','En (m)','Yükseklik (m)','GLB dosyaları'],[15,32,32,32,28,28,18,30,9,9,12,44])
for n,u in enumerate(L):
    r=n+2; ws2.row_dimensions[r].height=126; im=XImg(f'ikon_mavi/{n:03d}.png'); im.width=im.height=96; ws2.add_image(im,f'A{r}')
    for c,pk in (('B','ayr'),('C','basit'),('D','2b')):
        im=XImg(f'har/{pk}/{n:03d}.jpg'); im.width,im.height=216,162; ws2.add_image(im,f'{c}{r}'); ws2[f'{c}{r}'].border=KEN
    v=mA['names'].get(u['k']) or mA['types'][u['k']]; g,ad,ac=grup(n,u)
    for c,val in enumerate([u['ad'],u['k'],u['kat'],ad,round(u['L'],2),round(u['W'],2),round(u['H'],2),'\n'.join(v['files'].values())],5):
        x=ws2.cell(r,c,val); x.font=KAL if c==5 else NOR; x.alignment=Alignment(vertical='top',wrap_text=True); x.border=KEN
        if c in (9,10,11): x.number_format='0.00'
    ws2.cell(r,1).border=KEN
ws2.auto_filter.ref=f'E1:L{len(L)+1}'
wb.save('/home/claude/w/xl/Birlik_2B_semboller.xlsx'); print(len(G),'sembol satırı',len(L),'model')

"""2B GLB'lerden tepeden ikon PNG'leri: gövde + kule (turretPivot) + silah (gunPivot); boya malzemesi takım rengine."""
import json, struct, os, sys, math
from PIL import Image, ImageDraw
K='/home/claude/birlik-sahasi/2b/'; OUT=sys.argv[1]; RENK=tuple(int(sys.argv[2][i:i+2],16) for i in (0,2,4)); BOY=int(sys.argv[3]) if len(sys.argv)>3 else 160
m=json.load(open(K+'manifest.json'))
def oku(f):
    b=open(K+f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); bo=20+n+8; B=b[bo:]
    tri=[]
    for nd in [n for n in j['nodes'] if 'mesh' in n]:  # her düğüm kendi konumunda (gemi topları, radarlar)
     to=nd.get('translation',[0,0,0])
     for pr in j['meshes'][nd['mesh']]['primitives']:
        mt=j['materials'][pr['material']]; c=mt['pbrMetallicRoughness']['baseColorFactor']
        if mt['name']=='boya': col=RENK+(int(255*c[3]),)
        else: col=tuple(int(255*(x*12.92 if x<=.0031308 else 1.055*x**(1/2.4)-.055)) for x in c[:3])+(int(255*c[3]),)
        a=j['accessors'][pr['attributes']['POSITION']]; v=j['bufferViews'][a['bufferView']]; P=struct.unpack_from('<%df'%(a['count']*3),B,v['byteOffset'])
        a=j['accessors'][pr['indices']]; v=j['bufferViews'][a['bufferView']]; I=struct.unpack_from('<%dI'%a['count'],B,v['byteOffset'])
        for t in range(0,len(I),3):
            q=[(P[3*i]+to[0],P[3*i+1]+to[1],P[3*i+2]+to[2]) for i in I[t:t+3]]; tri.append((sum(p[1] for p in q)/3,col,q))
    return tri
def model(v):
    f=v['files']; T=[]
    for y,c,q in oku(f['body']): T.append((y,c,[(p[0],p[2]) for p in q]))
    tp=v.get('turretPivot') or [0,0,0]; gp=v.get('gunPivot') or [0,0,0]
    if f.get('turret'):
        for y,c,q in oku(f['turret']): T.append((y+tp[1],c,[(p[0]+tp[0],p[2]+tp[2]) for p in q]))
    if f.get('gun'):
        o=(tp[0]+gp[0],tp[1]+gp[1],tp[2]+gp[2]) if v.get('gunParent')=='turret' else gp
        for y,c,q in oku(f['gun']): T.append((y+o[1],c,[(p[0]+o[0],p[2]+o[2]) for p in q]))
    return sorted(T,key=lambda t:t[0])
def ciz(T,dosya):
    xs=[p[1] for t in T for p in t[2]]; ys=[-p[0] for t in T for p in t[2]]  # ekran: sağ=z, yukarı=ileri(x)
    x0,x1,y0,y1=min(xs),max(xs),min(ys),max(ys); S=4*BOY; pad=.08*S; sc=(S-2*pad)/max(x1-x0,y1-y0,1e-3)
    ox=S/2-(x0+x1)/2*sc; oy=S/2-(y0+y1)/2*sc
    im=Image.new('RGBA',(S,S),(0,0,0,0))
    for y,c,q in T:
        lay=Image.new('RGBA',(S,S),(0,0,0,0)) if c[3]<255 else None; d=ImageDraw.Draw(lay or im)
        d.polygon([(p[1]*sc+ox,-p[0]*sc+oy) for p in q],fill=c if lay is None else c)
        if lay: im=Image.alpha_composite(im,lay)
    im.resize((BOY,BOY),Image.LANCZOS).save(dosya)
L=json.load(open('/home/claude/w/kat/liste_tam.json')); os.makedirs(OUT,exist_ok=True)
for i,u in enumerate(L):
    v=m['names'].get(u['k']) or m['types'][u['k']]; ciz(model(v),f'{OUT}/{i:03d}.png')
print('tamam',len(L))

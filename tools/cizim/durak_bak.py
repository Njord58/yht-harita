"""Durak yerini uydu mozaiği üstünde, hat boyu metre çizelgesiyle gösterir.

Mozaiklerin (mozaik.py çıktısı) bulunduğu klasörde: python durak_bak.py edirne [pendik …]  → durak_<ad>.png
"""
import json,os,sys,glob,numpy as np,re
KOK=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from PIL import Image,ImageDraw,ImageFont
from ortak import oku,ornekle
D=KOK+'/data/hatlar/'
St=re.findall(r"S\('(\w+)', '([^']+)', '([\w-]+)', (\d+)",open(KOK+'/mobil/src/data/duraklar.ts').read())
Mz=[]
for j in glob.glob('**/*.json',recursive=True):
    try:m=json.load(open(j))
    except Exception:continue
    if isinstance(m,dict) and 'x0' in m and 'W' in m and glob.glob(j[:-5]+'.npy'):Mz.append((j[:-5],m))
F=ImageFont.load_default(15)
def resim(i,W=150,H=95,K=6,adim=100):
    id,ad,hat,m=i;m=int(m);d,xy,t=oku(D+hat+'.noktalar.json');q,c,_=ornekle(xy,t,10)
    # uygulamadaki uzunluk ile aynı ölçek
    p=np.array([np.interp(m,q,c[:,k]) for k in(0,1)])
    for a,mm in Mz:
        if mm.get('crs',d['crs'])!=d['crs']:continue
        px,py=(p[0]-mm['x0'])/10,(mm['y1']-p[1])/10
        if not(W<px<mm['W']-W and H<py<mm['H']-H):
            if not(0<px<mm['W'] and 0<py<mm['H']):continue
        M=np.load(a+'.npy',mmap_mode='r');x0,y0=int(px)-W,int(py)-H
        A=np.zeros((2*H,2*W,3),'u1');xa,ya=max(0,x0),max(0,y0);b=np.array(M[ya:max(0,y0+2*H),xa:max(0,x0+2*W)]);A[ya-y0:ya-y0+b.shape[0],xa-x0:xa-x0+b.shape[1]]=b
        if A.any(2).mean()<.6:continue
        f=A.astype('f4');lo,hi=np.percentile(f[A.any(2)],[1,99.3]);f=np.clip((f-lo)/(hi-lo),0,1)**.8*255
        im=Image.fromarray(f.astype('u1')).resize((2*W*K,2*H*K),Image.LANCZOS);g=ImageDraw.Draw(im)
        P=lambda s:tuple(((np.interp(s,q,c[:,0])-mm['x0'])/10-x0)*K if k==0 else ((mm['y1']-np.interp(s,q,c[:,1]))/10-y0)*K for k in(0,1))
        for s in range(max(0,m-1500),min(int(q[-1]),m+1500)+1):
            if s%adim:continue
            a1,a2=np.array(P(s)),np.array(P(min(s+20,q[-1])) if s+20<=q[-1] else P(s));b1=np.array(P(max(0,s-20)));v=a2-b1;v=v/(np.hypot(*v)+1e-9);n=np.array([-v[1],v[0]])
            u=a1+n*30;w=a1+n*(48 if s%500==0 else 38);g.line([*u,*w],fill=(255,220,0),width=2)
            if s%500==0:g.text(tuple(a1+n*62),f'{s/1000:.1f}',fill=(255,220,0),font=F,anchor='mm')
        a1=np.array(P(m));g.ellipse([*(a1-26),*(a1+26)],outline=(255,60,60),width=2);g.text((8,6),f'{ad} m={m} uzunluk {q[-1]:.0f} [{a}]',fill='white',font=ImageFont.load_default(20));return im
    print('görüntü yok',id)
if __name__=='__main__':
    for id in sys.argv[1:]:
        im=resim(next(s for s in St if s[0]==id))
        if im:im.save(f'durak_{id}.png')

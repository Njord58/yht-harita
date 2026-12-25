from temirka import *
import math
def n_daire(x,c): return dot_(x,-181,21,c)
def dot_(x,y,r,c): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'
def n_kare(x,c): return f'<rect x="{x-17.5}" y="-201" width="35" height="35" fill="{c}"/>'
def n_egik(x,c): return f'<path fill="{c}" d="M{x-22} -166L{x-8} -200H{x+34}L{x+20} -166Z"/>'
def n_igne(x,c):
    # logodaki iğnenin küçüğü, ucu İ'nin gövdesine bakar
    cy,r,uc=-198,24,-157;s=r/(uc-cy);a=r*math.sqrt(1-s*s);y=cy+r*s
    return f'<path fill="{c}" fill-rule="evenodd" d="M{x} {uc}L{x-a:.1f} {y:.1f}A{r} {r} 0 1 1 {x+a:.1f} {y:.1f}ZM{x-9} {cy}a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z"/>'
N=[('A','Yuvarlak nokta',n_daire),('B','Düz İ noktası',n_kare),('C','Eğik, hız çizgisi',n_egik),('D','Küçük konum iğnesi',n_igne)]

from temirka import *
from stil import font
from nokta import n_igne
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
def harf(p,t,x,y,boy,c,ara=0):
    F=font(p);G=F.getGlyphSet();m=F.getBestCmap();k=boy/F['head'].unitsPerEm;o='';yer=[]
    for h in t:
        g=m[ord(h)];s=SVGPathPen(G,ntos=lambda v:f'{v:.1f}');G[g].draw(TransformPen(s,(k,0,0,-k,x,y)));o+=s.getCommands();e=G[g].width*k;yer.append((x,e));x+=e+ara
    return f'<path fill="{c}" d="{o}"/>',x-ara,yer
B8='inter/800ExtraBold/*.ttf';B5='inter/500Medium/*.ttf'
ALT='TREN YOLCULUK ASİSTANI'
def sozcuk(c,v,c2,alt=True):
    """taban y=0, büyük harf boyu ~145 (boy 200). İ'nin noktası küçük konum iğnesi."""
    o,w,yer=harf(B8,'TEMIRKA',0,0,200,c,9)
    x,e=yer[3];o+=n_igne(round(x+e/2,1),v)
    if alt:
        _,w1,_=harf(B5,ALT,0,0,40,c2);n=len(ALT)-1;a,_,_=harf(B5,ALT,3,62,40,c2,(w-8-w1)/n);o+=a
    return o,w
def kilit(G,Z,A,halka,bant,c2,mid,alt=True):
    s,w=sozcuk(G,A if Z!=BEY else MAV,c2,alt)
    return f'<g transform="translate(-20 -20) scale(.3)">{isaret(G,Z,A,halka,bant,mid)}</g><g transform="translate(280 {198 if alt else 220})">{s}</g>',280+w

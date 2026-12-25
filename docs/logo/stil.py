import math
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import glob
def font(p): return TTFont(glob.glob('f/node_modules/@expo-google-fonts/'+p)[0])
def yaz(p,t,x,y,boy,c,ara=0,orta=False):
    F=font(p);G=F.getGlyphSet();m=F.getBestCmap();k=boy/F['head'].unitsPerEm
    en=sum(G[m[ord(h)]].width*k+ara for h in t)-ara
    if orta:x-=en/2
    o=''
    for h in t:
        g=m[ord(h)];s=SVGPathPen(G,ntos=lambda v:f'{v:.1f}');G[g].draw(TransformPen(s,(k,0,0,-k,x,y)));o+=s.getCommands();x+=G[g].width*k+ara
    return f'<path fill="{c}" d="{o}"/>'
OUT='outfit/600SemiBold/*.ttf';RIG='righteous/*/*.ttf';SER='dm-serif-display/400Regular/*.ttf';EXO='exo-2/700Bold_Italic/*.ttf';BC='barlow-condensed/600SemiBold/*.ttf'
def kemer(R,ust,c,cx=512,alt=1024): return f'<path fill="{c}" d="M{cx-R} {alt}V{ust+R}a{R} {R} 0 0 1 {2*R} 0V{alt}Z"/>'
def tunel(i):
    o=f'<defs><radialGradient id="tg{i}" cx=".5" cy=".62" r=".62"><stop offset="0" stop-color="#FFF3D6"/><stop offset=".4" stop-color="#FFC45C"/><stop offset="1" stop-color="#F0863A"/></radialGradient><linearGradient id="ts{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0C1A24"/><stop offset="1" stop-color="#08121A"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#ts{i})"/>'
    for R,u,c in((452,96,'#12313F'),(368,196,'#1A4A59'),(290,290,'#2A6F78'),(218,378,'#58A39A')): o+=kemer(R,u,c)
    o+=kemer(152,462,f'url(#tg{i})')
    o+='<path fill="#0A1720" d="M360 760H664L1024 1024H0Z"/>'
    for t in(.1,.24,.42,.66,.94):
        y=760+264*t;h=6+26*t;a=94+300*t;o+=f'<path fill="#A8663A" d="M{512-a:.0f} {y:.0f}H{512+a:.0f}L{512+a+h*1.1:.0f} {y+h:.0f}H{512-a-h*1.1:.0f}Z"/>'
    for s in(-1,1): o+=f'<path fill="#FFD27F" d="M{512+s*62} 760H{512+s*74}L{512+s*330} 1024H{512+s*262}Z"/>'
    return o
def serit(bg=True):
    o='<rect width="1024" height="1024" fill="#F7ECD9"/>' if bg else ''
    for d,c in((62,'#0F3B4C'),(0,'#E4572E'),(-62,'#F2A93B')):
        a,b=140+d,140-d
        o+=f'<path fill="none" stroke="{c}" stroke-width="50" d="M{232-d} 800V{388}A{a} {a} 0 0 1 {512+d} 388V636A{b} {b} 0 0 0 {792-d} 636V224"/>'
    return o
def gece(i,x0=0,W=1024):
    o=f'<defs><linearGradient id="gk{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14264F"/><stop offset=".55" stop-color="#5A4B86"/><stop offset=".8" stop-color="#E88A6A"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#gk{i})"/>'
    o+='<circle cx="690" cy="330" r="118" fill="#FFE6B0"/>'
    o+='<path fill="#7A5B8C" d="M0 610C130 520 230 500 340 580C450 480 590 440 720 560C830 500 930 520 1024 590V1024H0Z"/>'
    o+='<path fill="#3E3A6B" d="M0 700C160 600 300 640 430 700C590 620 780 610 1024 720V1024H0Z"/>'
    o+='<path fill="#16203F" d="M0 800H1024V1024H0Z"/>'
    # tren: sağa giden, yuvarlak burunlu
    o+='<path fill="#F7F4EE" d="M0 690H610C740 690 830 742 872 800H0Z"/><path fill="#16203F" d="M640 712C700 716 752 738 786 764H672C654 764 640 752 640 736Z"/>'
    for x in(40,190,340,490): o+=f'<rect x="{x}" y="714" width="104" height="42" rx="14" fill="#FFC45C"/>'
    o+='<rect y="776" width="852" height="10" fill="#E4572E"/><rect y="836" width="1024" height="14" fill="#8D86B5"/>'
    return o
def burun(i):
    return f'''<defs><linearGradient id="bg{i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22B8B0"/><stop offset="1" stop-color="#0B6E83"/></linearGradient><linearGradient id="bb{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#C9DDE2"/></linearGradient><linearGradient id="bc{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#21495A"/><stop offset="1" stop-color="#0A1A24"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#bg{i})"/>
<path fill="#07505F" opacity=".45" d="M250 850H774L880 1024H144Z"/><path fill="#BFE6E4" d="M318 850H342L262 1024H226ZM706 850H682L762 1024H798Z"/>
<path fill="url(#bb{i})" d="M512 168C668 168 752 250 776 420L800 660C808 780 730 862 512 862S216 780 224 660L248 420C272 250 356 168 512 168Z"/>
<path fill="url(#bc{i})" d="M512 246C616 246 672 296 690 396L704 482C710 524 684 548 640 548H384C340 548 314 524 320 482L334 396C352 296 408 246 512 246Z"/>
<path fill="#FFFFFF" opacity=".16" d="M430 256C372 276 344 322 334 396L320 482C314 524 340 548 384 548H400Z"/>
<path fill="#FFB43C" d="M262 640C330 640 392 664 412 706C360 730 290 720 256 700ZM762 640C694 640 632 664 612 706C664 730 734 720 768 700Z"/>
<path fill="none" stroke="#8FB2BB" stroke-width="12" stroke-linecap="round" d="M420 792H604"/>'''
def kanat(x,y,w,h,harf,boy,r=22,taban=None):
    m=y+h/2
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="#20272C"/><path fill="#2C353B" d="M{x} {m}V{y+r}a{r} {r} 0 0 1 {r} {-r}h{w-2*r}a{r} {r} 0 0 1 {r} {r}V{m}Z"/>'+yaz(BC,harf,x+w/2,m+boy*.35,boy,'#FFD257',orta=True)+f'<rect x="{x}" y="{m-h*.008}" width="{w}" height="{h*.016}" fill="#0B0E10"/><rect x="{x-w*.012}" y="{m-h*.05}" width="{w*.036}" height="{h*.1}" rx="4" fill="#59656C"/><rect x="{x+w-w*.024}" y="{m-h*.05}" width="{w*.036}" height="{h*.1}" rx="4" fill="#59656C"/>'
def tabela(): return '<rect width="1024" height="1024" fill="#0B0E10"/>'+kanat(172,132,680,760,'N',860,60)
# tek kalemle yazılmış "neray"; 0..1000 x 0..400, taban 250
EL='M-600 250H40C70 250 84 226 90 190L100 130C96 180 88 220 84 250C96 180 124 130 158 130C196 130 178 190 172 220C168 244 182 252 204 246C262 230 306 190 300 154C294 120 240 126 230 186C222 240 262 260 306 244C350 226 372 176 384 124C390 150 416 152 442 144C428 176 414 216 428 240C440 256 470 246 492 222'
EL+='C482 170 520 126 566 130C590 132 604 146 606 160C596 120 530 122 512 178C498 232 530 258 562 244C590 230 606 186 612 140C604 190 596 236 620 248C650 256 676 200 686 134C680 190 676 240 706 246C744 250 764 190 774 134C762 220 744 330 690 372C650 398 620 370 650 336C690 292 780 250 860 250H1600'
def el(w=24,c='#FFFFFF'): return f'<path d="{EL}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def elsimge(): return f'<rect width="1024" height="1024" fill="#E4472F"/><path d="M-40 700H150C262 700 300 600 322 470L346 316C334 460 312 590 300 700C336 470 440 316 560 316C690 316 640 500 618 590C598 676 640 700 720 700H1064" fill="none" stroke="#FFF6EA" stroke-width="84" stroke-linecap="round" stroke-linejoin="round"/><circle cx="800" cy="700" r="0" fill="#FFF"/>'
S=dict(tunel=tunel,serit=lambda i:serit(),gece=gece,burun=burun,tabela=lambda i:tabela(),el=lambda i:elsimge())
def simge(k,size,i,x='aria-hidden="true"'):
    return f'<svg {x} width="{size}" height="{size}" viewBox="0 0 1024 1024" style="display: block; flex: none; border-radius: {size*.225:.0f}px">{S[k](i)}</svg>'

# İşaretler 1024 ızgarada. G: gövde rengi, V: vurgu rengi, Z: zemin (yalnız boşluk açmak için maske kullanılır)
import math
def P(pts,c): return f'<path fill="{c}" d="M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in pts)+'Z"/>'
def rhomb(x,y,r,c): return P([(x,y-r),(x+r,y),(x,y+r),(x-r,y)],c)
def ann(cx,cy,R,a0,a1,w,c):
    # a: saat yönünde, 0 = yukarı; halka dilimi
    p=lambda r,a:(cx+r*math.sin(math.radians(a)),cy-r*math.cos(math.radians(a)))
    ro,ri=R+w/2,R-w/2;big=1 if a1-a0>180 else 0
    A,B,C,D=p(ro,a0),p(ro,a1),p(ri,a1),p(ri,a0)
    return f'<path fill="{c}" d="M{A[0]:.1f} {A[1]:.1f}A{ro} {ro} 0 {big} 1 {B[0]:.1f} {B[1]:.1f}L{C[0]:.1f} {C[1]:.1f}A{ri} {ri} 0 {big} 0 {D[0]:.1f} {D[1]:.1f}Z"/>'
def ring(cx,cy,R,r,c,dx=0,dy=0):
    return f'<path fill="{c}" fill-rule="evenodd" d="M{cx-R} {cy}a{R} {R} 0 1 0 {2*R} 0a{R} {R} 0 1 0 {-2*R} 0ZM{cx+dx-r} {cy+dy}a{r} {r} 0 1 0 {2*r} 0a{r} {r} 0 1 0 {-2*r} 0Z"/>'
def dot(x,y,r,c): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'
def hat(G,V):
    w,t,b,s=148,226,798,58;L=286;R=1024-L-w;n=118;g=30;k=n+g*1.414;m=512
    # iç kenarda noktaya yer açan çentik
    def stem(x,ic):
        e=x+w if ic>0 else x; d=(512-e)*ic; h=k-d  # rombun kenar hizasında yarı yüksekliği
        q=[(x,t+s),(x+w,t)]
        if ic>0:q+=[(e,m-h),(e-h,m),(e,m+h)]
        q+=[(x+w,b-s),(x,b)]
        if ic<0:q+=[(e,m+h),(e+h,m),(e,m-h)]
        return P(q,G)
    return stem(L,1)+stem(R,-1)+rhomb(512,512,n,V)
def ote(G,V):
    return ring(512,602,262,150,G,34,0)+ring(396,232,66,34,G)+dot(628,232,66,V)
def iz(G,V):
    y=370;o=dot(512,222,92,V)
    for h in(160,98,58,34,18):o+=f'<rect x="424" y="{y}" width="176" height="{h}" fill="{G}"/>';y+=h+30
    return o
def hatta(G,V):
    w,t,b,s=132,96,928,52;c=512
    return f'<path fill="{G}" fill-rule="evenodd" d="M{c-w/2} {t+s}L{c+w/2} {t}V{300}A222 222 0 0 1 {c+w/2} 724V{b-s}L{c-w/2} {b}V724A222 222 0 0 1 {c-w/2} 300ZM386 512a126 126 0 1 0 252 0a126 126 0 1 0 -252 0Z"/>'+dot(c,c,78,V)
def kemer(cx,y0,en,w,ust,c):
    # tünel ağzı: yarım daire ve düz ayaklar; y0 zemin
    R=en/2;r=R-w;m=ust+R
    return f'<path fill="{c}" d="M{cx-R:.0f} {y0}V{m:.0f}A{R:.0f} {R:.0f} 0 0 1 {cx+R:.0f} {m:.0f}V{y0}H{cx+r:.0f}V{m:.0f}A{r:.0f} {r:.0f} 0 0 0 {cx-r:.0f} {m:.0f}V{y0}Z"/>'
def izote(G,V):
    # iç içe tünel ağızları: uzaktaki incelir, zemini yükselir; dipte ışık
    return kemer(512,802,620,104,222,G)+kemer(512,742,344,54,372,G)+dot(512,632,68,V)
def kerteriz(G,V):
    w=140;x=272;t,b,s=226,798,54;cx,cy=572,512;q=143;n=q-26*1.414
    o=P([(x,t+s),(x+w,t),(x+w,b-s),(x,b)],G)
    for sg in(-1,1): o+=P([(cx,cy+sg*q),(cx+q,cy),(cx+q,cy+sg*2*q)],G)
    return '<g transform="translate(18 0)">'+o+rhomb(cx,cy,round(n,1),V)+'</g>'
def kerte(G,V):
    # halkanın 45 derecesinde noktanın kenarlarına koşut kesilmiş çentik; iç daire çentiğe kaymış
    c=(500,524);R,r,k=302,172,22;n=106;f=math.sqrt(.5);m=236
    x,y=c[0]+m*f,c[1]-m*f;h=n*f+28   # çentiğin yarı eni
    ix,iy=c[0]+k*f,c[1]-k*f
    def kes(cx,cy,rr,sg):
        # merkezden 45° yönündeki eksene uzaklığı h olan koşut doğruyla kesişim
        d=((cx-c[0])*f+(cy-c[1])*f); hh=sg*h-d; a=math.sqrt(rr*rr-hh*hh)
        return cx+a*f+hh*f,cy-a*f+hh*f
    A=kes(*c,R,-1);B=kes(*c,R,1);C=kes(ix,iy,r,1);D=kes(ix,iy,r,-1)
    o=f'<path fill="{G}" d="M{A[0]:.1f} {A[1]:.1f}A{R} {R} 0 1 0 {B[0]:.1f} {B[1]:.1f}L{C[0]:.1f} {C[1]:.1f}A{r} {r} 0 1 1 {D[0]:.1f} {D[1]:.1f}Z"/>'
    return o+rhomb(round(x,1),round(y,1),n,V)
M=dict(hat=hat,ote=ote,iz=iz,hatta=hatta,izote=izote,kerteriz=kerteriz,kerte=kerte)
G0,V0,Z0='#EAF0F3','#FFB43C','#0C1A24'
OLC=dict(hat=1.1,ote=1,iz=.96,hatta=.92,izote=1,kerteriz=1.08,kerte=1.06)
def _o(f,k): return lambda G,V:f'<g transform="translate(512 512) scale({k}) translate(-512 -512)">{f(G,V)}</g>'
M={a:_o(f,OLC[a]) for a,f in M.items()}

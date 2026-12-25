import math
NAVY,WHITE,AMBER,TEAL='#0C1A24','#F2F5F6','#FFB43C','#43C6C4'
def dot(x,y,r,c): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'
def hap(x0,y0,x1,y1,w,c): return f'<path d="M{x0:.1f} {y0:.1f}L{x1:.1f} {y1:.1f}" stroke="{c}" stroke-width="{w}" stroke-linecap="round" fill="none"/>'
def serit(P,w0,w1,c,us=1.0,n=90,duz=True):
    """Noktalardan geçen, eni uzağa doğru daralan şerit (Catmull-Rom)."""
    Q=[(2*P[0][0]-P[1][0],2*P[0][1]-P[1][1])]+P+[(2*P[-1][0]-P[-2][0],2*P[-1][1]-P[-2][1])];m=[]
    for i in range(1,len(Q)-2):
        a,b,d,e=Q[i-1:i+3]
        for k in range(n//(len(P)-1)):
            t=k/(n//(len(P)-1));m.append(tuple(.5*(2*b[j]+(d[j]-a[j])*t+(2*a[j]-5*b[j]+4*d[j]-e[j])*t*t+(3*b[j]-a[j]-3*d[j]+e[j])*t**3) for j in(0,1)))
    m.append(P[-1]);L=[0]
    for a,b in zip(m,m[1:]):L.append(L[-1]+math.dist(a,b))
    s,g=[],[]
    for i,p in enumerate(m):
        a,b=m[max(0,i-1)],m[min(len(m)-1,i+1)];d=math.dist(a,b);nx,ny=-(b[1]-a[1])/d,(b[0]-a[0])/d
        w=(w0+(w1-w0)*(L[i]/L[-1])**us)/2;s.append((p[0]+nx*w,p[1]+ny*w));g.append((p[0]-nx*w,p[1]-ny*w))
    return f'<path fill="{c}" d="M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in s+g[::-1])+'Z"/>'
def yol(d,w,c,cap='butt'): return f'<path d="{d}" stroke="{c}" stroke-width="{w}" stroke-linecap="{cap}" stroke-linejoin="round" fill="none"/>'
def neray(A,B,C):  # tek çizgi N, ucunda tren
    return yol('M290 772V404a111 111 0 0 1 222 0V620a111 111 0 0 0 222 0V470',122,A)+dot(734,322,84,B)
def seyra(A,B,C):  # kaydırılmış iki yarım daire: S
    R=232;d=118;g=13
    return f'<path fill="{A}" d="M{512-g} {512-d-R}a{R} {R} 0 0 0 0 {2*R}Z"/><path fill="{B}" d="M{512+g} {512+d-R}a{R} {R} 0 0 1 0 {2*R}Z"/>'
def varen(A,B,C):  # konum iğnesi, kolları açık yolcu, V
    return yol('M256 398L512 772L768 398',146,A,'round')+dot(512,330,116,B)
def neyra(A,B,C):  # iki dolu kemer: N
    r=138;g=13
    return f'<path fill="{A}" d="M{512-g} 772H{512-g-2*r}V{252+r}a{r} {r} 0 0 1 {2*r} 0Z"/><path fill="{B}" d="M{512+g} 252H{512+g+2*r}V{772-r}a{r} {r} 0 0 1 {-2*r} 0Z"/>'
def varay(A,B,C):  # yandan gelen hat ana hatta bağlanır: V
    return dot(280,316,75,A)+yol('M280 316L490 789',150,A)+yol('M744 316L448 982',204,C)+yol('M744 316L554 744',150,B,'round')
def seyren(A,B,C): # tek çizgi S, ucunda tren
    return yol('M272 748H628a118 118 0 0 0 0 -236H396a118 118 0 0 1 0 -236H560',122,A)+dot(712,276,84,B)
M=dict(neray=(neray,NAVY,WHITE,AMBER),seyra=(seyra,TEAL,NAVY,WHITE),varen=(varen,AMBER,NAVY,WHITE),neyra=(neyra,NAVY,WHITE,TEAL),varay=(varay,'#EEF2F4',NAVY,AMBER),seyren=(seyren,TEAL,NAVY,WHITE))
def isaret(k,size,z=None,a=None,b=None,r=230,x=''):
    f,Z,A,B=M[k];z=Z if z is None else z;return f'<svg {x} width="{size}" height="{size}" viewBox="0 0 1024 1024">'+(f'<rect width="1024" height="1024" rx="{r}" fill="{z}"/>' if z else '')+f(a or A,b or B,Z)+'</svg>'

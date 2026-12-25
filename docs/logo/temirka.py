"""Temirka işareti: konum iğnesi (kazık), hızlı tren, iğnenin ucuna inen ray. 960x1100 ızgara."""
import math
LAC,TUR,BEY,MAV='#0B132B','#00E5FF','#FFFFFF','#00B8D9'
CX,CY,R,UC=458,450,390,1046
def damla(r,c=None,yon=1):
    s=R/(UC-CY);d=r/s;x=r*math.sqrt(1-s*s);y=CY+r*s
    return f'M{CX} {CY+d:.1f}L{CX-x:.1f} {y:.1f}A{r} {r} 0 1 1 {CX+x:.1f} {y:.1f}Z'
def ic(y,r):  # iğnenin iç kenarının y'deki yarı eni
    s=R/(UC-CY);return (CY+r/s-y)*s/math.sqrt(1-s*s)
GOV='M60 366L432 281C556 252 664 292 748 372C822 442 876 500 876 556C876 606 832 630 768 624L60 512Z'
def tren(G,Z,A,ince=True):
    o=f'<path fill="{G}" d="{GOV}"/>'
    o+=f'<path fill="{Z}" d="M60 404L386 346V430L60 434Z"/>'
    o+=f'<path fill="{Z}" d="M424 340C482 334 520 366 584 442L424 432Z"/>'
    o+=f'<path fill="{Z}" d="M548 330C600 318 652 326 690 352C740 390 772 420 794 446C742 460 686 456 644 430C606 406 580 366 548 330Z"/>'
    o+=f'<path fill="{A}" d="M60 458L520 498C592 506 612 556 700 562C764 566 820 552 860 520C872 560 846 588 776 588C700 590 628 588 578 562C552 548 540 536 500 530L60 482Z"/>'
    if ince:o+=f'<path fill="{A}" d="M690 478C716 476 742 490 754 514C726 516 702 502 690 478Z"/>'
    return o
def isaret(G,Z,A,halka,bant=None,mid='m',ince=True,w=64,bos=24):
    r=R-w
    o=f'<defs><mask id="{mid}" maskUnits="userSpaceOnUse" x="-50" y="0" width="1060" height="1100"><rect x="-50" width="1060" height="1100" fill="#fff"/><path d="{GOV}" fill="#000" stroke="#000" stroke-width="{2*bos}" stroke-linejoin="round"/><path fill="#000" d="M-50 342H60V536H-50Z"/></mask></defs><g mask="url(#{mid})">'
    o+=f'<path fill="{halka}" fill-rule="evenodd" d="{damla(R)}{damla(r)}"/>'
    if bant:
        o+=f'<clipPath id="{mid}c"><rect y="0" width="960" height="420"/></clipPath><path clip-path="url(#{mid}c)" fill="{bant}" fill-rule="evenodd" d="{damla(r+1)}{damla(r-44)}"/>'
    for y,h in((716,40),(796,34),(868,28)) if ince else((730,52),(832,42)):
        a,b=ic(y,r+4),ic(y+h,r+4);o+=f'<path fill="{G}" d="M{CX-a:.1f} {y}H{CX+a:.1f}L{CX+b:.1f} {y+h}H{CX-b:.1f}Z"/>'
    return o+'</g>'+tren(G,Z,A,ince)
def yildiz(x,y,r,c,k=.2):
    q=r*k;return f'<path fill="{c}" d="M{x} {y-r}Q{x+q*.5:.1f} {y-q*.5:.1f} {x+r} {y}Q{x+q*.5:.1f} {y+q*.5:.1f} {x} {y+r}Q{x-q*.5:.1f} {y+q*.5:.1f} {x-r} {y}Q{x-q*.5:.1f} {y-q*.5:.1f} {x} {y-r}Z"/>'

def minik(G,Z,A,halka,mid):
    """32 px ve altı: kalın halka, iki cam, şerit ve travers yok."""
    g=isaret(G,Z,A,halka,None,mid,False,104,36);g=g[:g.index(f'<path fill="{halka}"')]
    g+=f'<path fill="{halka}" fill-rule="evenodd" d="{damla(R)}{damla(R-104)}"/></g><path fill="{G}" d="{GOV}"/>'
    return g+f'<path fill="{Z}" d="M60 408L450 336V434L60 440Z"/><path fill="{Z}" d="M520 330C590 312 660 322 700 352C750 390 780 424 800 450C736 468 672 460 624 430C584 404 552 368 520 330Z"/>'

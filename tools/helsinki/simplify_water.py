# Su poligonlarını birleştirir ve sadeleştirir (hel/su.json).
import json
from shapely.geometry import Polygon,box
from shapely.ops import unary_union
W=json.load(open('hel/water.json'));P=[]
B=box(24.0,59.7,26.1,61.15)
for f in W:
    p=Polygon(f[0],[r for r in f[1:] if len(r)>3]).buffer(0)
    p=p.intersection(B)
    if not p.is_empty:P.append(p)
u=unary_union(P).buffer(0.0002).buffer(-0.0002)
o=[];n=0
for g in getattr(u,'geoms',[u]):
    if g.area<1.2e-4:continue
    g=g.simplify(.0005)
    for h in getattr(g,'geoms',[g]):
        r=[h.exterior]+[i for i in h.interiors if Polygon(i).area>3e-5]
        o.append([[[round(x,4),round(y,4)] for x,y in q.coords] for q in r]);n+=sum(len(q) for q in o[-1])
json.dump(o,open('hel/su.json','w'),separators=(',',':'));print(len(o),n)

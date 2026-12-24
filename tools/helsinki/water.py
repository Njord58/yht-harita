# Sentinel-2 su sınıfından kaba su poligonları çıkarır (hel/water.json).
import urllib.request,re,json,concurrent.futures as cf,numpy as np,rasterio
from rasterio.features import shapes
from rasterio.warp import transform
from rasterio.enums import Resampling
B="https://sentinel-cogs.s3.us-west-2.amazonaws.com/"
def ls(m):
    s=urllib.request.urlopen(f"{B}?list-type=2&prefix=sentinel-s2-l2a-cogs/{m[0]}/2026/{m[1]}/&delimiter=/").read().decode()
    return [(m[0],p) for p in re.findall(r'<Prefix>([^<]*L2A/)</Prefix>',s)]
def meta(x):
  try:
      n=x[1].rstrip('/').split('/')[-1];q=json.loads(urllib.request.urlopen(B+x[1]+n+'.json').read())['properties'];return (q.get('eo:cloud_cover',99)+2*q.get('s2:nodata_pixel_percentage',0),*x)
  except Exception:return (999,*x)
with cf.ThreadPoolExecutor(16) as e:
    M=list(e.map(meta,[x for r in e.map(ls,[(t,m) for t in('35/V/LG','35/V/MG','35/V/LH','35/V/MH') for m in(5,6,7,8)]) for x in r]))
F=[]
for t in('35/V/LG','35/V/MG','35/V/LH','35/V/MH'):
    b=min(m for m in M if m[1]==t);print(b)
    with rasterio.open(B+b[2]+'SCL.tif') as r:
        a=r.read(1,out_shape=(r.height//2,r.width//2),resampling=Resampling.nearest);T=r.transform*r.transform.scale(2,2)
        for g,v in shapes((a==6).astype('uint8'),mask=a==6,transform=T):
            p=np.array(g['coordinates'][0]);A=abs(np.dot(p[:-1,0],p[1:,1])-np.dot(p[1:,0],p[:-1,1]))/2
            if A<2.5e5:continue
            rings=[]
            for q in g['coordinates']:
                q=np.array(q);A=abs(np.dot(q[:-1,0],q[1:,1])-np.dot(q[1:,0],q[:-1,1]))/2
                if A<4e4:continue
                x,y=transform(r.crs,'EPSG:4326',q[:,0],q[:,1]);rings.append(np.c_[x,y].tolist())
            F.append(rings)
json.dump(F,open('hel/water.json','w'));print(len(F),sum(len(r) for f in F for r in f))

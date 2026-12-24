"""Marmara–Sapanca kıyısını Sentinel-2 su sınıfından (SCL, 20 m) çıkarır: data/su/marmara.geojson

Natural Earth kıyısı yüzlerce metre kaba; demiryolu burada denizin dibinden geçtiği için yetmiyor.
"""
import json, os
import rasterio
from rasterio.features import shapes, sieve
from rasterio.merge import merge
from shapely.geometry import box, mapping, shape
from shapely.ops import transform, unary_union
from pyproj import Transformer

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
B = "/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/35/T/"
KARE = ["PF/2026/7/S2A_35TPF_20260707_0_L2A/SCL.tif", "QF/2026/7/S2B_35TQF_20260727_0_L2A/SCL.tif"]
KUTU = box(28.62, 40.62, 30.42, 41.10)

T = Transformer.from_crs(32635, 4326, always_xy=True).transform
G = Transformer.from_crs(4326, 32635, always_xy=True).transform
k = transform(G, KUTU)
with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR"):
    a, tr = merge([rasterio.open(B + p) for p in KARE], bounds=k.bounds)
su = sieve((a[0] == 6).astype("uint8"), 60)  # 60 pikselden küçük lekeler atılır
g = unary_union([shape(s) for s, v in shapes(su, mask=su == 1, transform=tr) if v])
g = unary_union([p for p in g.geoms if p.area > 1.5e5]).buffer(12).buffer(-12).simplify(14)
g = transform(T, g).buffer(0).intersection(KUTU)
json.dump({"type": "Feature", "properties": {"kaynak": "Copernicus Sentinel-2 L2A SCL, 2026-07", "kutu": KUTU.bounds}, "geometry": mapping(g)}, open(f"{KOK}/data/su/marmara.geojson", "w"))
print(len(g.geoms), "parça", sum(len(p.exterior.coords) for p in g.geoms), "nokta")

"""Nokta dosyasından uygulamanın okuyacağı hattı üretir.

python uret.py noktalar.json cikti.geojson

Her açık/tünel parçası ayrı bir çizgidir; tünellerin konumu "tahmini" etiketlidir.
"""
import json, sys
import numpy as np
from pyproj import Transformer
from ortak import oku, ornekle

d, xy, t = oku(sys.argv[1])
q, c, tn = ornekle(xy, t)
lon, lat = Transformer.from_crs(d["crs"], 4326, always_xy=True).transform(c[:, 0], c[:, 1])
sinir = np.r_[0, np.flatnonzero(np.diff(tn[:-1].astype(int))) + 1, len(q) - 1]
oz = []
for a, b in zip(sinir[:-1], sinir[1:]):
    oz.append(dict(type="Feature",
                   properties=dict(tur="tunel" if tn[a] else "acik", konum="tahmini" if tn[a] else "uydudan",
                                   km0=round(q[a] / 1000, 3), km1=round(q[b] / 1000, 3)),
                   geometry=dict(type="LineString", coordinates=[[round(lon[i], 6), round(lat[i], 6)] for i in range(a, b + 1)])))
ust = dict(ad=d["ad"], uzunluk_km=round(q[-1] / 1000, 3), kaynak=d["kaynak"], son_dogrulama=d["son_dogrulama"])
json.dump(dict(type="FeatureCollection", properties=ust, features=oz), open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
n = sum(f["properties"]["tur"] == "tunel" for f in oz)
print(f"{q[-1] / 1000:.1f} km, {n} tünel ({sum(f['properties']['km1'] - f['properties']['km0'] for f in oz if f['properties']['tur'] == 'tunel'):.1f} km), {len(q)} nokta")

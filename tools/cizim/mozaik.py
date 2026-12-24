"""Sentinel-2 karelerinden 10 m/piksel mozaik üretir.

python mozaik.py cikti_on_eki batı güney doğu kuzey kare1.tif [kare2.tif ...]

Kareler AWS'teki sentinel-cogs deposundan TCI.tif adresleridir. Üst üste binen yerde sonraki kare kazanır.
Çıktı: <önek>.npy (H×W×3) ve <önek>.json (köşe koordinatı, boyut, kullanılan kareler).
"""
import json, sys
import numpy as np, rasterio
from rasterio.warp import transform
from rasterio.windows import from_bounds

on, *k = sys.argv[1:6]
b, g, d, u = map(float, k)
kareler = sys.argv[6:]
with rasterio.open(kareler[0]) as r:
    crs = r.crs
x, y = transform("EPSG:4326", crs, [b, d, b, d], [g, g, u, u])
x0, x1, y0, y1 = (round(f(v) / 10) * 10 for f, v in ((min, x), (max, x), (min, y), (max, y)))
W, H = (x1 - x0) // 10, (y1 - y0) // 10
M = np.zeros((H, W, 3), "u1")
for t in kareler:
    with rasterio.open(t) as r:
        if r.crs != crs:
            sys.exit(f"{t}: farklı UTM dilimi ({r.crs}); dilim başına ayrı mozaik üretin")
        a = r.read(window=from_bounds(x0, y0, x1, y1, r.transform), boundless=True, fill_value=0, out_shape=(3, H, W)).transpose(1, 2, 0)
    dolu = a.sum(2) > 0
    M[dolu] = a[dolu]
np.save(on + ".npy", M)
json.dump(dict(x0=x0, y1=y1, W=W, H=H, crs=str(crs), kareler=kareler), open(on + ".json", "w"), indent=1)
print(f"{W}×{H} piksel, boş oran {(M.sum(2) == 0).mean():.4f}")

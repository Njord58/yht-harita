"""Hatların eğimini Copernicus yükseklik modelinden (GLO-30) çıkarır: data/egim.json

python egim.py kare_klasörü     (kareler yoksa AWS'teki copernicus-dem-30m deposundan iner, yaklaşık 700 MB)

Arazi yüksekliği rayın yüksekliği değildir: viyadükte arazi aşağıda, yarmada ve tünelde yukarıdadır. Bu yüzden araziye
yakın geçen ama demiryolunun çıkabileceği eğimi aşmayan ve seyrek kırılan bir çizgi aranır (doğrusal programlama).
Tünelde arazi hiç kullanılmaz. Sonuç tahmindir, resmî profil değildir.
"""
import glob, json, os, sys, urllib.request
import numpy as np, rasterio
from pyproj import Transformer
from scipy.ndimage import map_coordinates
from scipy.optimize import linprog
from scipy.sparse import diags, eye, hstack, vstack, csr_matrix

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, f"{KOK}/tools/cizim")
from ortak import oku, ornekle

ADIM = 100        # m
KIRIK = 3000      # eğimin 1 değişmesinin bedeli (m·düğüm); büyüdükçe çizgi daha az kırılır
# Çıkılabilecek en dik eğim (binde), varsayım: YHT hatları 16; Marmaray ve Bozüyük–Bilecik'in eski hat bağlantısı daha dik
SINIR = {"pendik-halkali": 20, "eskisehir-bilecik": 25}


def yukseklik(klasor, lon, lat):
    z = np.full(len(lon), np.nan)
    for a, o in {(int(np.floor(y)), int(np.floor(x))) for x, y in zip(lon, lat)}:
        ad = f"Copernicus_DSM_COG_10_N{a:02d}_00_E{o:03d}_00_DEM"; yol = f"{klasor}/{ad}.tif"
        if not os.path.exists(yol): urllib.request.urlretrieve(f"https://copernicus-dem-30m.s3.amazonaws.com/{ad}/{ad}.tif", yol)
        m = (np.floor(lat) == a) & (np.floor(lon) == o)
        with rasterio.open(yol) as r:
            k, s = ~r.transform * (lon[m], lat[m]); z[m] = map_coordinates(r.read(1).astype(float), [s - .5, k - .5], order=1, mode="nearest")
    return z


def profil(h, agirlik, sinir):
    """min Σ a|z−h| + KIRIK·Σ|z''|, |z'| ≤ sınır"""
    n = len(h); D = diags([-1.0, 1.0], [0, 1], shape=(n - 1, n)) / ADIM; K = diags([-1.0, 1.0], [0, 1], shape=(n - 2, n - 1)) @ D
    O = lambda a, b: csr_matrix((a, b)); I = eye(n); J = eye(n - 2); h0 = np.median(h)
    A = vstack([hstack([I, -I, O(n, n - 2)]), hstack([-I, -I, O(n, n - 2)]), hstack([K, O(n - 2, n), -J]), hstack([-K, O(n - 2, n), -J]),
                hstack([D, O(n - 1, n), O(n - 1, n - 2)]), hstack([-D, O(n - 1, n), O(n - 1, n - 2)])]).tocsr()
    b = np.r_[h - h0, h0 - h, np.zeros(2 * (n - 2)), np.full(2 * (n - 1), sinir / 1000)]
    s = linprog(np.r_[np.zeros(n), agirlik, np.full(n - 2, KIRIK)], A, b, bounds=[(None, None)] * n + [(0, None)] * (2 * n - 2), method="highs")
    assert s.status == 0, s.message
    return s.x[:n] + h0


def coz(ad, klasor, kaynak=yukseklik):
    d, xy, t = oku(f"{KOK}/data/hatlar/{ad}.noktalar.json"); q, c, tn = ornekle(xy, t, 25)
    lon, lat = Transformer.from_crs(d["crs"], 4326, always_xy=True).transform(c[:, 0], c[:, 1])
    z = kaynak(klasor, lon, lat); m = np.arange(0, q[-1], ADIM); i = np.clip(np.searchsorted(q, m), 0, len(q) - 1)
    p = profil(np.interp(m, q, z), np.where(tn[i], 1e-3, 1.0), SINIR.get(ad, 16))
    return m, p, np.interp(m, q, z), tn[i]


if __name__ == "__main__":
    os.makedirs(sys.argv[1], exist_ok=True); cikti = {}
    for f in sorted(glob.glob(f"{KOK}/data/hatlar/*.noktalar.json")):
        ad = os.path.basename(f)[:-14]; m, p, h, tn = coz(ad, sys.argv[1])
        e = np.round(np.diff(p) / ADIM * 1000).astype(int); k = np.r_[0, np.flatnonzero(np.diff(e)) + 1]
        cikti[ad] = [[int(m[j]), int(e[j])] for j in k]
        r = np.abs(p - h)[~tn]
        print(f"{ad:20} {p.min():5.0f}–{p.max():5.0f} m  açık hatta araziden medyan {np.median(r):4.1f} m, %90 {np.percentile(r, 90):4.0f} m  ortalama |eğim| ‰{np.abs(e).mean():.1f}  {len(k)} parça")
    json.dump(cikti, open(f"{KOK}/data/egim.json", "w"), separators=(",", ":"))

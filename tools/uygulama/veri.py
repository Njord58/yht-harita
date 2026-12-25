"""Uygulamanın veri dosyalarını üretir: mobil/src/data/hat.json ve altlik.json

python tools/uygulama/veri.py <natural_earth_klasörü>

Girdi: data/hatlar/*.noktalar.json (kendi çizimimiz) ve Natural Earth 10m (kamu malı).
Hız tavanları iki şeyin küçüğüdür: aşağıdaki kesim tablosu ve çizgimizin kurbundan çıkan sınır.
"""
import json, os, sys
import numpy as np
from pyproj import Transformer
from scipy.ndimage import gaussian_filter1d
from shapely.geometry import LineString, MultiLineString, box, shape
from shapely.ops import linemerge, unary_union

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(KOK, "tools", "cizim"))
from ortak import oku, ornekle  # noqa: E402

NE = sys.argv[1]
CIK = os.path.join(KOK, "mobil", "src", "data")

# Kesim hız tavanları (km, km/sa). VARSAYIM: resmî hat hızı tablosu bulunamadı; genel bilgi ve sefer süreleriyle ayarlandı
# (docs/notlar/01-iskelet.md). Gebze–Halkalı arasında sınır, önde giden banliyö trenleri yüzünden düşüktür.
HIZ = {
    "eskisehir-ankara": [(0, 60), (3, 120), (6, 250), (221, 160), (236, 120), (242, 70)],
    "polatli-konya": [(0, 160), (2, 250), (200, 160), (207, 90)],
    "polatli-ucgeni": [(0, 160)],
    "konya-karaman": [(0, 80), (4, 200), (98, 120)],
    "ankara-akdagmadeni": [(0, 60), (3, 100), (13, 160), (24, 250)],
    "akdagmadeni-sivas": [(0, 250), (80, 160), (88, 80)],
    "eskisehir-bilecik": [(0, 60), (2, 120), (5, 250), (53, 80), (70, 160)],
    "bilecik-arifiye": [(0, 200), (76, 120)],
    "arifiye-pendik": [(0, 120), (5, 160), (30, 105), (88, 100)],
    "pendik-halkali": [(0, 60), (22, 40), (40.2, 65)],
    "cerkezkoy-kapikule": [(0, 100), (4, 200), (128, 100), (136, 160), (149, 80)],
}
TOPLAM_MM = 230  # dever + dever eksikliği (varsayım)


def dp(p, tol):
    tut = np.zeros(len(p), bool); tut[[0, -1]] = True; y = [(0, len(p) - 1)]
    while y:
        a, b = y.pop()
        if b - a < 2: continue
        d = p[b] - p[a]; n = np.hypot(*d) or 1; q = p[a + 1:b] - p[a]
        e = np.abs(q[:, 0] * d[1] - q[:, 1] * d[0]) / n; i = int(e.argmax())
        if e[i] > tol: tut[a + 1 + i] = True; y += [(a, a + 1 + i), (a + 1 + i, b)]
    return np.flatnonzero(tut)


def kurp(c, adim):
    """Her nokta için kurp hız sınırı (km/sa). yaklaşık 800 m'lik yumuşatma, çizim titremesini kurp sanmamak için."""
    k = 400 / adim
    x, y = (gaussian_filter1d(c[:, i], k / 2, mode="nearest") for i in (0, 1))
    yon = np.unwrap(np.arctan2(np.gradient(y), np.gradient(x)))
    egri = np.abs(gaussian_filter1d(np.gradient(yon) / adim, k / 2, mode="nearest"))
    return np.sqrt(TOPLAM_MM / 11.8 / np.maximum(egri, 1e-6))


def basamak(q, v):
    """Hızı 5 km/sa'e yuvarlayıp değiştiği yerleri [metre, km/sa] olarak verir."""
    v = np.maximum(40, np.floor(v / 5) * 5); i = np.r_[0, np.flatnonzero(np.diff(v)) + 1]
    return [[int(q[j]), int(v[j])] for j in i]


def sikistir(lon, lat):
    a = np.round(np.c_[lon, lat] * 1e6).astype(int); a[1:] = np.diff(a, axis=0); return a.ravel().tolist()


EGIM = json.load(open(f"{KOK}/data/egim.json"))  # egim.py üretir
hat, hepsi = {}, []
for f, tablo in HIZ.items():
    d, xy, t = oku(f"{KOK}/data/hatlar/{f}.noktalar.json"); q, c, tn = ornekle(xy, t, 25)
    lon, lat = Transformer.from_crs(d["crs"], 4326, always_xy=True).transform(c[:, 0], c[:, 1])
    tavan = np.array([v for _, v in tablo])[np.searchsorted([k * 1000 for k, _ in tablo], q, side="right") - 1]
    kv = kurp(c, 25)
    v = np.where(kv > .9 * tavan, tavan, kv)  # tavana çok yakın kurp sınırı çizim titremesidir
    # sınır 200 m'lik pencerede en düşük: kurbun başında zaten yavaş olunur
    v = np.array([v[max(0, i - 4):i + 5].min() for i in range(len(v))])
    s = np.r_[0, np.flatnonzero(np.diff(tn.astype(int))) + 1, len(q) - 1]
    i = np.unique(np.r_[dp(c, 1.5), s])
    hat[f] = dict(ad=d["ad"], m=int(round(q[-1])), p=sikistir(lon[i], lat[i]),
                  tunel=[[int(q[a]), int(q[b])] for a, b in zip(s[:-1], s[1:]) if tn[a]], hiz=basamak(q, v), egim=EGIM[f])
    hepsi.append(LineString(np.c_[lon, lat][::8]))
    print(f"{f:20} {q[-1] / 1000:6.1f} km  {len(i):5} nokta  {len(hat[f]['hiz']):4} hız basamağı")
json.dump(hat, open(f"{CIK}/hat.json", "w"), ensure_ascii=False, separators=(",", ":"))

# --- altlık ---
B = box(24.5, 34.2, 46.5, 43.6)
GENIS = box(10, 25, 60, 53)  # komşu ülkeler ve deniz: en uzak bakışta bile kenar görünmesin
yukle = lambda n: json.load(open(f"{NE}/ne_10m_{n}.geojson"))["features"]
ln = lambda g: [g] if g.geom_type == "LineString" else [x for x in getattr(g, "geoms", []) if x.geom_type == "LineString"]
pol = lambda g: [g] if g.geom_type == "Polygon" else [x for x in getattr(g, "geoms", []) if x.geom_type == "Polygon"]
yz = lambda c: sikistir(*np.array(c).T[:2])
alan = lambda g, tol, az=0: [[yz(p.exterior.coords)] + [yz(r.coords) for r in p.interiors] for p in pol(g.simplify(tol)) if p.area > az]

ul = [(f["properties"], shape(f["geometry"]).buffer(0).intersection(GENIS)) for f in yukle("admin_0_countries") if shape(f["geometry"]).intersects(GENIS)]
tr = next(g for p, g in ul if p["ADM0_A3"] == "TUR")
il = [(f["properties"], shape(f["geometry"]).buffer(0)) for f in yukle("admin_1_states_provinces") if f["properties"].get("adm0_a3") == "TUR"]
kiyi = tr.boundary.buffer(.004)
ic = linemerge(unary_union([g.boundary for _, g in il])).difference(kiyi)
gol = unary_union([shape(f["geometry"]).buffer(0) for f in yukle("lakes") if f["geometry"] and shape(f["geometry"]).intersects(B)]).intersection(B)
neh = [g for f in yukle("rivers_lake_centerlines") if f["geometry"] and shape(f["geometry"]).intersects(tr) and f["properties"]["featurecla"] == "River" for g in ln(shape(f["geometry"]).intersection(tr).simplify(.002))]
yakin = unary_union(hepsi).buffer(.045)
ray = [g for f in yukle("railroads") if f["geometry"] and shape(f["geometry"]).intersects(tr) for g in ln(shape(f["geometry"]).intersection(tr).difference(yakin).simplify(.002)) if g.length > .05]
yer = sorted(([f["properties"].get("name_tr") or f["properties"]["NAME_TR"] or f["properties"]["NAME"], *[round(x, 4) for x in f["geometry"]["coordinates"][:2]], f["properties"]["SCALERANK"], int(f["properties"]["POP_MAX"])]
              for f in yukle("populated_places") if f["properties"]["ADM0_A3"] == "TUR"), key=lambda a: -a[4])
# Marmara kıyısı kendi uydu çalışmamızdan: kutunun içinde Natural Earth yerine o kullanılır
m = json.load(open(f"{KOK}/data/su/marmara.geojson")); su = shape(m["geometry"]).buffer(0); kutu = box(*m["properties"]["kutu"])
gol = gol.difference(kutu)
kara = tr.simplify(.0015).difference(kutu).union(kutu.difference(su)).buffer(1e-6)
alt = dict(turkiye=alan(kara, .00012, 1e-6), komsu=[x for p, g in ul if p["ADM0_A3"] != "TUR" for x in alan(g, .012, 2e-3)],
           il=[yz(g.coords) for g in ln(ic.simplify(.0025)) if g.length > .02], gol=alan(gol, .0015, 2e-4),
           nehir=[yz(g.coords) for g in neh], ray=[yz(g.coords) for g in ray], yer=yer,
           ilce=json.load(open(f"{KOK}/data/ilceler.json", encoding="utf-8")),  # ilce.py üretir
           yapim=json.load(open(f"{KOK}/data/yapim.json", encoding="utf-8")))  # yapim.py üretir
json.dump(alt, open(f"{CIK}/altlik.json", "w"), ensure_ascii=False, separators=(",", ":"))
for n in ("hat", "altlik"): print(n, round(os.path.getsize(f"{CIK}/{n}.json") / 1e3), "kB")
print(len(yer), "yer,", yer[:4])

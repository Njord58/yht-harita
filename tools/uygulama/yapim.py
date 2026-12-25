"""Yapımı süren hızlı tren hatlarının yaklaşık güzergâhı: data/yapim.json

Bu hatlar uydu görüntüsünden çizilmedi. Projenin geçtiği ilçelerin merkezlerinden (data/ilceler.json) yumuşak bir
çizgi geçirilir; eski demiryolunun yanından gidenlerde Natural Earth'ün demiryolu izlenir. Yalnız uzaktan bakışta gösterilir.
python tools/uygulama/yapim.py <natural_earth_klasörü>
"""
import json, os, sys
import networkx as nx
import numpy as np
from scipy.interpolate import PchipInterpolator
from shapely.geometry import LineString, shape

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
YER = {a: (x, y) for a, x, y in json.load(open(f"{KOK}/data/ilceler.json", encoding="utf-8"))}
YER |= {a[0]: (a[1], a[2]) for a in json.load(open(f"{KOK}/mobil/src/data/altlik.json", encoding="utf-8"))["yer"]}
def uc(hat, yon):
    """Bizim hattımızın en batı (-1) ya da en doğu (1) noktası."""
    c = [p[:2] for f in json.load(open(f"{KOK}/data/hatlar/{hat}.geojson"))["features"] if f["geometry"]["type"] == "LineString" for p in f["geometry"]["coordinates"]]
    return tuple(max(c, key=lambda p: yon * p[0]))

G = nx.Graph()
for f in json.load(open(f"{sys.argv[1]}/ne_10m_railroads.geojson"))["features"]:
    g = shape(f["geometry"])
    for l in ([g] if g.geom_type == "LineString" else g.geoms):
        c = [(round(x, 3), round(y, 3)) for x, y, *_ in l.coords]
        if not (25 < c[0][0] < 46 and 35 < c[0][1] < 43): continue
        for a, b in zip(c, c[1:]): G.add_edge(a, b, w=np.hypot((a[0] - b[0]) * .77, a[1] - b[1]))
def bul(p): return min(G, key=lambda q: np.hypot((p[0] - q[0]) * .77, p[1] - q[1]))
def raydan(*yer):
    n = [bul(YER[y] if isinstance(y, str) else y) for y in yer]
    return [p for a, b in zip(n, n[1:]) for p in nx.shortest_path(G, a, b, weight="w")]
def yumusat(yer):
    p = np.array([YER[y] if isinstance(y, str) else y for y in yer]); t = np.r_[0, np.cumsum(np.hypot(np.diff(p[:, 0]) * .77, np.diff(p[:, 1])))]
    u = np.linspace(0, t[-1], int(t[-1] * 111 / 4)); return list(zip(PchipInterpolator(t, p[:, 0])(u), PchipInterpolator(t, p[:, 1])(u)))

HAT = [
    ("halkali-cerkezkoy", "Halkalı – Çerkezköy", "Yapımı sürüyor", raydan(uc("pendik-halkali", -1), uc("cerkezkoy-kapikule", 1))),
    ("osmaneli-bandirma", "Osmaneli – Bursa – Bandırma", "Osmaneli – Bursa arasında test sürüşleri başladı, 2027 bekleniyor", yumusat(["Osmaneli", (29.65, 40.26), "Gürsu", (29.0, 40.27), "Karacabey", "Bandırma"])),
    ("polatli-izmir", "Polatlı – Afyon – İzmir", "Yapımı sürüyor, hedef 2027", yumusat([(31.97, 39.38), "Emirdağ", (30.72, 38.86), "Afyonkarahisar", "Banaz", "Uşak", "Eşme", "Salihli", (27.70, 38.50), "Manisa", "Menemen", "İzmir"])),
    ("mersin-gaziantep", "Mersin – Adana – Gaziantep", "Yapımı sürüyor", yumusat(["Mersin", "Tarsus", "Adana", "Ceyhan", "Toprakkale", "Osmaniye", "Bahçe", "Nurdağı", "Gaziantep"])),
    ("karaman-ulukisla", "Karaman – Ulukışla", "Yapımı sürüyor", raydan(uc("konya-karaman", 1), "Ulukışla")),
    ("yerkoy-kayseri", "Yerköy – Kayseri", "Yapımı sürüyor, yüzde 60 (Aralık 2026)", yumusat([(34.47, 39.62), "Şefaatli", "Yenifakılı", (35.05, 38.95), "Kayseri"])),
    ("delice-corum", "Delice – Çorum", "Yapımı sürüyor, yüzde 25 (Haziran 2026)", yumusat(["Delice", "Sungurlu", "Çorum"])),
]
cikti = []
for id_, ad, durum, p in HAT:
    l = LineString(p).simplify(.004); km = sum(np.hypot((a[0] - b[0]) * 111.32 * np.cos(np.radians(a[1])), (a[1] - b[1]) * 111.13) for a, b in zip(l.coords, l.coords[1:]))
    cikti.append(dict(id=id_, ad=ad, durum=durum, km=round(km), cizgi=[[round(x, 3), round(y, 3)] for x, y in l.coords])); print(ad, round(km), "km", len(l.coords))
json.dump(cikti, open(f"{KOK}/data/yapim.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

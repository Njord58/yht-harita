"""Türkiye'nin ilçe adlarını ve merkezlerini Wikidata'dan alır (CC0, kaynak gösterme zorunluluğu yok): data/ilceler.json

python tools/uygulama/ilce.py <natural_earth_klasörü> [kayitli.csv]
"""
import csv, io, json, os, re, sys, unicodedata, urllib.parse, urllib.request
from collections import defaultdict
from statistics import median
from shapely.geometry import Point, shape

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SORGU = """SELECT ?d ?dLabel ?c ?p ?pLabel WHERE { ?d wdt:P31 wd:Q1147395; wdt:P625 ?c. OPTIONAL{?d wdt:P131 ?p. ?p wdt:P31 wd:Q48336.}
SERVICE wikibase:label { bd:serviceParam wikibase:language "tr". } }"""
if len(sys.argv) > 2: ham = open(sys.argv[2], encoding="utf-8").read()
else: ham = urllib.request.urlopen(urllib.request.Request("https://query.wikidata.org/sparql?" + urllib.parse.urlencode(dict(query=SORGU)), headers={"Accept": "text/csv", "User-Agent": "district-map-builder/1.0"})).read().decode()

yukle = lambda n: json.load(open(f"{sys.argv[1]}/ne_10m_{n}.geojson", encoding="utf-8"))["features"]
TR = next(shape(f["geometry"]).buffer(.02) for f in yukle("admin_0_countries") if f["properties"]["ADM0_A3"] == "TUR")
IL = {f["properties"].get("name_tr") or f["properties"]["name"]: shape(f["geometry"]).buffer(.15) for f in yukle("admin_1_states_provinces") if f["properties"].get("adm0_a3") == "TUR"}
SEHIR = [(f["properties"].get("NAME_TR") or f["properties"].get("name_tr") or f["properties"]["NAME"], Point(f["geometry"]["coordinates"][:2])) for f in yukle("populated_places") if f["properties"]["ADM0_A3"] == "TUR"]

DUZELT = {"Kazan": "Kahramankazan", "Yahyal": "Yahyalı", "Diyadin'in": "Diyadin", "Kahta": "Kâhta"}
def temiz(ad):
    ad = re.sub(r"(\s*(\(.*?\)|[İi]lçesi|Bölgesi|, .*))+$", "", unicodedata.normalize("NFC", ad).strip()).strip()
    return DUZELT.get(ad, ad)
# Wikidata'da adı ya da yeri yanlış olanlar (başka haritayla karşılaştırıldı, 8 km'den çok sapıyor); gösterilmez
YANLIS = set("Arife Ilıca Posof Çayeli Dodurga Toroslar Karakoyunlu Karatay Alaca Beyşehir Pamukkale Güneysu Avanos Ulaş Devrekani Gerede Ergene Osmangazi Fındıklı Akşehir Tosya Dadaşkent Selçuklular Elazığ".split()) | {"Wikimedia yineleme sayfası"}

g = defaultdict(lambda: dict(ad="", il=set(), c=[]))
for r in csv.DictReader(io.StringIO(ham)):
    g[r["d"]]["ad"] = temiz(r["dLabel"]); g[r["d"]]["il"].add(r["pLabel"])
    g[r["d"]]["c"].append(tuple(re.findall(r"-?[\d.]+", r["c"])))
hane = lambda c: max(len(x.split(".")[-1]) if "." in x else 0 for x in c)
cikti, atilan, goren = {}, defaultdict(list), {}
for d in sorted(g.values(), key=lambda d: -max(hane(c) for c in d["c"])):  # ayrıntılı koordinat önce
    ad, il = d["ad"], sorted(x for x in d["il"] if x)
    if re.match(r"Q\d+$", ad) or not ad or ad.startswith("Merkez") or ad in YANLIS: atilan["adsız"].append(ad); continue
    n = max(hane(c) for c in d["c"])
    if n < 2: atilan["kaba koordinat"].append(ad); continue  # 0,1 derece 10 km eder
    iyi = [(float(c[0]), float(c[1])) for c in d["c"] if hane(c) == n] if n < 4 else [(float(c[0]), float(c[1])) for c in d["c"] if hane(c) >= 4]
    x, y = median(c[0] for c in iyi), median(c[1] for c in iyi); p = Point(x, y)
    if not TR.contains(p) or (il and il[0] in IL and not any(IL[i].contains(p) for i in il if i in IL)): atilan["ilinin dışında"].append(f"{ad} ({', '.join(il)})"); continue
    if any(ad == s and p.distance(q) < .25 for s, q in SEHIR): atilan["il merkezi zaten var"].append(ad); continue
    if (ad, tuple(il)) in goren: atilan["yinelenen"].append(f"{ad} {y:.2f},{x:.2f} / {goren[ad, tuple(il)]}"); continue
    if any(ad == a and abs(x - X) + abs(y - Y) < .2 for a, X, Y in cikti.values()): atilan["yinelenen"].append(ad); continue
    goren[ad, tuple(il)] = f"{y:.2f},{x:.2f}"; cikti[len(cikti)] = [ad, round(x, 4), round(y, 4)]
json.dump(sorted(cikti.values()), open(f"{KOK}/data/ilceler.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(cikti), "ilçe;", {k: (len(v), v[:40]) for k, v in atilan.items()})

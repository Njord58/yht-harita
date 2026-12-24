"""Çizim aracını tek HTML dosyası olarak paketler.

python paket.py mozaik_on_eki noktalar.json cikti.html [genişlik_piksel=130]

Yalnızca nokta dosyasındaki kaba hattın çevresindeki görüntü gömülür.
Yeni bir hat için önce 5-10 kaba noktalı bir dosya yazıp genişliği büyütmek yeterlidir.
"""
import base64, io, json, os, sys
import numpy as np
from PIL import Image
from ortak import oku, ornekle

on, nk, cik = sys.argv[1:4]
pay = int(sys.argv[4]) if len(sys.argv) > 4 else 130
M = np.load(on + ".npy", mmap_mode="r")
m = json.load(open(on + ".json"))
d, xy, t = oku(nk)
K = 256
_, c, _ = ornekle(xy, t, 200)
px = np.c_[(c[:, 0] - m["x0"]) / 10, (m["y1"] - c[:, 1]) / 10]
kume = set()
for x, y in px:
    for i in range(int((x - pay) // K), int((x + pay) // K) + 1):
        for j in range(int((y - pay) // K), int((y + pay) // K) + 1):
            if 0 <= i * K < m["W"] and 0 <= j * K < m["H"]:
                kume.add((i, j))
karo = {}
for i, j in sorted(kume):
    a = np.array(M[j * K:(j + 1) * K, i * K:(i + 1) * K]).astype("f4")
    a = np.clip((a - 18) / 190, 0, 1) ** 0.75 * 255          # koyu vadiler de okunsun
    b = io.BytesIO()
    Image.fromarray(a.astype("u1")).save(b, "JPEG", quality=84, subsampling=0)
    karo[f"{i},{j}"] = base64.b64encode(b.getvalue()).decode()
veri = dict(x0=m["x0"], y1=m["y1"], K=K, karo=karo, baslangic=d)
h = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "arac.html"), encoding="utf-8").read()
h = h.replace("/*VERI*/null", json.dumps(veri, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/"))
open(cik, "w", encoding="utf-8").write(h)
print(f"{len(karo)} karo, {os.path.getsize(cik) / 1e6:.1f} MB")

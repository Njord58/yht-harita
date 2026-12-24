"""Çizimi bir referansla karşılaştırır. YALNIZCA DENETİM: referansın çizgisi depoya veya uygulamaya girmez.

python olc.py noktalar.json referans.json

referans.json: sırayla [boylam, enlem, tünel_mi] listesi.
"""
import json, sys
import numpy as np
from pyproj import Transformer
from scipy.spatial import cKDTree
from ortak import oku, ornekle


def sik(p, t, adim=5.0):
    k = np.r_[True, np.hypot(*np.diff(p, axis=0).T) > 0.2]
    p, t = p[k], t[k]
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    q = np.arange(0, s[-1], adim)
    return np.c_[np.interp(q, s, p[:, 0]), np.interp(q, s, p[:, 1])], t[np.clip(np.searchsorted(s, q), 0, len(s) - 1)], s[-1]


d, xy, t = oku(sys.argv[1])
q, c, tn = ornekle(xy, t, 5)
R = json.load(open(sys.argv[2]))
x, y = Transformer.from_crs(4326, d["crs"], always_xy=True).transform([r[0] for r in R], [r[1] for r in R])
ref, rt, ru = sik(np.c_[x, y], np.array([bool(r[2]) for r in R]))
e, yakin = cKDTree(ref).query(c)
e2 = cKDTree(c).query(ref)[0]
yaz = lambda ad, v: len(v) and print(f"{ad:<34}{len(v) * 0.005:6.1f} km  medyan {np.median(v):4.0f} m  %95 {np.percentile(v, 95):4.0f} m  en çok {v.max():4.0f} m  ≤30 m %{(v <= 30).mean() * 100:.1f}")
print(f"Uzunluk: çizim {q[-1] / 1000:.2f} km, referans {ru / 1000:.2f} km\n")
yaz("Çizimden, açık hat", e[~tn])
yaz("Çizimden, tünel", e[tn])
yaz("Referanstan, açık hat", e2[~rt])
yaz("Referanstan, tünel", e2[rt])
print("\nParça parça (çizimden):")
s = np.r_[0, np.flatnonzero(np.diff(tn.astype(int))) + 1, len(q)]
for a, b in zip(s[:-1], s[1:]):
    if b - a > 1:
        print(f"  km {q[a] / 1000:5.1f}–{q[b - 1] / 1000:5.1f} {'tünel' if tn[a] else 'açık '}  medyan {np.median(e[a:b]):4.0f} m  en çok {e[a:b].max():4.0f} m")
ok = (e2[~rt] <= 30).mean() >= .95 and (e[~tn] <= 30).mean() >= .95
print("\nKabul (açık hatta en az %95 ≤ 30 m, iki yönde):", "GEÇTİ" if ok else "KALDI")

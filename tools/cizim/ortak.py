"""Çizim betiklerinin ortak parçası: nokta dosyasını okur, noktalardan yumuşak eğri geçirir."""
import json
import numpy as np
from scipy.interpolate import CubicSpline


def oku(yol):
    d = json.load(open(yol, encoding="utf-8"))
    p = d["noktalar"]
    return d, np.array([[q[0], q[1]] for q in p], float), np.array([bool(q[2]) for q in p])


def egri(xy):
    """Kiriş uzunluğuyla parametreli doğal kübik eğri (arac.html ile aynı hesap)."""
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(xy, axis=0).T))]
    return s, CubicSpline(s, xy, bc_type="natural")


def ornekle(xy, tunel, adim=25.0):
    """Eğriyi gerçek uzunluğa göre eşit aralıklı örnekler; (km, xy, tünel) döner."""
    s, c = egri(xy)
    u = np.unique(np.r_[np.arange(0, s[-1], 2.0), s])
    ince = c(u)
    yol = np.r_[0, np.cumsum(np.hypot(*np.diff(ince, axis=0).T))]
    # tünel ağızları örneklerin arasında kaybolmasın diye noktalar da eklenir
    agiz = yol[np.searchsorted(u, s)][[i for i in range(len(s)) if tunel[i] or (i and tunel[i - 1])]]
    q = np.unique(np.r_[np.arange(0, yol[-1], adim), agiz, yol[-1]])
    v = np.interp(q, yol, u)
    parca = np.clip(np.searchsorted(s, v, side="right") - 1, 0, len(s) - 2)
    return q, c(v), tunel[parca]

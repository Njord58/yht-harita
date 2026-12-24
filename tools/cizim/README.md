# Hat çizim aracı

Demiryolunu Sentinel-2 uydu görüntüsünden elle çizer. Çıktı bizim verimizdir; başka bir haritadan çizgi, tünel ya da hız kopyalanmaz.

`eskisehir-bilecik.html`, `bilecik-arifiye.html` ve `arifiye-pendik.html` tek başına açılır; kurulum ve internet gerekmez. Her birinde o kesimin görüntüsü ve çizimi vardır. Değişiklikler tarayıcıda saklanır, **Kaydet** ile JSON iner.

- Noktayı sürükle, ya da alttaki düzleştirilmiş şeritte rayın üstüne dokun.
- **Nokta ekle** açıkken dokunuş araya veya uca nokta koyar.
- **Buradan sonrası tünel**: seçili noktadan sonrakine kadar tünel sayılır.

Diğer sekiz kesimin paketleri (toplam yaklaşık 42 MB) depoyu şişirmemek için eklenmedi. Uydu kareleri nokta dosyasının `kaynak` alanında yazılıdır; `mozaik.py` ve `paket.py` ile yeniden üretilir.

## Dosyalar

| Dosya | İş |
|---|---|
| `mozaik.py` | Uydu karelerinden 10 m/piksel görüntü üretir |
| `paket.py` + `arac.html` | Aracı, görüntüsüyle birlikte tek HTML yapar |
| `uret.py` | Noktalardan uygulamanın okuyacağı GeoJSON'u üretir (25 m aralık) |
| `olc.py` | Çizimi bir referansla karşılaştırır; referans depoya girmez |

Veri: `data/hatlar/*.noktalar.json` (elle düzenlenen kaynak) ve `*.geojson` (üretilen; elle düzenlenmez).

## Yeni bir kesim

```bash
pip install numpy scipy pyproj rasterio pillow
python tools/cizim/mozaik.py /tmp/m 29.88 40.08 30.48 40.76 <kare1 TCI.tif> <kare2 TCI.tif>
python tools/cizim/paket.py /tmp/m kaba.noktalar.json kesim.html 300
python tools/cizim/uret.py data/hatlar/kesim.noktalar.json data/hatlar/kesim.geojson
```

`kaba.noktalar.json`, hattın yaklaşık yerini gösteren birkaç noktadır; biçimi mevcut nokta dosyasıyla aynıdır. Bir mozaik tek UTM dilimi içindir.

Değiştirilmiş Copernicus Sentinel verisi içerir (2026).

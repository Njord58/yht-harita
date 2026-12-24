# Helsinki canlı demo

`index.html` tek başına çalışır; tarayıcıda açmak yeterli. İnternet varsa konumları Digitraffic'in MQTT akışından sürekli alır, bağlantı kurulamazsa gömülü kayda geçer.

- `core.js`: takip çekirdeği (arayüzden bağımsız). Uygulamada TypeScript'e taşınacak.
- `template.html`: arayüz ve kendi harita çizicimiz.
- `index.html`: `pack.mjs` çıktısı, elle düzenlenmez.

## Yeniden üretme

`tools/helsinki` içindeki betikler, çalıştırılan klasörde `hel/` oluşturur. Python tarafı `rasterio`, `numpy`, `shapely` ister.

```bash
python3 tools/helsinki/fetch.py && python3 tools/helsinki/water.py && python3 tools/helsinki/simplify_water.py
```

```bash
node tools/helsinki/build.mjs hel hel/routes.json && node tools/helsinki/backtest.mjs hel hel/routes.json && node tools/helsinki/pack.mjs hel hel/routes.json
```

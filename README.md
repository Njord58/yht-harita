<picture><source media="(prefers-color-scheme: dark)" srcset="docs/logo/temirka-logo-koyu.svg"><img src="docs/logo/temirka-logo-acik.svg" alt="Temirka, tren yolculuk asistanı" width="420"></picture>

# Temirka

Hızlı trende giderken telefonundan nerede olduğunu, hızını ve sıradaki durağa varış saatini gösteren uygulama. İnternet kesilince de çalışır, tünelde treni hız hesabıyla ilerletir. React Native (Expo) ve TypeScript ile yazıldı; haritası kendi çizimimiz.

**Aç:** https://njord58.github.io/yht-harita/ (telefonda ana ekrana eklenebilir)

![Uygulama](docs/gorsel/uygulama.png)

## Neler yapıyor?

- Anlık hız, sıradaki durak, varış saati ve payı, kalan duraklar
- İneceğin durağa 10 dakika kala uyarı; biletteki saati yazarsan kaç dakika geç kaldığı
- Sefer seçmeden "Konumum": hangi hattasın, sıradaki istasyon kaç km
- Yanlış seferi seçersen fark eder, doğrusunu önerir
- 1.444 km hızlı tren hattı, 31 durak; yapımı süren hatlar kesik çizgiyle (yaklaşık)
- Android uygulamasında ekran kapalıyken de sürer. Tarayıcıda ekran açık kalmalı.
- Yolculuk kaydı telefonda durur, sen paylaşmadıkça bir yere gitmez.

Bütün trenlerin canlı yerini göstermez, yalnız senin bindiğin treni izler. Nedeni: [raporda "Canlı tren konumu"](docs/RAPOR.md#canlı-tren-konumu). TCDD'nin resmî uygulaması değildir; biletteki saat esastır.

## Çalıştırma

Node 22 gerekir.

```bash
cd mobil
npm install
npm run web
```

Testler `npm test`, tür denetimi `npm run tip`. Android paketi GitHub Actions'ta derlenir ("Android APK" iş akışı).

## Klasörler

| Klasör | İçinde ne var? |
|---|---|
| `mobil/` | Uygulama. `src/core` hesaplar, `src/map` harita, `src/screens` ekranlar, `src/sources` konum kaynakları |
| `data/` | Çizdiğimiz hatlar, eğimler, ilçe adları, yapımı süren hatlar |
| `tools/` | Uydudan çizim aracı, veri hazırlama, sanal telefon denemeleri |
| `docs/` | [Rapor](docs/RAPOR.md), [plan ve ölçümler](docs/PLAN.md), [konu konu notlar](docs/notlar) |
| `demo/helsinki/` | Tahmin yönteminin Helsinki'deki gerçek tren konumlarıyla sınanması |
| `uygulama/` | Yayındaki web sürümü (üretilir, elle düzenlenmez) |
| `eski/` | Projenin ilk hâli |

## Veri kaynakları

Hatlar Sentinel-2 görüntüsünden çizildi (contains modified Copernicus Sentinel data 2026). Eğimler Copernicus DEM GLO-30, kıyı ve şehirler Natural Earth (kamu malı), ilçe adları Wikidata (CC0).

Tren fotoğrafları Wikimedia Commons'tan, çeken ve lisanslar [listede](mobil/assets/tren/KAYNAK.md).

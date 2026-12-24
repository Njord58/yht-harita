# 03 · Ekran kapalıyken takip (Android)

Tarayıcı ekran kapanınca GPS'i durdurur; bu iş kurulan uygulama ister. iPhone'da web sürümü kullanılıyor, orada ekran açık kalmalı.

**Nasıl çalışıyor:** Yolculuk başlayınca kalıcı bildirimli bir konum servisi açılır (`expo-location/next`, `mobil/src/sources/gps.ts`). "Uygulama kullanılırken" izni yeter. Ekran döngüsü arka planda durduğu için kayıt ve bildirim her ölçüm geldiğinde yürütülür (`useTrip.ts`, `housekeep`). Yolculuk bitince servis kapanır.

**Deneme (sanal Android 14, 24 Aralık 2026):** Ekran 3,5 dakika kapalı tutuldu, saniyede bir konum verildi. Beslenen yaklaşık 249 konuma karşı 249 ölçüm kaydedildi, bildirimdeki kalan yol 23 km'den 11 km'ye indi, bitişte servis kapandı. `tools/uygulama/emulator.py` her APK derlemesinden sonra bunu yineler.

**Önceki başarısız denemeler:** Eski görev yolu (`startLocationUpdatesAsync`) ve yeni yolun ilk denemesi 2 çekirdekli sanal telefonda ekran kapanınca ilerlemedi. Aynı APK, 4 çekirdek ve 4 GB bellekle geçti. Yani o başarısızlıkların en azından biri zayıf sanal telefondandı; eski yol güçlü telefonda yeniden denenmedi.

**Bilinmeyen:** Gerçek telefonda ve saatler süren yolculukta denenmedi. Bazı üreticilerin pil tasarrufu servisi yine de kapatabilir.

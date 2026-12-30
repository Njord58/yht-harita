# 02 · Gerçek yolculuk denemeleri (Bilecik–Ankara)

Plan: 3 farklı dönemde yaklaşık 4 tren. Kayıt Android uygulamasında ve web sürümünde GPS ile başlayınca kendiliğinden tutulur.

1. Evde, internet varken uygulamayı bir kez aç. Sonra uçak modunda da açıldığını dene.
2. Binince **İstanbul – Ankara** seferini, Ankara yönünü seç. Tren modelini ve biletteki durakları işaretle (Bilecik’ten önceki duraklar sonucu etkilemez). İneceğin durağı seç, biletteki varış saatini yaz.
3. Tren Bilecik’teyken "GPS ile başla"ya bas. "Kaydediliyor" yazısını gör.
4. Android uygulamasında ekran kapanabilir; son uygulamalar listesinden kaydırıp atma, takip durur. Web sürümünde ekran açık ve sayfa önde kalmalı. Şarj aleti al.
5. İnince "Yolculuğu bitir", sonra "Kayıtlı yolculuklar" altından "Paylaş".

Karşılaştırma: `node tools/uygulama/karsilastir.ts kayit.txt`. Kesim kesim gerçek ve model süresini, durak beklemelerini, ekrandaki tahminin hatasını verir.

Düzeltme yöntemi: ilk 2 yolculukla hız sınırları ve beklemeler ayarlanır, kalanlar ayara katılmadan sınav olarak kullanılır. Aynı yolculukla hem ayar hem sınav yapılırsa sonuç olduğundan iyi görünür.

Kayıtlar kişisel konum içerir. Depo herkese açık olduğu için kayıt dosyası depoya konmaz.

## Sonuçlar

1. **Bilecik–Ankara, HT80000.** Düz yolda tren modelden hızlı (250 km/sa, model 223), duraklarda beklemesi modelden uzun. İki hata birbirini götürdüğü için Ankara tahmini tuttu.
2. **Ankara–Sivas.** Yolun neredeyse tamamında uydu yoktu. Telefon hız içermeyen baz istasyonu konumu verdi; doğruluğu 100 m yazdığı hâlde birkaç km yanıldı. Uygulama bunu uydu ölçümü sandı ve Yıldızeli–Sivas arasında yanlışlıkla "hatta değilsin" dedi. Artık baz istasyonu konumu yalnız tahmini kendine çeker; hat dışını, ters yönü ya da durmayı kanıtlamaz. Kayıt yeniden oynatılınca yanlış uyarı kayboldu, gerçek yerin tahmini bandın içinde kalma oranı %55'ten %86'ya çıktı. Kayıttaki ölçümler hattın çizimini doğrulayacak kadar hassas değildir.

## Kayda göre ayarlananlar

- **Hız:** Eskişehir–Polatlı arasında süre payı kaldırıldı (`PACES`, `data/kisitlar.ts`). Gerçek 42,5 dk; model 49,1 iken 43,8 oldu. Yozgat–Yıldızeli zaten tutuyordu (44,6 / 45,1), ona dokunulmadı.
- **Tahmin aralığı:** en yakın durakta bile ±1 dk, aradaki her durak için ek pay. Gerçek varışın aralıkta kalma oranı iki kayıtta %74'ten %87'ye çıktı. Aynı iki kayıtla ayarlandı; bağımsız sınavı sonraki yolculuktur.
- **Bilinen eksik:** durak beklemeleri modelde kısa (Yozgat'ta yaklaşık 5 dk beklendi, model 1 dk sayar). Ayarı öğrencinin kararıyla şimdilik değişmedi, bu yüzden varışlar biraz erken gösterilir.
- **Yolda durak çıkarma:** durak listesindeki "Çıkar" ve "Ekle". Takip ve kayıt kesilmez.

# 02 · Gerçek yolculuk denemeleri (Bilecik–Ankara)

Plan: 3 farklı dönemde yaklaşık 4 tren. Kayıt yalnız web sürümünde var ve GPS ile başlayınca kendiliğinden tutulur.

1. Evde, internet varken uygulamayı bir kez aç. Sonra uçak modunda da açıldığını dene.
2. Binince **İstanbul – Ankara** seferini, Ankara yönünü seç. Tren modelini ve biletteki durakları işaretle (Bilecik’ten önceki duraklar sonucu etkilemez).
3. Tren Bilecik’teyken "GPS ile başla"ya bas. "Kaydediliyor" yazısını gör.
4. Ekran açık ve uygulama önde kalsın. Başka uygulamaya geçilirse tarayıcı GPS’i durdurur. Şarj aleti al.
5. İnince "Yolculuğu bitir", sonra "Kayıtlı yolculuklar" altından "Paylaş".

Karşılaştırma: `node tools/uygulama/karsilastir.ts kayit.txt`. Kesim kesim gerçek ve model süresini, durak beklemelerini, ekrandaki tahminin hatasını verir.

Düzeltme yöntemi: ilk 2 yolculukla hız sınırları ve beklemeler ayarlanır, kalanlar ayara katılmadan sınav olarak kullanılır. Aynı yolculukla hem ayar hem sınav yapılırsa sonuç olduğundan iyi görünür.

Kayıtlar kişisel konum içerir. Depo herkese açık olduğu için kayıt dosyası depoya konmaz.

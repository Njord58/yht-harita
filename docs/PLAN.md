# YHT Harita: üretim öncesi plan

Tarih: 24 Aralık 2026. Girdiler: eski `index.html` / `sw.js`, önceki yapay zekâ sohbeti (PDF) ve bu planda yapılan ölçümler.

## 1. Ürün

Trendeki yolcunun telefonunda çalışan, internetsiz de iş gören bir takip uygulaması. Konumu telefonun GPS'inden alır; tren konumunu tünelde de tahmin eder; sıradaki durağa ve son durağa varışı bir aralıkla gösterir. Haritası kendi çizimimizdir.

Kapsam dışı: bilet/koltuk satışı, tüm trenleri canlı izleme (TCDD'nin herkese açık bir canlı konum verisi bilinmiyor).

**Platform:** Expo + React Native + TypeScript. Ders React Native istiyor. Expo aynı kodu web'de de çalıştırabilir.

## 2. Eski kodda bulunan sorunlar

| Sorun | Kanıt | Yeni çözüm |
|---|---|---|
| Duraklar düz çizgiyle bağlı | Akdağmadeni–Yıldızeli'nde çizgi raydan 13,1 km, Arifiye–Bilecik'te 9,7 km sapıyor. Eşik 9 km olduğundan uygulama trendeyken "Hat üzerinde değil" diyebilir | Gerçek ray geometrisi |
| Durak koordinatları hatalı | En yakın raya uzaklık: Akdağmadeni 13,1 km, Sorgun 2,4 km, Bilecik 2,2 km, Kayaş ve Gebze yaklaşık 1,9 km | Her durak hatta oturtulur, testle denetlenir |
| Yön hiç değişmiyor | `kilit*0.8 + yön*0.2` işareti, kilit ±1 iken her zaman kilidin işaretidir. İlk ölçüm yanlışsa yön sayfa yenilenene kadar yanlış kalır | Son 20–30 sn'lik net ilerleme |
| Tünelde ekran donuyor | Tüm hesap GPS olayına bağlı | GPS'ten bağımsız saniyelik döngü |
| ETA = mesafe / anlık hız | Durakta sonsuz, frenlemede yanlış | Hız profili (bölüm 5) |

Uzaklıklar, yalnızca denetim için kullanılan OSM kaynaklı ray verisine göredir.

## 3. Önceki sohbetin değerlendirmesi

**Aynen alınanlar:** hat boyunca tek sayı (ilerleme) ile takip, veri kaynağı soyutlaması, simülasyon, kesinti enjeksiyonu, ± belirsizlik gösterimi.

**Düzeltilenler:**

1. Yön kilidine "kararsız" demişti. Tersine, hiç dönmüyor.
2. Önerdiği `tick()` ilk 3 saniyeyi kaybediyor: `lastTickT` ilerliyor ama konum ilerlemiyor. 250 km/sa'te her kesintide yaklaşık 208 m hata.
3. Kötü konum süzgeci yalnızca tahmin modunda çalışıyor. GPS modunda gelen baz istasyonu konumu doğrudan kabul ediliyor. Süzgeç her modda çalışmalı.
4. Tahmin çok kayarsa doğru GPS de sonsuza dek reddedilebilir. Art arda gelen, birbiriyle tutarlı ölçümler takibi yeniden başlatmalı.
5. "Tünelde son hızı koru" kuralı durağa yaklaşırken yanlış. Hız, profilden gelmeli.
6. Hattı OSM'den gömmeyi önermişti. Bu, haritada kaynak gösterme zorunluluğu getirir; isteğimizle çelişir.
7. 8 haftalık takvim artık geçerli değil. Sohbet 4–6 hafta önceyse 2–4 hafta kaldı.

## 4. Kendi haritamız

### Kaynak kararı

| Kaynak | Kullanım | Uygulamada yazı gerekir mi? |
|---|---|---|
| Natural Earth | Kıyı, sınır, göl, nehir, şehir, kaba konvansiyonel hat | Hayır, kamu malı |
| Sentinel-2 uydu görüntüsü (10 m) | Rayları kendimiz çizeriz | Harita altına değil, Hakkında ekranına tek satır |
| Kendi GPS kayıtlarımız | Çizimi düzeltme | Hayır |
| OpenStreetMap / Overture | Yalnızca bizde kalan doğruluk karşılaştırması; uygulamaya girmez | Girerse evet |
| Google, Esri görüntüsü | Kullanılmaz; çizim için kullanım koşulları ayrıca incelenmeli | – |

Sentinel lisansı, uyarlanmış veri dağıtılırken "Contains modified Copernicus Sentinel data [yıl]" notunu ister. Yalnızca çizgi dağıtmanın bu kapsama girip girmediğini lisansta net bulamadık; bu yüzden güvenli yol Hakkında satırıdır. Bu bir hukuki görüş değildir.

OSM'yi karşılaştırmada kullanırken çizgi, tünel veya hız etiketi **kopyalanmaz**; sapma çıkarsa uydu görüntüsüne dönülüp yeniden çizilir.

### Denendi

- Polatlı çevresinde YHT hattı 10 m Sentinel-2 görüntüsünde gözle seçiliyor ve referans hatla örtüşüyor.
- Natural Earth'te konvansiyonel ağ var, YHT hatları yok ve çizgiler kaba. Tek başına yetmez.
- Referans veride Türkiye ve yakın çevresinde 13.119 ray parçası var. Planlanan bazı hatlar inşaat/işletme ayrımı güvenilmez biçimde işaretli, hız sınırı alanı ise tamamen boş. Yani hazır veri alsaydık bile ayıklama gerekecekti.

### Çizim yöntemi

1. Hat üzerinde elle seyrek kontrol noktaları konur.
2. Betik, uydu görüntüsünde bu noktalar arasında raya en uygun yolu bulur.
3. Eğriler yumuşatılır, 25 m aralıkla örneklenir.
4. Tüneller görüntüde görünmez: iki portal işaretlenir, arası eğriyle bağlanır ve `tahmini` olarak etiketlenir.
5. Betik referansla sapmayı raporlar. Kabul: açık hatta %95 ≤ 30 m.

### Hat kademeleri

- **A:** YHT/HT işletme hatları. Tam hassasiyet, takip ve ETA çalışır.
- **B:** Konvansiyonel ana hatlar. Harita için yeterli hassasiyet, ETA yok.
- **C:** İnşaat ve test hatları. Kesikli çizgi, takip yok.

Her hatta `durum`, `kaynak` ve `son doğrulama tarihi` alanı bulunur. Aramada çıkan, yayından önce resmî kaynaktan teyit edilecek durumlar: Osmaneli–Bursa test sürüşünde (Kasım 2026); Çerkezköy–Kapıkule'nin 9 Ekim 2026'da açıldığı tek kaynakta geçiyor; T26 tüneli kazıldı ama açılmadı, hedef 2027 ortası.

### Görünüm

Koyu zemin, ince il sınırları, sakin su rengi; YHT kalın ve parlak, konvansiyonel ince ve soluk, tünel kesikli, inşaat noktalı. Yakınlaştıkça önce büyük garlar, sonra ara duraklar, sonra ilçe adları çıkar. Karo yok, internet yok. Çizim için ilk tercih Skia; olmazsa SVG. Karar ilk aşamadaki performans denemesiyle verilir.

## 5. Varış tahmini

### İzin verilen hız

Hattın her 25 metresi için şunların **en düşüğü**:

- hattın işletme hızı,
- tren modelinin azami hızı,
- kurp sınırı: `V = √(R × (dever + dever eksikliği) / 11,8)`; R kendi geometrimizden,
- gar, makas, tünel ve şehir içi kesim sınırı,
- geçici kısıtlar (bakım, heyelan, hava): tarihli, elle güncellenen tablo.

Sonra ileri geçişte hızlanma, geri geçişte frenleme uygulanır. Trenin yavaşlamaya **önceden** başlaması böyle çıkar. Süre bu eğriden toplanır, her durağın bekleme süresi eklenir.

Örnek: bakanlığa göre Bozüyük–Bilecik arasında yaklaşık 9,2 km konvansiyonel hatta ortalama 55 km/sa ile gidiliyor. 250 km/sa varsayan bir hesap burada tek başına yaklaşık 8 dakika yanılır.

### Tren modelleri

| Model | Azami hız | Not |
|---|---|---|
| HT65000 (CAF) | 250 km/sa | 6 vagon |
| HT80000 (Siemens Velaro) | 300 km/sa | 8 vagon, 200 m |

Hızlanma ve frenleme değerleri için güvenilir kaynak bulunamadı. Başlangıçta varsayım olarak girilir, kodda `varsayım` diye işaretlenir, GPS kayıtlarıyla ayarlanır. Model kullanıcıya sorulur; bilinmiyorsa yavaş olan alınır.

### Canlı düzeltme

Gerçek hız profille karşılaştırılır; tren sürekli %8 yavaşsa kalan süre de düzeltilir. Ekranda tek dakika değil aralık gösterilir: "14.32 (14.30–14.36)".

**Bilemeyeceğimiz şeyler:** sinyalde bekleme, karşı tren, anlık arıza, duyurulmamış hız kısıtı. Bunlar önceden tahmin edilemez, ancak tren yavaşlayınca yansır.

## 6. Mimari

```
src/
  core/      saf TypeScript: geo, tracker, speedProfile, eta   (arayüz bilmez, test edilir)
  sources/   GpsSource, SimulatedSource, ReplaySource, GlitchInjector
  data/      hatlar, duraklar, trenler, kısıtlar, altlık harita
  map/       kendi harita çizicimiz
  screens/   Yolculuk, Harita, Hatlar, Geçmiş, Hakkında
tools/       uydu çizimi, sapma raporu, Helsinki indirme (uygulamaya girmez)
```

## 7. Doğrulama

Helsinki kaynağı denendi: S 33 seferinin 22 Aralık kaydında 7.799 nokta, tipik 2 sn aralık, 201 km/sa tepe hız ve 663 sn'ye varan boşluk var. Algoritma testi için uygun. Referans hat olarak aynı trenin başka günkü kaydı kullanılır; böylece Finlandiya haritası gerekmez.

| Ölçüt | Hedef |
|---|---|
| 120 sn kesintide medyan sapma | ≤ 250 m |
| Gerçek konumun ± aralığına düşme oranı | ≥ %90 |
| 5 km'lik sahte sıçramanın reddi | %100 |
| GPS dönünce toparlanma | ≤ 10 sn |
| 30 dk uzaktaki durağa ETA hatası | ≤ 3 dk |
| Haritada kaydırma | orta seviye telefonda akıcı |

Hedefler başlangıç değeridir; ilk ölçümden sonra gerekçesiyle güncellenir. Helsinki algoritmayı sınar, Türkiye hattını sınamaz. **En az bir gerçek YHT yolculuğunun GPS kaydı gerekir.**

## 8. Aşamalar (3 haftalık takvim varsayımı)

| Aşama | İş | Bitti sayılması için |
|---|---|---|
| 1. hafta başı | Expo iskeleti, `core/`, simülasyon, Skia denemesi | Testler geçiyor, sahte tren telefonda hareket ediyor |
| 1. hafta sonu | Uydu çizim aracı, Ankara–Eskişehir pilotu | Sapma ≤ 30 m |
| 2. hafta | Kalan A hatları, altlık harita, hız profili ve ETA, Helsinki raporu | Bölüm 7 tablosu dolu |
| 3. hafta başı | B ve C hatları, ekranlar, yolculuk kaydı | Uçak modunda baştan sona demo |
| 3. hafta sonu | Gerçek yolculuk ayarı, rapor, sunum | Prova yapıldı |

Pilot tutmazsa durup kaynak kararını yeniden konuşuruz; diğer hatlara geçmeyiz.

**Süre daralırsa atılma sırası:** Geçmiş ekranı → C hatları → B hatlarının ince çizimi. Takip, tünel tahmini ve ETA atılmaz.

Arka planda konum izleme ilk sürümde yok; ekran açık kalır. Eğim etkisi de sonraya bırakıldı.

## 9. Ders tarafı

Her aşamada `docs/` altına iki kısa kayıt girer: modülün düz Türkçe anlatımı (hoca sorarsa) ve yapay zekâ kullanım günlüğü (ne istendi, ne değiştirildi).

## 10. Netleşmesi gerekenler

1. Teslim tarihi ve hocanın not ölçütleri.
2. Hakkında ekranındaki tek satırlık Sentinel notu kabul mü?
3. Telefon Android mi iPhone mu?
4. Teslimden önce YHT ile yolculuk mümkün mü?

## Kaynaklar

- T26 ve Bozüyük–Bilecik: [Ulaştırma Bakanlığı](https://www.uab.gov.tr/haberler/ankara-istanbul-yht-seferleri-yarim-saat-kisalacak/), [TV100](https://www.tv100.com/ankara-istanbul-yht-hattinda-sure-kisaliyor-hedef-3-saat-37-dakika-haber-852164), [RayHaber](https://rayhaber.com/2026/11/bilecikteki-t26-tunelinde-delme-calismalari-tamamlandi/)
- Hat durumları: [Vikipedi](https://tr.wikipedia.org/wiki/T%C3%BCrkiye'de_y%C3%BCksek_h%C4%B1zl%C4%B1_demiryolu), [Bursa Hakimiyet](https://www.bursahakimiyet.com.tr/bursa/bursa-hizli-tren-ne-zaman-acilacak-9-kasim-2026-bursa-ankara-ve-bursa-istanbul-yht-seferleri-son-durum-1747487)
- Trenler: [HT65000](https://en.wikipedia.org/wiki/TCDD_HT65000), [HT80000](https://en.wikipedia.org/wiki/TCDD_HT80000)
- Lisanslar: [Copernicus Sentinel](https://ads.atmosphere.copernicus.eu/licences/ec-sentinel), [OSM kaynak gösterme](https://osmfoundation.org/wiki/Attribution), [Natural Earth](https://www.naturalearthdata.com/about/)

Haber, Vikipedi ve lisans bilgileri arama özetlerinden alındı; bu sayfaların tam metni okunamadı.

# YHT Harita: üretim öncesi plan

Tarih: 24 Aralık 2026. Girdiler: eski `index.html` / `sw.js`, önceki yapay zekâ sohbeti (PDF) ve bu planda yapılan ölçümler.

## 1. Ürün

Trendeki yolcunun telefonunda çalışan, internetsiz de iş gören bir takip uygulaması. Konumu telefonun GPS'inden alır; tren konumunu tünelde de tahmin eder; sıradaki durağa ve son durağa varışı bir aralıkla gösterir. Haritası kendi çizimimizdir.

Kapsam dışı: bilet/koltuk satışı, tüm trenleri canlı izleme (TCDD'nin "Trenim Nerede" sayfası var, ama kullanım koşulları veriyi başka uygulamada göstermeyi yasaklıyor; `docs/RAPOR.md`).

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

### Eskişehir–İstanbul koridoru denemesi

Altı bölgenin uydu görüntüsüne bakıldı ve koridor, Overture'daki OSM kaynaklı referans hatla ölçüldü (yalnızca denetim).

| Kesim | Uzunluk | Tünel | Uydudan görünürlük |
|---|---|---|---|
| Eskişehir–Bozüyük | 46 km | yok (yanlış; aşağıdaki düzeltmeye bak) | Açık arazide belirgin |
| Bozüyük–Bilecik | 32 km | 3 tünel, 6,8 km (yanlış; aşağıdaki düzeltmeye bak) | Zor: kıvrımlı, karayoluyla karışıyor |
| Bilecik–Arifiye | 86 km | 19 tünel, 29,8 km (en uzunu 4,1 km) | Tünel ağızları ve aradaki açık kesimler seçiliyor |
| Arifiye–İzmit | 40 km | 1 kısa | Otoyol ve gölle yan yana, dikkat ister |
| İzmit–Gebze | 47 km | 8 kısa, 2,4 km | Kıyıda seçiliyor, şehirde zor |
| Gebze–Pendik | 19 km | yok denecek kadar | Şehir içi, zor |

Uzunluklar referans veride en kısa yoldan hesaplandı; trenin kullandığı hatla birebir aynı olmayabilir. 250 km/sa'te 4,1 km yaklaşık 1 dakikadır.

**Otomatik çizim başarısız.** 1,5 km'de bir doğru nokta verildiğinde bile betiğin çizgisi yola, dereye kaydı: kesimine göre hattın yalnızca %30–60'ı 30 m içinde kaldı. Aynı noktaları düz çizgiyle birleştirmek çoğu kesimde daha iyiydi.

**Elle nokta + yumuşak eğri yeterli görünüyor.** Tıklamalar referans üzerinde 10 m hatayla benzetildi:

| Nokta aralığı | Koridorda nokta | Açık hatta ≤ 30 m |
|---|---|---|
| 500 m | yaklaşık 500 | %96 |
| 750 m | yaklaşık 350 | %89 |
| 1.000 m | yaklaşık 280 | %75 |

Bu bir benzetimdir; gerçek tıklama, rayın görülemediği yerlerde daha kötü çıkabilir. Tünel içinde medyan sapma 20 m, ama %5'lik kuyruk yaklaşık 200 m.

### Çizim yöntemi

1. Uydu görüntüsü üzerinde 500 m'de bir, kıvrımlı yerde daha sık nokta konur (basit bir tıklama aracı yazılır).
2. Noktalardan yumuşak eğri geçirilir, 25 m aralıkla örneklenir.
3. Tünellerde iki ağız işaretlenir, arası eğriyle bağlanır ve `tahmini` olarak etiketlenir.
4. GPS yolculuk kaydı geldikçe çizgi onunla düzeltilir.
5. Betik referansla sapmayı raporlar. Kabul: açık hatta %95 ≤ 30 m.

### Pilot sonucu: Bilecik–Arifiye (24 Aralık 2026)

Çizgi, Sentinel-2 görüntüsüne bakılarak 158 noktayla çizildi ve referansla ancak bittikten sonra karşılaştırıldı.

| | Uzunluk | Medyan sapma | %95 | ≤ 30 m |
|---|---|---|---|---|
| Açık hat, çizimden referansa | 55,5 km | 5 m | 15 m | %100 |
| Açık hat, referanstan çizime | 55,8 km | 5 m | 16 m | %99,1 |
| Tünel, çizimden referansa | 29,9 km | 20 m | 242 m | %59 |

**Açık hatta kabul ölçütü geçildi.** Kalanlar:

- **Dört kısa açık aralık ilk çizimde kaçtı.** Biri (Osmaneli tünelinin kuzey ucu, yaklaşık 300 m) görüntüde seçiliyordu ve oradan 3 noktayla eklendi; bakılacak yeri referans gösterdi. Diğer üçünde (her biri 100 m'den kısa) 10 m'lik görüntüde ray seçilmiyor, çizgide tünel olarak duruyorlar.
- **Üç uzun tünelde çizgi raydan uzak:** Osmaneli kuzeyi (4,8 km) medyan 135 m, Geyve çıkışı (4,7 km) 138 m, Doğançay kuzeyi (4,2 km) 47 m. Tünelin içi uydudan görülemez. Hat boyunca mesafe (ETA'nın kullandığı) az etkilenir: toplam uzunluk farkı 85,3'e karşı 85,7 km. Düzeltme yolu gerçek yolculuk kaydıdır; tünelde GPS olmadığından o da yalnızca ağızları kesinleştirir.
- Referans da hatasız sayılmaz; ölçülen, iki çizginin birbirine uzaklığıdır.
- Çizimi yapan, referansın kaba bir resmini daha önce görmüştü; koordinatlar görüntüden okundu ama ölçüm tam kör değildir.

### İkinci kesim: Eskişehir–Bilecik (24 Aralık 2026)

206 noktayla çizildi, pilotun ilk noktasına birebir bağlanıyor. Uzunluk 75,0 km, 10 tünel.

| | Uzunluk | Medyan sapma | %95 | ≤ 30 m |
|---|---|---|---|---|
| Açık hat, çizimden referansa | 55,8 km | 9 m | 23 m | %97,7 |
| Açık hat, referanstan çizime | 55,2 km | 9 m | 21 m | %98,8 |
| Tünel, çizimden referansa | 19,3 km | 23 m | 190 m | %56 |

**Açık hatta kabul ölçütü geçildi.** Çizimden referansa 30 m'yi aşan yerlerin çoğu iki uçta: referans hat bizim çizgimizden yaklaşık 300 m içeride başlayıp bitiyor. İki uçtan 400 m çıkarılınca oran %98,7, en büyük sapma 36 m.

- **Önceki tablo düzeltmesi.** Yukarıdaki "Eskişehir–Bozüyük tünelsiz" ve "Bozüyük–Bilecik 3 tünel" satırları en kısa yol hesabından geliyordu ve büyük ölçüde eski hattı izlemişti. YHT hattında İnönü–Bozüyük arasında yaklaşık 4,2 km, Bozüyük çıkışında 3,3 km tünel var.
- **Hangi hat kullanılıyor?** Bu vadide eski hat, yeni hat ve yapımı süren T26 yan yana; görüntü hangisinde tren işlediğini söylemez. Seçim bakanlığın T26 açıklamasına ve referanstaki "yapımda" etiketine dayanıyor. Koordinatlar görüntüden okundu.
- **T26 atlaması.** Çizimde trenler yeni hattan ayrılıp T26'nın kuzey ağzında geri dönüyor; bu parça 11,2 km. Bakanlık "yaklaşık 9,2 km konvansiyonel hat" diyor. Fark, bağlantı tünellerinin sayılıp sayılmamasından gelebilir; doğrulanmadı. T26 açılınca bu parça yeniden çizilecek.
- **Atlamadaki iki tünel en zayıf yer:** medyan 107 m ve 97 m, en çok 280 m sapma.
- Ölçüm tam kör değil: hattı seçerken referansın bazı noktalara uzaklığına önceden bakıldı. Çizgi bu bilgiyle kaydırılmadı.

### Üçüncü kesim: Arifiye–Pendik (24 Aralık 2026)

417 noktayla çizildi, Bilecik–Arifiye'nin son noktasına bağlanıyor. Uzunluk 106,0 km, 7 tünel (2,4 km). Üç kesimle Eskişehir–Pendik tek parça: 266,3 km.

| | Uzunluk | Medyan sapma | %95 | ≤ 30 m |
|---|---|---|---|---|
| Açık hat, çizimden referansa | 103,6 km | 6 m | 21 m | %99,6 (ilk çizim %98,6) |
| Açık hat, referanstan çizime | 103,1 km | 6 m | 20 m | %99,6 (ilk çizim %98,9) |
| Tünel, çizimden referansa | 2,5 km | 15 m | 35 m | %85 |

**Açık hatta kabul ölçütü ilk çizimde de geçildi.** Ölçümden sonra iki yer görüntüye dönülüp düzeltildi; bakılacak yeri referans gösterdi:

- **Tuzla'da yaklaşık 900 m sokağa kaymıştı** (en çok 163 m sapma). Demiryolu görüntüde seçiliyordu, oradan yeniden çizildi.
- **İki kapalı geçiş açık sayılmıştı:** Sapanca Gölü'nün doğusu ve Osmangazi Köprüsü'nün altı. Görüntüde ray buralarda kayboluyor; tünel olarak işaretlendi.

Kalanlar:

- Referansta tünel görünen üç kısa yer (Hereke batısı 232 m, Dilovası 136 m, Tuzla doğusu 86 m) çizimde açık hat. Görüntüde belirtisi yok.
- **Eskihisar kıyısında iki iz var.** 2017 ve 2018 görüntülerinde kısa tünelli hat zaten duruyor; kıyıdaki parlak şerit 2019'da beliriyor. YHT 2014'ten beri işlediği için tünelli hat çizildi. Şeridin ne olduğu doğrulanmadı.
- Pendik ucu görüntüdeki istasyon alanına kondu; referans hat orada 64 m uzakta.
- Referansın paralel hatlarından çizime yakın olanı seçildi; yan yana hatlarda ölçüm bu yüzden biraz iyimser olabilir.

Yöntemi asıl kurtaran, hattı düzleştirip gösteren **şerit görünümü** oldu: ilk noktalar yer yer 30 m kaymıştı, bir tur düzeltmeyle bu sapmalar giderildi. Araç ve kullanım: `tools/cizim/README.md`.

### Bütün hızlı tren hatları (24 Aralık 2026)

İşletmedeki bütün hızlı tren güzergâhları çizildi: 11 dosya, toplam 1.443,7 km. Çerkezköy–Kapıkule dışında hepsi birbirine tam aynı noktada bağlanıyor. Genel görünüm: `docs/gorsel/yht-agi.png`.

| Kesim | Uzunluk | Tünel | Açık hat ≤ 30 m, ilk çizim | Açık hat ≤ 30 m, düzeltilmiş | Tünel medyan / en çok sapma |
|---|---|---|---|---|---|
| Eskişehir–Ankara | 245,4 km | 1,4 km | %90,5 | %97,9 | 6 / 14 m |
| Polatlı–Konya | 212,5 km | 2,2 km | %92,2 | %97,9 | 15 / 53 m |
| Polatlı üçgeni (Eskişehir–Konya kolu) | 4,1 km | – | ölçülmedi | ölçülmedi | – |
| Konya–Karaman | 102,2 km | – | %91,0 | %99,6 | – |
| Ankara–Akdağmadeni | 313,8 km | 54,3 km | %95,8 | %99,5 | 20 / 126 m |
| Akdağmadeni–Sivas | 92,0 km | 15,1 km | %88,3 | %96,4 | 18 / 78 m |
| Pendik–Halkalı | 55,4 km | 12,5 km | %82,6 | %98,3 | 127 / 742 m |
| Çerkezköy–Kapıkule | 151,9 km | 2,4 km | %95,5 | %99,6 | 6 / 16 m |

Oranlar çizimden referansa ölçüldü. Ölçülen yedi kesim, düzeltmeden sonra kabul ölçütünü (iki yönde en az %95) geçiyor. **İlk çizimde yalnızca Ankara–Akdağmadeni ve Çerkezköy–Kapıkule geçmişti.**

- **Yöntem değişti.** Kaba noktalar gözle kondu, sonra bir betik onları görüntüdeki ince çizgiye oturttu, şerit görünümünde elle düzeltildi. İlk üç kesim tamamen elle çizilmişti.
- **Düzeltmeler bağımsız ölçüm değildir.** Nereye bakılacağını referans gösterdi, yeni yer görüntüden okundu. Düzeltilmiş oranlar bu yüzden iyimserdir.
- **Marmaray tüneli kaba.** İstasyonların bilinen yaklaşık yerlerinden geçirildi; referanstan 742 m'ye kadar ayrılıyor. Haritada yakınlaşınca görünür. Kesimin toplam uzunluk farkı 0,4 km.
- **Sivas hattının uzun tünelleri** iki ağız arasında tahmindir.
- **Paralel ray.** Şehir içlerinde ve garlarda trenin hangi rayı kullandığı bu görüntüden anlaşılmaz; istasyon yerleri gerçek yolculukla doğrulanmalı.
- **Çerkezköy–Kapıkule** 9 Ekim 2026'da açıldı ([AA](https://www.aa.com.tr/tr/gundem/cerkezkoy-kapikule-hizli-demiryolu-hattinda-seferler-basladi/4084440)). TCDD bunu "hızlı tren" diye işletiyor. Halkalı–Çerkezköy arası eski hat olduğu için çizilmedi; B kademesinde.
- **Çizilmeyenler:** Osmaneli–Bursa test aşamasında, hedef 2027'nin ilk yarısı. T26 tüneli açılmadı.

### Hat kademeleri

- **A:** YHT/HT işletme hatları. Tam hassasiyet, takip ve ETA çalışır.
- **B:** Konvansiyonel ana hatlar. Harita için yeterli hassasiyet, ETA yok.
- **C:** İnşaat ve test hatları. Kesikli çizgi, takip yok.

Her hatta `durum`, `kaynak` ve `son doğrulama tarihi` alanı bulunur. Aramada çıkan, yayından önce resmî kaynaktan teyit edilecek durumlar: Osmaneli–Bursa test sürüşünde (Kasım 2026); T26 tüneli kazıldı ama açılmadı, hedef 2027 ortası.

### Görünüm

Koyu zemin, ince il sınırları, sakin su rengi; YHT kalın ve parlak, konvansiyonel ince ve soluk, tünel içi boş çizgi, inşaat noktalı. Yakınlaştıkça önce büyük garlar, sonra ara duraklar, sonra ilçe adları çıkar. Karo yok, internet yok. Çizim için ilk tercih Skia; olmazsa SVG. Karar ilk aşamadaki performans denemesiyle verilir.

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
mobil/src/
  core/      saf TypeScript: geo, tracker, speedProfile, eta   (arayüz bilmez, test edilir)
  sources/   GpsSource, SimulatedSource, ReplaySource, GlitchInjector
  data/      hatlar, duraklar, trenler, kısıtlar, altlık harita
  map/       kendi harita çizicimiz
  screens/   Yolculuk, Harita, Hatlar, Geçmiş, Hakkında
tools/       uydu çizimi, sapma raporu, Helsinki indirme (uygulamaya girmez)
```

## 7. Doğrulama

### Helsinki demosu: ilk sonuçlar

`demo/helsinki/index.html` çalışıyor: canlı tren konumu (MQTT akışı; 5 saniyede bir REST sorgusu birkaç dakika sonra sınıra takıldı), kendi haritamız, GPS kesme düğmesi. Raylar tren kayıtlarından öğrenildi. Hat ve tempo 22 Aralık'tan, sınav 21 Aralık'tan (41 sefer). Tam çıktı: `demo/helsinki/sonuc.txt`.

| Ölçüm | Son hızı koru (önceki öneri) | Hız profili (yeni) |
|---|---|---|
| 120 sn kesintide medyan sapma | 1.058 m | 157 m |
| 300 sn kesintide medyan sapma | 2.616 m | 246 m |
| Havalimanı tüneli, çıkışta medyan sapma (6 geçiş) | 3.807 m | 1.039 m |

| Varış tahmini, 15–30 dk sonrası | Medyan hata |
|---|---|
| Eski yöntem: mesafe / anlık hız | 445 sn |
| Yeni | 46 sn |

- Banliyö trenleri sık durur; YHT için bu sayılar doğrudan geçerli değildir.
- Kötü durumlar medyandan epey kötü: 120 sn kesintide %90 dilimi 801 m.
- Havalimanı tüneli yaklaşık 7–8 dakika sürüyor ve içinde duraklar var; tek tek YHT tünellerinden çok daha zor.
- Yeni yöntem geçmiş kayıtlardan tempo ve tarifeden kalkış saati kullanıyor. **YHT için aynı doğruluk gerçek yolculuk kaydı ister.**

### Hedefler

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
| 1. hafta başı | Expo iskeleti, `core/`, simülasyon, Skia denemesi | Testler geçiyor, sahte tren telefonda hareket ediyor. **Kod tamam, tarayıcıda denendi; gerçek telefonda henüz denenmedi** |
| 1. hafta sonu | Tıklama aracı, Bilecik–Arifiye pilotu (en tünelli kesim) — **tamamlandı** | Açık hatta %95 ≤ 30 m (sonuç: %99,1; ardından Eskişehir–Bilecik %97,7 ve Arifiye–Pendik %99,6) |
| 2. hafta | Kalan A hatları (**tamamlandı**), altlık harita (**tamamlandı**), hız profili ve ETA (**ilk sürüm hazır**, `docs/notlar/01-iskelet.md`), Helsinki raporu | Bölüm 7 tablosu dolu |
| 3. hafta başı | B ve C hatları, ekranlar, yolculuk kaydı | Uçak modunda baştan sona demo |
| 3. hafta sonu | Gerçek yolculuk ayarı, rapor, sunum | Prova yapıldı |

Pilot tutmazsa durup kaynak kararını yeniden konuşuruz; diğer hatlara geçmeyiz.

**Süre daralırsa atılma sırası:** Geçmiş ekranı → C hatları → B hatlarının ince çizimi. Takip, tünel tahmini ve ETA atılmaz.

Android uygulamasında takip ekran kapalıyken de sürer (`docs/notlar/03-arka-plan.md`). Tarayıcıda ekran açık kalmalı. Eğim etkisi 25 Aralık'ta eklendi (`docs/notlar/06-egim-ve-ekler.md`).

## 9. Ders tarafı

Her aşamada `docs/` altına iki kısa kayıt girer: modülün düz Türkçe anlatımı (hoca sorarsa) ve yapay zekâ kullanım günlüğü (ne istendi, ne değiştirildi).

## 10. Netleşmesi gerekenler

1. Teslim tarihi ve hocanın not ölçütleri.
2. Hakkında ekranındaki tek satırlık Sentinel notu kabul mü?
3. ~~Telefon Android mi iPhone mu?~~ Android; hoca bağlantıdan açacak (iPhone Safari).
4. ~~Teslimden önce YHT ile yolculuk mümkün mü?~~ Evet: Bilecik–Ankara, yaklaşık 4 tren.

## Kaynaklar

- T26 ve Bozüyük–Bilecik: [Ulaştırma Bakanlığı](https://www.uab.gov.tr/haberler/ankara-istanbul-yht-seferleri-yarim-saat-kisalacak/), [TV100](https://www.tv100.com/ankara-istanbul-yht-hattinda-sure-kisaliyor-hedef-3-saat-37-dakika-haber-852164), [RayHaber](https://rayhaber.com/2026/11/bilecikteki-t26-tunelinde-delme-calismalari-tamamlandi/)
- Hat durumları: [Vikipedi](https://tr.wikipedia.org/wiki/T%C3%BCrkiye'de_y%C3%BCksek_h%C4%B1zl%C4%B1_demiryolu), [Bursa Hakimiyet](https://www.bursahakimiyet.com.tr/bursa/bursa-hizli-tren-ne-zaman-acilacak-9-kasim-2026-bursa-ankara-ve-bursa-istanbul-yht-seferleri-son-durum-1747487)
- Trenler: [HT65000](https://en.wikipedia.org/wiki/TCDD_HT65000), [HT80000](https://en.wikipedia.org/wiki/TCDD_HT80000)
- Lisanslar: [Copernicus Sentinel](https://ads.atmosphere.copernicus.eu/licences/ec-sentinel), [OSM kaynak gösterme](https://osmfoundation.org/wiki/Attribution), [Natural Earth](https://www.naturalearthdata.com/about/)

Haber, Vikipedi ve lisans bilgileri arama özetlerinden alındı; bu sayfaların tam metni okunamadı.

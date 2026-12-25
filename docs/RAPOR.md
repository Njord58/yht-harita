# Demiryolu: proje raporu

React Native (Expo) ve TypeScript ile yazılmış, hızlı tren yolcusu için konum ve varış saati uygulaması.

## Sorun

Trende sıradaki durağa kaç dakika kaldığını öğrenmek zor: internet sık kesiliyor, tünelde GPS yok. Projenin ilk hâli (`eski/`) durakları düz çizgiyle bağlıyor ve süreyi "mesafe bölü anlık hız" ile buluyordu. Akdağmadeni–Yıldızeli arasında çizgi raydan 13 km uzaktaydı; tren yavaşlayınca varış saati anlamsızlaşıyor, tünelde ekran donuyordu.

## Çözüm

**Harita.** 1.444 km hızlı tren hattı Sentinel-2 uydu görüntüsünden çizildi. Başka bir haritadan çizgi kopyalanmadı. OpenStreetMap kaynaklı bir referansla yalnız karşılaştırma yapıldı: ölçülen kesimlerin hepsinde açık hattın en az %96'sı referansa 30 m'den yakın. Bu oranlar düzeltmelerden sonradır ve düzeltilecek yeri referans gösterdi, yani biraz iyimserdir.

**Takip.** Trenin yeri tek sayıdır: güzergâhın kaçıncı metresi. GPS ölçümü en yakın raya oturtulur. Tek başına uçuk ölçüm atılır, birbirini tutan ölçümler gelirse takip yeniden kurulur. 9 saniye ölçüm gelmezse tren hız profiliyle ilerler ve ekranda "Tahmini" yazar.

**Hız profili.** Hattın her 25 metresi için trenin çıkabileceği hız bulunur: hat sınırı, kurp, geçici kısıt, eğim ve trenin azami hızı. Sonra hızlanma ve frenleme eklenir; tren durağa yaklaşırken bu yüzden önceden yavaşlar. Varış saati bu profilden ve durak beklemelerinden çıkar, trenin o günkü temposuna göre düzeltilir.

**Çizim.** Harita Skia ile çizilir; karo indirilmez, internet gerekmez. Aynı kod Android'de ve tarayıcıda çalışır.

## Sonuçlar

| Ölçü | Hedef | Sahte trenle sonuç |
|---|---|---|
| 120 sn GPS kesintisinde ortanca sapma | 250 m | 71 m (%90'ı 662 m altında, en kötü 2,1 km) |
| Gerçek yer haritadaki şeridin içinde | %90 | %95 |
| 30 dk uzaktaki durağa varış hatası | 3 dk | ortanca 0,8 dk, %90'ı 1,9 dk altında |
| 5 km'lik sahte sıçramanın reddi | hepsi | hepsi |

Sahte tren, uygulamanın kendi hız profilini kullanır. Bu yüzden sonuçlar gerçek yolculuktan iyimserdir.

Yöntem ayrıca Helsinki'deki gerçek tren konumlarıyla sınandı (`demo/helsinki`, 41 sefer): 120 saniyelik kesintide ortanca sapma 157 m. Treni son hızıyla ilerletmek 1.058 m veriyordu. Bu, yöntemi sınar; Türkiye'deki hatların hız sınırlarını sınamaz.

Android sürümü sanal telefonda ekran kapalıyken 3,5 dakika izlendi, web sürümü sanal iPhone'da Safari ile denendi. Ayrıntı: `docs/notlar/03-arka-plan.md` ve `05-iphone.md`.

## Neler kesin değil?

- **Henüz gerçek YHT yolculuğuyla sınanmadı.** Bilecik–Ankara arasında kayıt alınacak; ilk yolculuklarla ayar, kalanlarla sınav yapılacak (`docs/notlar/02-gercek-yolculuk.md`).
- Hat hız sınırlarının resmî tablosu bulunamadı. Yayımlanmış sefer sürelerine uyacak biçimde ayarlandı.
- Trenlerin hızlanma ve fren değerleri varsayımdır.
- Uzun tünellerin içi uydudan görünmez, iki ağız arası tahmindir.
- Yapımı süren hatlar yaklaşıktır; ilçe merkezlerinden geçirildi.

## Canlı tren konumu

İlk istek, uçuş takip siteleri gibi bütün trenleri canlı göstermekti. 25 Aralık 2026'da bakılan kaynaklar:

| Kaynak | Sonuç |
|---|---|
| TCDD Taşımacılık sitesi ve bilet servisi | [Kullanım koşulları](https://www.tcddtasimacilik.gov.tr/tr/kullanim-kosullari) otomatik veri toplamayı, servislere doğrudan istek göndermeyi ve veriyi başka uygulamada göstermeyi yazılı izin olmadan yasaklıyor (madde 4 ve 5) |
| [Ray Atlası](https://ttezer.github.io/tr-railways/) GTFS paketi | Planlı saatler var, canlı konum yok. Rayları OpenStreetMap'ten (kaynak yazısı gerekir). Saatler için kullanım izni vermediğini açıkça yazıyor |

Bu yüzden TCDD verisi kullanılmadı. Gecikme, yolcunun kendi biletindeki saati yazmasıyla hesaplanıyor. Yasal yol TCDD'den yazılı izin istemektir; taslak: `docs/tcdd-izin-yazisi.md`.

## Nasıl çalışıldı?

Kodun ve çizimlerin büyük bölümü yapay zekâ ile üretildi. Kim ne istedi, ne üretildi, ne düzeltildi: `docs/notlar/yapay-zeka-gunlugu.md`.

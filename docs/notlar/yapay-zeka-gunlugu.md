# Yapay zekâ kullanım günlüğü

Araç: Claude Code. Kodun, çizimlerin ve bu belgelerin büyük bölümünü yapay zekâ üretti. İstekler, kararlar ve bazı hataların bulunması öğrenciden geldi.

| Tarih | Öğrencinin isteği veya kararı | Yapay zekânın yaptığı | Sonradan düzeltilen |
|---|---|---|---|
| 24 Aralık | Eski siteyi React ile baştan yaz; harita kendimizin olsun, altında lisans yazısı istemiyorum; yavaşlama nedenleri varışa yansısın. Eski sohbetin PDF'ini verdi | Eski kodu ve sohbeti inceledi, `docs/PLAN.md` | Eski sohbetin beş önerisi hatalı çıktı (PLAN, bölüm 3) |
| 24 Aralık | Tünelli kesimlere de bak; Helsinki'de canlı trenlerle demo yap | `demo/helsinki`, koridor ölçümü | Otomatik çizim denendi, başarısız oldu; elle noktaya geçildi |
| 24 Aralık | Önce Bilecik pilotu, sonra Eskişehir ve Pendik; "bize bütün YHT hatları lazım" | 11 hat, 1.444 km, sapma ölçümleri | Tuzla'da 900 m sokağa kaymıştı, yeniden çizildi |
| 24 Aralık | Uygulamaya başla; webde yayınla | `mobil/`, testler, web sürümü | – |
| 24 Aralık | Ekran kapalıyken de çalışsın | Android konum servisi, APK, sanal telefon denemesi | İlk yöntem sanal telefonda ilerlemedi, başka yola geçildi |
| 24 Aralık | "Ara durakta, Bilecik'te binersem ne olacak?" diye sordu | Takip hattın her yerinden başlayabiliyor; kullanımı `02-gercek-yolculuk.md`'de | – |
| 24 Aralık | Hoca Apple kullanıyor olabilir, bağlantıdan açılması yeterli; sanal iPhone'da dene, para ödenmesin | Ücretsiz GitHub makinesinde Safari denemesi | İlk denemelerde dokunuşlar sayfaya ulaşmıyordu, araç değişti |
| 24 Aralık | **Edirne, Pendik ve Çerkezköy duraklarının yanlış yerde olduğunu öğrenci buldu**, hepsine bakılmasını istedi | 31 durak yeniden denetlendi | 11 durağın yeri düzeltildi |
| 25 Aralık | Projenin tamamını eleştirel gözle incele | Beş hata ve eksik listesi | – |
| 25 Aralık | Beş hatayı düzelt; eğim, yapımı süren hatlar, ilçe adları, iniş uyarısı ve gecikmeyi ekle | `06-egim-ve-ekler.md` | Şeridin payı yanlış anlatılmıştı (%92 değil %85), genişletildi |
| 25 Aralık | Gecikme için TCDD tablosunu ya da açık bir API'yi kullan, ama yasal sorun ve ücret çıkmasın | TCDD ve Ray Atlası koşullarını okudu, ikisi de izin vermiyor | Tablo yerine biletteki saat kullanılıyor |
| 25 Aralık | Trenin hangi model olduğu nereden anlaşılır, kart olsun; dışının ve içinin görselleri olsun | Tren kartı, 8 fotoğraf (Wikimedia Commons) | CAF ekonomi bölümünün serbest fotoğrafı bulunamadı |
| 25 Aralık | Kartı sanal iPhone'da da dene | Safari denemesine kart adımları eklendi | Seçili düğme ekran okuyucuya bildirilmiyordu, düzeltildi |
| 26 Aralık | İsim Türk mitolojisinden esinlensin; **Temirka'yı öğrenci seçti**, logonun taslağını kendisi getirdi | Taslağı vektör olarak yeniden çizdi (`docs/logo`), simge ve ad değişti | İ'nin üstündeki yıldız yerine öğrencinin seçtiği konum iğnesi kondu |
| 29 Aralık | Gerçek yolculukta bitirince uygulama çöktü; 10 saatlik kayıtta da çökmesin | Kaydın bilgi satırının kaybolabildiği bulundu, yazma sırası düzeltildi, bozuk kayıt kurtarılıyor, son 30 yolculuk saklanıyor | Eski sürüm sanal telefonda aynı dosyayla çöktü, yenisi 3,5 saatlik gerçek zamanlı denemeyi geçti |
| 30 Aralık | Yıldızeli'nden sonra "hatta değilsin" dedi, çizim yanlış olabilir | Kayıt incelendi: neden çizim değil, uydu sanılan baz istasyonu konumlarıydı; takip düzeltildi, iki test eklendi | Kayıt eski ve yeni takiple yeniden oynatıldı |
| 30 Aralık | Değişiklikten önce bana sor; önerilenlerden aralık, hız ve yolda durak çıkarmayı yap | Üçü yapıldı, iki kayıtla yeniden ölçüldü | **Öğrenci, sorulmadan düzeltmeye geçilmesini eleştirdi;** artık önce analiz ve liste, sonra onay |

## Senin eklemen gerekenler

Bunları yalnız sen bilirsin, hoca sorabilir:

- Hangi dosyaları okuyup anladın?
- Gerçek yolculukta ne gördün, neyi değiştirttin?
- Neyi beğenmedin, neden?

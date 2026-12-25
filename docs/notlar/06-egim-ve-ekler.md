# 06 · Eğim, uyarı, konumum, yapımı süren hatlar, ilçe adları (25 Aralık 2026)

## Eğim

Copernicus DEM GLO-30 yükseklik verisinden her hattın eğimi çıkarıldı (`tools/uygulama/egim.py`, `data/egim.json`). Yükseklik modeli arazinin yüzeyini verir; köprü ve tünelde ray başka yüksekliktedir. Bu yüzden hatta uyan en yakın çizgi, eğimi binde 16'yı aşmayacak biçimde bulunur (Eskişehir–Bilecik'te 25, Marmaray'da 20). SRTM verisiyle karşılaştırıldı: 2 km'lik ortalamalarda ortanca fark binde 0,3–0,6.

Etkisi küçük: İstanbul–Ankara 0,8 dk, Ankara–Sivas 1,7 dk uzadı. HT65000'de 1,3 ve 3,3 dk. Marmaray tünelinin gerçek derinliği hesaba girmedi.

## Yapımı süren hatlar

Yedi hat, kesik çizgi. Uydudan çizilmedi: ilçe merkezlerinden ya da yanındaki eski demiryolundan geçirildi (`tools/uygulama/yapim.py`). Referansa ortanca uzaklık 0,1–2,6 km. Yakınlaşınca gizlenir.

Durum bilgileri haber özetlerinden: [RayHaber, genel durum](https://rayhaber.com/2026/11/hizli-tren-hangi-illere-ne-zaman-gelecek-2026/), [RayHaber, Yerköy–Kayseri](https://rayhaber.com/2026/12/yerkoy-kayseri-hizli-tren-hatti-yuzde-60-2-ilerleme-duver-guzergah/), [Hürriyet Bigpara, Karaman–Ulukışla dahil liste](https://bigpara.hurriyet.com.tr/haberler/genel-haberler/turkiyenin-demiryolu-haritasi-yeniden-ciziliyor-iste-yapimi-devam-eden-ve-planlanan-hatlar_ID102295418/), [Samsun Gazetesi, Delice–Çorum](https://www.samsungazetesi.com/samsuna-hizli-trende-son-durum).

## İlçe adları

Wikidata'dan 860 ad (`tools/uygulama/ilce.py`). Toplam 973 ilçenin hepsi yok: il merkezleri zaten yazılı, bazılarında ad ya da yer hatalıydı ve çıkarıldı. Referansla karşılaştırmada ortanca fark 0,6 km, en çok 8 km.

## İniş uyarısı ve bilet saati

Kalan süre 10 dakikanın altına inince bir kez uyarılır (`core/bilet.ts`). Telefonda ayrı, sesli bir bildirimdir (`uyar.ts`). Tarayıcıda bip çalar, titreşimi destekleyen telefonda titrer (`uyar.web.ts`); sayfa açık olmalı.

## Düzeltilen beş hata

1. Durağa girince varış saati 2 dakika sıçrıyordu.
2. Peronun ucunda duran tren "durakta" sayılmıyordu; bölge 250 m oldu.
3. Yanlış sefer seçilince uygulama treni yanlış hatta yürütüyordu. Şimdi 20 saniyede uyarıyor, doğru seferi öneriyor.
4. Sayfa yenilenince yolculuk kayboluyordu. 30 dakika içinde açılırsa sürüyor, kayıt bölünmüyor.
5. Eski site, yeni sitenin internetsiz dosyalarını siliyordu. Eski site `eski/` klasörüne alındı.

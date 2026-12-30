# 01 · Uygulama iskeleti

Kod `mobil/` klasöründe. Her parçanın tek işi var:

- **`core/geo.ts`**: Hat parçalarını uç uca ekleyip tek güzergâh yapar. Trenin yeri tek sayıdır: güzergâhın kaçıncı metresinde olduğu.
- **`core/speedProfile.ts`**: Hattın her 25 metresi için hızı bulur. Önce tavan yazılır (hat sınırı, kurp, kısıt, trenin azami hızı). Sonra baştan sona hızlanma, sondan başa frenleme uygulanır. Süre bu hızlardan çıkar.
- **`core/tracker.ts`**: GPS ölçümünü hatta oturtur. 9 saniye ölçüm gelmezse treni hız profiliyle ilerletir. Tek uçuk ölçümü atar; birbirini tutan 4 ölçüm gelirse takibi yeniden kurar. Son 30 saniyede geri gidiliyorsa sefer yönünü çevirtir.
- **`core/eta.ts`**: Kalan yolun süresine durak beklemelerini ekler, trenin o günkü temposuna göre düzeltir, ± pay verir.
- **`sources/`**: Konumun geldiği yer: telefon GPS'i, sahte tren, kayıt, bozucu. Çekirdek hangisi olduğunu bilmez.
- **`map/`**: Kendi haritamız. Skia ile her karede yeniden çizilir; karo ve internet yok.

## Veriler

- Hatlar: `data/hatlar` (kendi çizimimiz). `tools/uygulama/veri.py` bunları 67 kB'lık `hat.json` dosyasına çevirir.
- Marmara–Sapanca kıyısı: Sentinel-2 su sınıfı (`tools/uygulama/kiyi.py`). Ülke, il, göl, nehir ve konvansiyonel hatlar: Natural Earth (kamu malı).
- Durak yerleri uydu görüntüsündeki peron ve gar binalarından okundu. Sonradan hepsi yeniden denetlendi: `04-durak-yerleri.md`.

## Hız sınırları nereden geliyor?

Resmî hat hızı tablosu bulunamadı. Kesim tavanları varsayımdır ve yayımlanmış sefer saatlerine göre **ayarlandı**. Bu yüzden aşağıdaki tablo bağımsız bir doğrulama değildir; yalnız modelin bilinen tarifeyle çelişmediğini gösterir. Gerçek sınav, kaydedilmiş bir yolculuktur.

| Kesim | Tarife | Model (duruşlar hariç) |
|---|---|---|
| Eskişehir–Bozüyük | 16 dk | 16,4 |
| Bozüyük–Bilecik | 23 dk | 22,5 |
| Bilecik–Arifiye | 36 dk (Pamukova duruşu dahil) | 33,1 |
| Arifiye–İzmit | 22 dk | 21,1 |
| İzmit–Gebze | 32 dk | 30,9 |
| Ankara–Eskişehir (iki ara duruşla) | 86 dk | 79,5; yolculuk kaydına göre ayarlandı, gerçek süre 81 |
| Ankara–Konya | 135–147 dk | 137 (kısıtlı) |

Kaynaklar: [bolveri.com durak tablosu](https://www.bolveri.com/ulasim/tren-saatleri/ankara-istanbul-yht), [Ankara–Konya yeni tarife haberi](https://rayhaber.com/2026/12/ankara-konya-yht-yeni-sefer-saatleri-iki-yon-icin-kalkis-listesi/), [Vikipedi, Ankara–Konya YHT](https://tr.wikipedia.org/wiki/Ankara-Konya_Y%C3%BCksek_H%C4%B1zl%C4%B1_Treni) (altyapı çalışması). Bunlar resmî TCDD tablosu değildir ve arama özetinden okundu.

Bilinen sapmalar: Söğütlüçeşme–Ankara ekspresi tarifede 4 sa 07 dk, modelde yaklaşık 4 saat. Çerkezköy–Edirne tarifede 54 dk, modelde yaklaşık 58. Ankara–Sivas için tarife bulunamadı, bu hat hiç karşılaştırılmadı.

## Sahte trenle ölçülenler

| Ölçü | Hedef | Sonuç |
|---|---|---|
| 120 sn kesintide ortanca sapma | ≤ 250 m | 71 m (%90'ı 662 m altında, en kötü 2,1 km) |
| Gerçek konum ± payın içinde | ≥ %90 | %95 |
| 5 km sıçramanın reddi | hepsi | hepsi |
| 30 dk uzaktaki durağa varış | ≤ 3 dk | ortanca 0,8 dk, %90'ı 1,9 dk altında |

25 Aralık'ta yeniden ölçüldü. Önceki sürümde haritadaki şerit, ölçülen payın yarısı genişlikteydi; gerçek yer şeridin içinde %85 oranında kalıyordu. Şerit iki katına çıkarıldı.

Sahte tren aynı hız profilini kullandığı için bu sayılar gerçek yolculuktan iyimserdir. En kötü sapmalar, kesinti duraklara denk gelince çıkıyor: durakta ne kadar beklendiği bilinmiyor.

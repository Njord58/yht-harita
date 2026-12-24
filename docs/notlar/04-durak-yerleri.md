# 04 · Durak yerleri

31 durağın hepsi 24 Aralık 2026'da Sentinel-2 görüntüsünde tek tek yeniden bakıldı (`tools/cizim/durak_bak.py`). Yerler görüntüdeki peron, peron çatısı ve gar binasından okundu. Overture haritası yalnız karşılaştırma için kullanıldı; koordinatı uygulamaya alınmadı.

| Durak | Kayma | Görüntüde ne görülüyor |
|---|---|---|
| Edirne | 750 m | Eski yer manevra sahasıydı. Peron çatıları ve gar meydanı km 131,85–132,30 arasında |
| Pendik | 316 m | Eski yer sahanın batı ucuydu. Çatılı yüksek hızlı tren peronu doğuda, Arifiye–Pendik hattının km 105,62–105,80 kesiminde |
| Çerkezköy | 280 m | Sıra halindeki peron çatıları hattın başlangıcında |
| Bakırköy | 180 m | Parlak peron çatısı |
| Elmadağ | 120 m | Peronlar ve üst geçit |
| Karaman | 90 m | Peron, km 101,6–102,0 |
| Sorgun | 80 m | Peron, km 232,3–232,8 |
| İzmit 70, Bozüyük 50, Babaeski 50, Kırıkkale 40 m | | İnce ayar |

Diğer 20 durak yerinde bırakıldı. Son durumda bağımsız haritadaki istasyon noktasına uzaklık en çok 95 m (Karaman), ortanca 25 m. Karşılaştırılan nokta peronun ortası değil gar binası olabildiği için birkaç on metre fark normaldir.

Söğütlüçeşme'de gar görülüyor ama peronun ortası seçilemiyor; kodda `tahmini` işaretli kaldı. Kesin yer, gerçek yolculuk kaydındaki duruşlardan okunacak.

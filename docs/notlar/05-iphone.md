# 05 · Sanal iPhone denemesi

24 Aralık 2026, yayındaki site, GitHub'ın Mac'inde sanal iPhone, Safari. Dokunuşlar XCUITest ile yapıldı (`tools/uygulama/iphone/`).

Geçti: sayfanın açılması, sekmeler, sefer seçimi, sahte tren, hız değiştirme, durak listesi, haritayı parmakla kaydırma, konum izni, Ankara–Eskişehir hattında 60 m/sn yürütülen konumla takip (ekranda 216 km/sa, sıradaki durak Polatlı) ve kaydın başlaması.

Denenmedi: gerçek iPhone, çizim akıcılığı (sanal cihazda ekran kartı yok), internet kesikken yeniden açma (dosyaların saklandığı görüldü, uçak modunda açılmadı). Safari ekran kapanınca konumu durdurur; iPhone'da ekran açık kalmalı.

Önceki WebDriver denemelerinde dokunuşlar sayfaya hiç ulaşmıyordu; sorun sitede değil araçtaydı.

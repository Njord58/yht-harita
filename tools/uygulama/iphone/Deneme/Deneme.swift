import XCTest

/// Yayındaki siteyi Safari'de gerçek dokunuşlarla dener.
final class Deneme: XCTestCase {
    let a = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    let ana = XCUIApplication(bundleIdentifier: "com.apple.springboard")

    func bul(_ yazi: String) -> XCUIElement {
        a.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", yazi)).firstMatch
    }
    /// Sayfadaki bütün yazılar tek anlık görüntüden: harita akarken öğe öğe sorgu "bulunamadı" ile düşüyor.
    func yazilar() -> String {
        guard let kok = try? a.webViews.firstMatch.snapshot() else { return "" }
        var son: [String] = []
        func gez(_ e: XCUIElementSnapshot) { if !e.label.isEmpty && son.last != e.label { son.append(e.label) }; e.children.forEach(gez) }
        gez(kok); return son.joined(separator: " ")
    }
    func gorundu(_ yazi: String, _ sure: TimeInterval) -> Bool {
        let son = Date().addingTimeInterval(sure)
        repeat { if yazilar().contains(yazi) { return true }; usleep(500_000) } while Date() < son
        return false
    }
    /// Ekran görüntüsünü küçültüp günlüğe de yazar; dosya sunucusuna ulaşılamayınca buradan bakılır.
    func resim(_ ad: String) {
        let g = XCUIScreen.main.screenshot(), t = XCTAttachment(screenshot: g); t.name = ad; t.lifetime = .keepAlways; add(t)
        let en: CGFloat = 330, b = CGSize(width: en, height: en * g.image.size.height / g.image.size.width)
        let f = UIGraphicsImageRendererFormat(); f.scale = 1
        let k = UIGraphicsImageRenderer(size: b, format: f).jpegData(withCompressionQuality: 0.6) { _ in g.image.draw(in: CGRect(origin: .zero, size: b)) }
        let m = Array(k.base64EncodedString())
        for i in stride(from: 0, to: m.count, by: 900) { print("RESIM \(ad) \(String(m[i..<min(i + 900, m.count)]))") }
    }
    /// Ekrandaki öğeler, günlükten okunabilsin diye satır satır.
    func agac() {
        for (ad, u) in [("safari", a), ("ana ekran", ana)] {
            print("SONUÇ ağaç:", ad)
            for l in u.debugDescription.split(separator: "\n").filter({ $0.contains("label:") || $0.contains("value:") || $0.contains("WebView") }).prefix(70) { print("SONUÇ   ", l.trimmingCharacters(in: .whitespaces).prefix(190)) }
        }
    }
    /// Dokunur ve beklenen yazının çıkmasını bekler.
    func dokun(_ yazi: String, bekle: String, sure: TimeInterval = 25) {
        let e = bul(yazi)
        guard e.waitForExistence(timeout: 20) else { print("SONUÇ ✗ '\(yazi)' yok:", yazilar().prefix(700)); XCTFail("\(yazi) yok"); return }
        var kaydir = 0
        while !e.isHittable && kaydir < 5 { a.webViews.firstMatch.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.8)).press(forDuration: 0.05, thenDragTo: a.webViews.firstMatch.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.62))); kaydir += 1 }
        e.tap()
        let ok = gorundu(bekle, sure)
        print("SONUÇ \(ok ? "✓" : "✗") dokunuş '\(yazi)' → '\(bekle)'", ok ? "" : yazilar().prefix(700))
        XCTAssert(ok, "\(yazi) sonrası \(bekle) yok")
    }
    func kaydir() { let w = a.webViews.firstMatch; w.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.75)).press(forDuration: 0.05, thenDragTo: w.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.2))); sleep(2) }
    /// Karttaki "Bu trendeyim" düğmesi; kart kapanınca düğme de gider.
    func sec(_ tren: String) {
        bul("Bu trendeyim: \(tren)").tap(); sleep(2)
        let ok = !yazilar().contains("Bu trendeyim"); print("SONUÇ", ok ? "✓" : "✗", "kart kapandı:", tren); XCTAssert(ok, "kart kapanmadı")
    }
    func izinVer() {
        for _ in 0..<8 {
            for u in [ana, a] { for b in ["Allow While Using App", "Allow", "Allow Once"] {
                let d = u.alerts.buttons[b]; if d.exists { d.tap(); print("SONUÇ izin:", b); sleep(1) }
            } }
            sleep(1)
        }
    }

    func testSafari() throws {
        continueAfterFailure = true
        a.activate() // adres iş akışında açıldı (simctl openurl)
        for b in ["Continue", "Not Now", "Close"] where a.buttons[b].waitForExistence(timeout: 3) { print("SONUÇ karşılama:", b); a.buttons[b].firstMatch.tap() }
        if !bul("Hangi trendesin?").waitForExistence(timeout: 60) { print("SONUÇ ilk bekleyiş boş, adres yeniden açılıyor"); agac(); a.open(URL(string: "https://njord58.github.io/yht-harita/uygulama/")!) }
        guard bul("Hangi trendesin?").waitForExistence(timeout: 90) else { print("SONUÇ ✗ sayfa açılmadı"); agac(); resim("acilmadi"); return XCTFail("sayfa açılmadı") }
        sleep(4); resim("1-acilis"); print("SONUÇ ✓ sayfa açıldı")

        dokun("Hatlar", bekle: "Marmaray hattı"); resim("2-hatlar"); dokun("Yolculuk", bekle: "Hangi trendesin?")
        dokun("Ankara – Sivas", bekle: "Sahte trenle dene"); resim("3-sefer")
        dokun("Sahte trenle dene", bekle: "Durak listesini aç"); sleep(3); resim("4-sahte")
        dokun("Durak listesini aç", bekle: "60 kat"); resim("5-duraklar")
        dokun("60 kat", bekle: "Sahte tren, 60 kat")
        // Alttaki kart kapalıyken tek düğme sayılıyor; ilerleme açık listedeki varış saatlerinden okunur
        let once = yazilar(); sleep(8); let sonra = yazilar()
        print("SONUÇ", once != sonra ? "✓ tren ilerliyor" : "✗ tren ilerlemiyor"); print("SONUÇ   önce:", once.prefix(600)); print("SONUÇ   sonra:", sonra.prefix(600)); XCTAssertNotEqual(once, sonra)
        dokun("Durak listesini kapat", bekle: "Durak listesini aç")
        // Haritayı parmakla kaydır: izleme bırakılınca "Treni izle" çıkar
        let w = a.webViews.firstMatch
        w.coordinate(withNormalizedOffset: .init(dx: 0.7, dy: 0.35)).press(forDuration: 0.05, thenDragTo: w.coordinate(withNormalizedOffset: .init(dx: 0.3, dy: 0.45)))
        let izle = gorundu("Treni izle", 10); print("SONUÇ", izle ? "✓" : "✗", "harita parmakla kaydı"); XCTAssert(izle); resim("6-kaydirma")
        dokun("Durak listesini aç", bekle: "Yolculuğu bitir"); dokun("Yolculuğu bitir", bekle: "Hangi trendesin?")

        dokun("Ankara – Eskişehir", bekle: "GPS ile başla")
        // Tren kartı: aç, fotoğrafları gez, öbür treni seç
        dokun("Hangi tren olduğunu", bekle: "Siemens trende numara"); sleep(2); resim("k1-numara")
        kaydir(); resim("k2-ikisi"); kaydir(); kaydir(); resim("k3-siemens")
        a.webViews.firstMatch.swipeDown(); sleep(1); dokun("HT65000 görünüşü", bekle: "Farların arasında"); kaydir(); resim("k4-caf"); kaydir(); resim("k5-caf-ic")
        sec("HT65000")
        let caf = bul("HT65000, CAF").isSelected; print("SONUÇ", caf ? "✓" : "✗", "karttan HT65000 seçildi"); XCTAssert(caf, "kart seçimi"); resim("k6-secildi")

        bul("GPS ile başla").tap(); sleep(2); resim("7-izin"); izinVer()
        let gps = gorundu("Kaydediliyor", 45); print("SONUÇ", gps ? "✓" : "✗", "GPS ile takip:", yazilar().prefix(700)); XCTAssert(gps, "GPS"); sleep(5)
        let tren = gorundu("Durak listesini aç", 20); print("SONUÇ", tren ? "✓" : "✗", "GPS treni hatta buldu"); XCTAssert(tren, "GPS treni"); resim("8-gps")

        // Yolda tren değiştirme: takip ve kayıt sürmeli
        dokun("Durak listesini aç", bekle: "Tren: HT65000"); dokun("Tren: HT65000", bekle: "Bindikten sonra"); kaydir()
        dokun("HT80000 görünüşü", bekle: "Bu trendeyim: HT80000"); sec("HT80000")
        let yeni = gorundu("Tren: HT80000", 20), surer = gorundu("Kaydediliyor", 45); print("SONUÇ", yeni && surer ? "✓" : "✗", "yolda tren değişti, kayıt sürüyor", yazilar().prefix(500))
        XCTAssert(yeni && surer, "yolda tren değiştirme"); resim("9-degisti")
    }
}

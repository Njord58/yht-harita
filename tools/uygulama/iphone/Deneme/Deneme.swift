import XCTest

/// Yayındaki siteyi Safari'de gerçek dokunuşlarla dener.
final class Deneme: XCTestCase {
    let a = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    let ana = XCUIApplication(bundleIdentifier: "com.apple.springboard")

    func bul(_ yazi: String) -> XCUIElement {
        a.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", yazi)).firstMatch
    }
    func yazilar() -> String { a.webViews.staticTexts.allElementsBoundByIndex.prefix(45).map(\.label).joined(separator: " | ") }
    func resim(_ ad: String) { let t = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); t.name = ad; t.lifetime = .keepAlways; add(t) }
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
        guard e.waitForExistence(timeout: 20) else { print("SONUÇ ✗ '\(yazi)' yok:", yazilar()); XCTFail("\(yazi) yok"); return }
        var kaydir = 0
        while !e.isHittable && kaydir < 5 { a.webViews.firstMatch.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.8)).press(forDuration: 0.05, thenDragTo: a.webViews.firstMatch.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.62))); kaydir += 1 }
        e.tap()
        let ok = bul(bekle).waitForExistence(timeout: sure)
        print("SONUÇ \(ok ? "✓" : "✗") dokunuş '\(yazi)' → '\(bekle)'", ok ? "" : yazilar())
        XCTAssert(ok, "\(yazi) sonrası \(bekle) yok")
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
        dokun("Sahte trenle dene", bekle: "Sıradaki durak"); sleep(3); resim("4-sahte")
        let once = yazilar(); sleep(5); print("SONUÇ", once != yazilar() ? "✓ tren ilerliyor" : "✗ tren ilerlemiyor", yazilar())
        dokun("Durak listesini aç", bekle: "60 kat"); resim("5-duraklar")
        dokun("60 kat", bekle: "Sahte tren, 60 kat"); dokun("Durak listesini kapat", bekle: "Durak listesini aç")
        // Haritayı parmakla kaydır: izleme bırakılınca "Treni izle" çıkar
        let w = a.webViews.firstMatch
        w.coordinate(withNormalizedOffset: .init(dx: 0.7, dy: 0.35)).press(forDuration: 0.05, thenDragTo: w.coordinate(withNormalizedOffset: .init(dx: 0.3, dy: 0.45)))
        let izle = bul("Treni izle").waitForExistence(timeout: 10); print("SONUÇ", izle ? "✓" : "✗", "harita parmakla kaydı"); XCTAssert(izle); resim("6-kaydirma")
        dokun("Durak listesini aç", bekle: "Yolculuğu bitir"); dokun("Yolculuğu bitir", bekle: "Hangi trendesin?")

        dokun("Ankara – Eskişehir", bekle: "GPS ile başla")
        bul("GPS ile başla").tap(); sleep(2); resim("7-izin"); izinVer()
        let gps = bul("Kaydediliyor").waitForExistence(timeout: 45); print("SONUÇ", gps ? "✓" : "✗", "GPS ile takip:", yazilar()); XCTAssert(gps, "GPS"); resim("8-gps")
    }
}

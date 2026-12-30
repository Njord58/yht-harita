"""Uzun yolculuktan sonra çökme var mı: sanal Android'e yapay uzun kayıt konur, uygulama açılır, yolculuk bitirilir.
Kullanım: python3 cokme.py app-release.apk"""
import json, os, re, subprocess, sys, threading, time

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PAKET, VERI = "com.yhtharita.app", "/data/data/com.yhtharita.app/files"
YOL = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", f"""
const {{open}}=await import('{KOK}/mobil/src/core/testkit.ts');const {{pointAt}}=await import('{KOK}/mobil/src/core/geo.ts');
const yol=(id,s0,n)=>{{const o=open(id),L=o.route.len-15,p=[];for(let i=0;i<n;i++)p.push(pointAt(o.route,s0+(L-s0)*i/(n-1)));return {{id,p,stops:o.stops.map(x=>x.id)}}}};
// Bilecik–Ankara 2 sa 10 dk ve İstanbul–Sivas 10 saat, saniyede bir ölçüm
console.log(JSON.stringify([yol('ank-ist',246700,7800),yol('ist-siv',0,36000)]));"""], stderr=subprocess.DEVNULL))
KISA, UZUN = YOL; SON = UZUN["p"][-1]


# ORTAK
def adb(*a):
    r = subprocess.run(["adb", *a], capture_output=True, text=True, errors="replace"); return r.stdout + r.stderr


def ekran():
    for _ in range(4):
        adb("shell", "uiautomator", "dump", "/sdcard/u.xml"); x = adb("shell", "cat", "/sdcard/u.xml")
        m = re.search(r'text="Wait"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', x)
        if "responding" not in x or not m: break
        print("sistem uyarısı kapatıldı:", re.findall(r'text="([^"]*responding)', x)); a, b, c, d = map(int, m.groups())
        adb("shell", "input", "tap", str((a + c) // 2), str((b + d) // 2)); time.sleep(3)
    return x


def bas(yazi, sure=40):
    son = time.time() + sure
    while time.time() < son:
        m = re.search(r'(?:text|content-desc)="[^"]*%s[^"]*"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"' % re.escape(yazi), ekran())
        if m: a, b, c, d = map(int, m.groups()); adb("shell", "input", "tap", str((a + c) // 2), str((b + d) // 2)); time.sleep(1); return True
        time.sleep(1)
    print("BULUNAMADI:", yazi); return False


def ac(): adb("logcat", "-c"); adb("shell", "monkey", "-p", PAKET, "-c", "android.intent.category.LAUNCHER", "1")


def sonuc(ad):
    canli = bool(adb("shell", "pidof", PAKET).strip())
    open(f"{ad}.png", "wb").write(subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True).stdout)
    print(f"== {ad}:", "ayakta" if canli else "ÇÖKTÜ", re.findall(r'text="([^"]+)"', ekran())[:14], flush=True)
    if not canli:
        print(adb("logcat", "-d", "-b", "crash")[-7000:]); print(adb("logcat", "-d", "-s", "ReactNativeJS:*", "AndroidRuntime:E", "ActivityManager:W", "lowmemorykiller:*")[-4000:], flush=True)
    return canli


# ORTAK
def yaz(ad, icerik):
    open("gecici", "w").write(icerik); adb("push", "gecici", "/data/local/tmp/g")
    uid = adb("shell", "stat", "-c", "%u", f"/data/data/{PAKET}").strip()
    adb("shell", f"mkdir -p {VERI}/yolculuk && cp /data/local/tmp/g {VERI}/{ad} && chown -R {uid}:{uid} {VERI} && restorecon -R {VERI}")


def kayit(yol):
    bas_t = int(time.time()) - len(yol["p"]) - 60
    m = {"surum": 1, "id": f"{bas_t}-{yol['id']}", "service": yol["id"], "back": False, "train": "ht80000", "stops": yol["stops"], "start": bas_t, "end": bas_t, "count": 0}
    f = [[bas_t + i, round(x, 6), round(y, 6), 41, 5] for i, (x, y) in enumerate(yol["p"])]
    s = [json.dumps(m)] + [json.dumps({"fixes": f[i:i + 10], "etas": [[bas_t + i, 300000, "gps", 1, [["ankara", bas_t + 7800, 100]]]] if i % 60 == 0 else []}) for i in range(0, len(f), 10)]
    return m, "\n".join(s) + "\n", len(f)


adb("shell", "settings", "put", "global", "hide_error_dialogs", "1"); adb("root"); time.sleep(3); adb("wait-for-device"); print(adb("install", "-r", sys.argv[1]).strip())
for p in ("ACCESS_FINE_LOCATION", "ACCESS_COARSE_LOCATION", "POST_NOTIFICATIONS"): adb("shell", "pm", "grant", PAKET, f"android.permission.{p}")
time.sleep(25)  # sistem açılış işlerini bitirsin
geo = lambda x, y, v="0": adb("emu", "geo", "fix", f"{x:.6f}", f"{y:.6f}", "900", "8", v)
geo(*SON); ac(); time.sleep(15); tamam = [sonuc("1-bos-acilis")]

# Başı (bilgi satırı) kaybolmuş kayıt: 29 Aralık'ta gerçek telefonda uygulamayı her açılışta çökertti
adb("shell", "am", "force-stop", PAKET); m, metin, n = kayit(KISA); yaz(f"yolculuk/{m['id']}.jsonl", metin.split("\n", 1)[1])
ac(); time.sleep(12); tamam.append(sonuc("1b-bassiz-kayit"))
if len(sys.argv) > 2: sys.exit("çökme doğrulandı" if not tamam[-1] else "eski sürüm ÇÖKMEDİ")  # yalnız nedeni doğrulamak için
for _ in range(6): adb("shell", "input", "swipe", "500", "2000", "500", "1200", "200")
tamam.append("7800 ölçüm" in ekran()); print("başsız kayıt listede:", tamam[-1]); adb("shell", f"rm {VERI}/yolculuk/{m['id']}.jsonl")

# A: telefonda uzun kayıt varken açılış
adb("shell", "am", "force-stop", PAKET)
for yol in (KISA, UZUN):
    m, metin, n = kayit(yol); print("yapay kayıt", m["id"], n, "ölçüm", len(metin) // 1024, "KB"); yaz(f"yolculuk/{m['id']}.jsonl", metin)
ac(); time.sleep(12)
if "Kayıtların duruyor" in ekran(): sonuc("2a-kurtarma"); bas("Uygulamayı aç"); time.sleep(12)
tamam.append(sonuc("2-uzun-kayitla"))

# B: Sivas'ta yarım kalan uzun yolculuk sürdürülür, sonra bitirilir
adb("shell", "am", "force-stop", PAKET); m["count"] = n; m["end"] = time.time()
yaz("suren.json", json.dumps({"config": {"service": UZUN["id"], "back": False, "train": "ht80000", "stops": UZUN["stops"], "source": "gps", "seed": 1, "getOff": "sivas", "ticket": 1400}, "meta": m, "k": 0.97, "at": time.time(), "warned": True}))
ac()
for _ in range(12): geo(*SON); time.sleep(1)
tamam.append(sonuc("3-surdurme"))
for i in range(35): geo(SON[0] + i * 2e-4, SON[1] - i * 1e-4, "3"); time.sleep(1)
tamam.append(sonuc("4-hattan-uzakta"))
if not bas("Yolculuğu bitir", 8): bas("Durak listesini aç", 8); bas("Yolculuğu bitir", 8)
time.sleep(8); tamam.append(sonuc("5-bitince"))
adb("shell", "am", "force-stop", PAKET); ac(); time.sleep(12); tamam.append(sonuc("6-yeniden"))
for _ in range(6): adb("shell", "input", "swipe", "500", "2000", "500", "1200", "200")
time.sleep(1); sayi = [int(x) for x in re.findall(r"(\d+) ölçüm", ekran())]; print("listedeki ölçüm sayıları:", sayi)
tamam += [any(x >= 36000 for x in sayi), any(x == 7800 for x in sayi), sonuc("6b-liste")]
# C: işaret dosyası yokken (sürüm ilk kez kurulunca) kurtarma ekranı gelir ve kayıt gönderilir
if "acilis.json" in adb("shell", f"ls {VERI}"):
    adb("shell", "am", "force-stop", PAKET); adb("shell", f"rm {VERI}/acilis.json"); ac(); time.sleep(8)
    var = "Kayıtların duruyor" in ekran(); tamam += [var, sonuc("7-kurtarma")]
    tamam.append(bas("Gönder", 8)); time.sleep(4); print("paylaşma açıldı:", "chooser" in adb("shell", "dumpsys", "activity", "activities").lower() or "ResolverActivity" in adb("shell", "dumpsys", "activity", "activities")); sonuc("8-gonder")
    adb("shell", "input", "keyevent", "KEYCODE_BACK"); time.sleep(2); bas("Uygulamayı aç", 8); time.sleep(12); tamam += ["Hangi trendesin" in ekran(), sonuc("9-acildi")]
# D: yolda durak çıkarılır; takip sürer, kayda yeni bilgi satırı eklenir
sivas = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", f"""
const {{open}}=await import('{KOK}/mobil/src/core/testkit.ts');const {{pointAt}}=await import('{KOK}/mobil/src/core/geo.ts');
const o=open('ank-siv');console.log(JSON.stringify(Array.from({{length:400}},(_,i)=>pointAt(o.route,50000+60*i))));"""], stderr=subprocess.DEVNULL))
adb("shell", "am", "force-stop", PAKET); geo(*sivas[0], "95"); ac(); time.sleep(12); bas("Ankara – Sivas"); time.sleep(2)
for _ in range(6):
    if bas("GPS ile başla", 4): break
    adb("shell", "input", "swipe", "500", "2000", "500", "1300", "200")
bitti = [False]
def surdur():
    for q in sivas:
        if bitti[0]: break
        geo(*q, "117"); time.sleep(1)
threading.Thread(target=surdur, daemon=True).start()
time.sleep(20); bas("Durak listesini aç", 10); time.sleep(2); tamam.append(bas("Kırıkkale durağını çıkar", 20)); time.sleep(3)
x = ekran(); tamam += ["Kırıkkale, durmuyor" in x, sonuc("10-durak-cikti")]; time.sleep(20); bitti[0] = True
for _ in range(10):
    x = ekran()
    if "Hangi trendesin" in x: break
    m = re.search(r'text="Yolculuğu bitir"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', x)
    if m and int(m[4]) < 2170: adb("shell", "input", "tap", str((int(m[1]) + int(m[3])) // 2), str((int(m[2]) + int(m[4])) // 2)); time.sleep(6)
    elif "Durak listesini aç" in x: bas("Durak listesini aç", 5); time.sleep(3)
    else: adb("shell", "input", "swipe", "500", "2000", "500", "1400", "600"); time.sleep(3)
time.sleep(4); tamam += ["Hangi trendesin" in ekran(), sonuc("11-bitti")]
bilgi = [json.loads(l)["stops"] for l in adb("shell", f"cat {VERI}/yolculuk/*-ank-siv.jsonl").splitlines() if '"surum"' in l]
print("bilgi satırlarında durak sayısı:", [len(b) for b in bilgi]); tamam.append(len(bilgi) == 2 and "kirikkale" in bilgi[0] and "kirikkale" not in bilgi[1])
print(adb("shell", f"ls -la {VERI} {VERI}/yolculuk")); print("BAŞARILI" if all(tamam) else "ÇÖKME VAR"); sys.exit(0 if all(tamam) else 1)

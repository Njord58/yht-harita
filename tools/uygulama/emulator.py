"""Android emülatöründe arka plan denemesi: yolculuk başlatılır, ekran kapatılır, konum beslenir,
bildirimin güncellendiği ve kaydın sürdüğü denetlenir. Kullanım: python3 emulator.py app-release.apk"""
import json, os, re, subprocess, sys, threading, time

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PAKET = "com.yhtharita.app"
YOL = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", f"""
const {{open}}=await import('{KOK}/mobil/src/core/testkit.ts');const {{pointAt}}=await import('{KOK}/mobil/src/core/geo.ts');
const o=open('ank-esk'),s0=60000;console.log(JSON.stringify(Array.from({{length:900}},(_,i)=>pointAt(o.route,s0+i*65))));"""], stderr=subprocess.DEVNULL))


def adb(*a, hata=False):
    r = subprocess.run(["adb", *a], capture_output=True, text=True, timeout=60)
    if hata and r.returncode: sys.exit(f"adb {a}: {r.stderr}")
    return r.stdout


def ekran():
    adb("shell", "uiautomator", "dump", "/sdcard/u.xml")
    return adb("shell", "cat", "/sdcard/u.xml")


def resim(ad): open(f"{ad}.png", "wb").write(subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True).stdout)


def durum():
    """Ölçüm nereye kadar geliyor: sistem GPS'i, uygulamaya teslim, kayıt dosyası, süreçler."""
    l = adb("shell", "dumpsys", "location").splitlines()
    print("   konum:", [x.strip()[:170] for x in l if re.search(r"last location=|last coarse|%s.*(?:Request|deliver|registered)|location power save|bypass" % PAKET, x)][:9])
    print("   süreç:", adb("shell", f"for p in {PAKET} system_server com.google.android.gms.persistent; do echo $p $(pidof $p); done").split(), "besleme no", sira[0],
          "kayıt satırı:", adb("shell", f"cat /data/data/{PAKET}/files/yolculuk/*.jsonl | wc -lc").split())
    print("   önem:", [x.strip()[:200] for x in adb("shell", "dumpsys", "activity", "processes", PAKET).splitlines() if re.search(r"curProcState|isFrozen|curCapability|mHasForegroundServices", x)][:5])


def teshis():
    """Ekrandaki yazılar, öndeki pencere ve uygulamanın hataları; günlükten okunabilsin."""
    x = subprocess.run(["adb", "shell", "uiautomator dump /sdcard/u.xml"], capture_output=True, text=True); print("dump:", (x.stdout + x.stderr).strip())
    print("yazılar:", [v for v in re.findall(r'(?:text|content-desc)="([^"]+)"', ekran())][:60])
    print("önde:", [l.strip() for l in adb("shell", "dumpsys", "window").splitlines() if "mCurrentFocus" in l], "süreç:", adb("shell", "pidof", PAKET).strip())
    print("çökme:", adb("logcat", "-b", "crash", "-d", "-t", "60")[-5000:])
    print("olay:", *[l[:220] for l in adb("logcat", "-b", "events", "-d").splitlines() if re.search(r"am_(?:crash|anr|kill|proc_died|low_memory|foreground_service|proc_start).*%s|watchdog|boot_progress_start|power_screen" % PAKET, l)][-25:], sep="\n")
    g = adb("logcat", "-d", "-v", "brief", "-t", "4000").splitlines()
    print(*[l[:300] for l in g if re.search(r"E/AndroidRuntime|ReactNative|FATAL|SoLoader|libc +\(.*Fatal|ExpoModules|TaskManager|LocationTask", l)][-60:], sep="\n")


def bas(yazi, sure=60):
    son = time.time() + sure
    while time.time() < son:
        m = re.search(r'(?:text|content-desc)="%s(?:, [^"]*)?"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"' % re.escape(yazi), ekran())
        if m:
            a, b, c, d = map(int, m.groups())
            if d - b < 60: adb("shell", "input", "swipe", "500", "1900", "500", "1500", "300"); time.sleep(1); continue  # kenarda kırpılmış
            adb("shell", "input", "tap", str((a + c) // 2), str((b + d) // 2)); time.sleep(1); return
        adb("shell", "input", "swipe", "500", "1900", "500", "1500", "300") if time.time() > son - sure / 2 else time.sleep(1)
    resim("dustu"); teshis(); sys.exit(f"'{yazi}' bulunamadı")


def bildirim():
    t = adb("shell", "dumpsys", "notification", "--noredact")
    m = re.findall(r"android\.(?:title|text)=(?:String|SpannableString) \((.*?)\)\n", t)
    return [x for x in m if "varış" in x or "kaldı" in x]


adb("shell", "settings", "put", "global", "hide_error_dialogs", "1")
adb("root"); time.sleep(3); adb("wait-for-device")
adb("install", "-r", sys.argv[1], hata=True)
for p in ("ACCESS_FINE_LOCATION", "ACCESS_COARSE_LOCATION", "POST_NOTIFICATIONS"): adb("shell", "pm", "grant", PAKET, f"android.permission.{p}")
sira, dur = [0], [False]


def besle():
    while not dur[0] and sira[0] < len(YOL):
        x, y = YOL[sira[0]]; adb("emu", "geo", "fix", f"{x:.6f}", f"{y:.6f}", "900", "8", "126"); sira[0] += 1; time.sleep(1)


time.sleep(30)  # açılış işleri bitsin
for _ in range(3): adb("shell", "input", "keyevent", "KEYCODE_HOME"); time.sleep(1)
threading.Thread(target=besle, daemon=True).start()
# Simge uygulama listesinde, logo açılış ekranında görünüyor mu (ekran görüntüsünden bakılır)
adb("shell", "input", "swipe", "540", "2000", "540", "600", "300"); time.sleep(3); resim("0-menu")
adb("shell", "monkey", "-p", PAKET, "-c", "android.intent.category.LAUNCHER", "1")
for i in range(3): resim(f"0-acilis-{i}")
bas("Ankara – Eskişehir", 90); bas("İniş Polatlı"); bas("GPS ile başla"); time.sleep(25); resim("1-acik")
ilk = bildirim(); print("ekran açıkken bildirim:", ilk); durum()
adb("shell", "dumpsys", "battery", "unplug"); adb("shell", "input", "keyevent", "KEYCODE_SLEEP"); print("ekran kapandı, konum no", sira[0])
gorulen = []
for i in range(7):
    time.sleep(30); b = bildirim(); gorulen.append(tuple(b)); print(f"{(i + 1) * 30} sn kapalı:", b, "uyanık:", "Awake" in adb("shell", "dumpsys", "power").split("mWakefulness=")[1][:8]); durum()
    if not adb("shell", "pidof", PAKET).strip(): teshis(); sys.exit("uygulama kapandı")
adb("shell", "input", "keyevent", "KEYCODE_WAKEUP"); adb("shell", "wm", "dismiss-keyguard"); time.sleep(3); resim("2-uyandi")
bas("Durak listesini aç"); bas("Yolculuğu bitir"); time.sleep(2); dur[0] = True
for _ in range(6): adb("shell", "input", "swipe", "500", "2000", "500", "1300", "200")
time.sleep(2); resim("3-kayit"); u = ekran(); m = re.search(r"(\d+) ölçüm", u)
print("kayıt:", m and m[0]); servis = "LocationForegroundService" in adb("shell", "dumpsys", "activity", "services", PAKET); print("yolculuk bitince servis:", "hâlâ açık" if servis else "kapandı")
uyari = any("Polatlı durağına" in x for b in gorulen for x in b); print("iniş uyarısı bildirimi:", "geldi" if uyari else "GELMEDİ")
farkli = len(set(gorulen)); print("ekran kapalıyken farklı bildirim:", farkli)
if farkli < 3 or not m or int(m[1]) < 170 or servis or not uyari: teshis(); sys.exit("BAŞARISIZ")
print("BAŞARILI")

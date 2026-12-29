"""Uzun yolculuktan sonra çökme var mı: sanal Android'e yapay uzun kayıt konur, uygulama açılır, yolculuk bitirilir.
Kullanım: python3 cokme.py app-release.apk"""
import json, os, re, subprocess, sys, time

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PAKET, VERI = "com.yhtharita.app", "/data/data/com.yhtharita.app/files"
YOL = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", f"""
const {{open}}=await import('{KOK}/mobil/src/core/testkit.ts');const {{pointAt}}=await import('{KOK}/mobil/src/core/geo.ts');
const o=open('ank-ist'),L=o.route.len;const p=[];for(let s=246700;s<L-15;s+=41)p.push(pointAt(o.route,s));
console.log(JSON.stringify({{p,stops:o.stops.map(x=>x.id)}}));"""], stderr=subprocess.DEVNULL))
P = YOL["p"]; SON = P[-1]


def adb(*a):
    r = subprocess.run(["adb", *a], capture_output=True, text=True, errors="replace"); return r.stdout + r.stderr


def ekran():
    adb("shell", "uiautomator", "dump", "/sdcard/u.xml"); return adb("shell", "cat", "/sdcard/u.xml")


def bas(yazi, sure=40):
    son = time.time() + sure
    while time.time() < son:
        m = re.search(r'(?:text|content-desc)="[^"]*%s[^"]*"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"' % re.escape(yazi), ekran())
        if m: a, b, c, d = map(int, m.groups()); adb("shell", "input", "tap", str((a + c) // 2), str((b + d) // 2)); time.sleep(1); return True
        time.sleep(1)
    print("BULUNAMADI:", yazi); return False


def yaz(ad, icerik):
    open("gecici", "w").write(icerik); adb("push", "gecici", "/data/local/tmp/g")
    uid = adb("shell", "stat", "-c", "%u", f"/data/data/{PAKET}").strip()
    adb("shell", f"mkdir -p {VERI}/yolculuk && cp /data/local/tmp/g {VERI}/{ad} && chown -R {uid}:{uid} {VERI} && restorecon -R {VERI}")


def ac(): adb("logcat", "-c"); adb("shell", "monkey", "-p", PAKET, "-c", "android.intent.category.LAUNCHER", "1")


def sonuc(ad):
    canli = bool(adb("shell", "pidof", PAKET).strip())
    open(f"{ad}.png", "wb").write(subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True).stdout)
    print(f"== {ad}:", "ayakta" if canli else "ÇÖKTÜ", re.findall(r'text="([^"]+)"', ekran())[:14], flush=True)
    if not canli:
        print(adb("logcat", "-d", "-b", "crash")[-7000:]); print(adb("logcat", "-d", "-s", "ReactNativeJS:*", "AndroidRuntime:E", "ActivityManager:W", "lowmemorykiller:*")[-4000:], flush=True)
    return canli


def kayit(bas_t, n):
    m = {"surum": 1, "id": f"{bas_t}-ank-ist", "service": "ank-ist", "back": False, "train": "ht80000", "stops": YOL["stops"], "start": bas_t, "end": bas_t, "count": 0}
    f = [[bas_t + i, round(x, 6), round(y, 6), 41, 5] for i, (x, y) in enumerate(P)][:n]
    s = [json.dumps(m)] + [json.dumps({"fixes": f[i:i + 10], "etas": [[bas_t + i, 300000, "gps", 1, [["ankara", bas_t + 7800, 100]]]] if i % 60 == 0 else []}) for i in range(0, len(f), 10)]
    return m, "\n".join(s) + "\n", len(f)


adb("shell", "settings", "put", "global", "hide_error_dialogs", "1"); adb("root"); time.sleep(3); adb("wait-for-device"); print(adb("install", "-r", sys.argv[1]).strip())
for p in ("ACCESS_FINE_LOCATION", "ACCESS_COARSE_LOCATION", "POST_NOTIFICATIONS"): adb("shell", "pm", "grant", PAKET, f"android.permission.{p}")
geo = lambda x, y, v="0": adb("emu", "geo", "fix", f"{x:.6f}", f"{y:.6f}", "900", "8", v)
geo(*SON); ac(); time.sleep(15); tamam = [sonuc("1-bos-acilis")]

# A: telefonda uzun kayıt varken açılış
t0 = int(time.time()) - 8000; m, metin, n = kayit(t0, 99999); print("yapay kayıt", n, "ölçüm", len(metin) // 1024, "KB")
adb("shell", "am", "force-stop", PAKET); yaz(f"yolculuk/{m['id']}.jsonl", metin)
ac(); time.sleep(12)
if "Kayıtların duruyor" in ekran(): sonuc("2a-kurtarma"); bas("Uygulamayı aç"); time.sleep(12)
tamam.append(sonuc("2-uzun-kayitla"))

# B: Ankara'da yarım kalan uzun yolculuk sürdürülür, sonra bitirilir
adb("shell", "am", "force-stop", PAKET); m["count"] = n; m["end"] = time.time()
yaz("suren.json", json.dumps({"config": {"service": "ank-ist", "back": False, "train": "ht80000", "stops": YOL["stops"], "source": "gps", "seed": 1, "getOff": "ankara", "ticket": 1400}, "meta": m, "k": 0.97, "at": time.time(), "warned": True}))
ac()
for _ in range(12): geo(*SON); time.sleep(1)
tamam.append(sonuc("3-surdurme"))
for i in range(35): geo(SON[0] + i * 2e-4, SON[1] - i * 1e-4, "3"); time.sleep(1)
tamam.append(sonuc("4-hattan-uzakta"))
if not bas("Yolculuğu bitir", 8): bas("Durak listesini aç", 8); bas("Yolculuğu bitir", 8)
time.sleep(8); tamam.append(sonuc("5-bitince"))
adb("shell", "am", "force-stop", PAKET); ac(); time.sleep(12); tamam.append(sonuc("6-yeniden"))
# C: işaret dosyası yokken (sürüm ilk kez kurulunca) kurtarma ekranı gelir ve kayıt gönderilir
if "acilis.json" in adb("shell", f"ls {VERI}"):
    adb("shell", "am", "force-stop", PAKET); adb("shell", f"rm {VERI}/acilis.json"); ac(); time.sleep(8)
    var = "Kayıtların duruyor" in ekran(); tamam += [var, sonuc("7-kurtarma")]
    tamam.append(bas("Gönder", 8)); time.sleep(4); print("paylaşma açıldı:", "chooser" in adb("shell", "dumpsys", "activity", "activities").lower() or "ResolverActivity" in adb("shell", "dumpsys", "activity", "activities")); sonuc("8-gonder")
    adb("shell", "input", "keyevent", "KEYCODE_BACK"); time.sleep(2); bas("Uygulamayı aç", 8); time.sleep(12); tamam += ["Hangi trendesin" in ekran(), sonuc("9-acildi")]
print(adb("shell", f"ls -la {VERI} {VERI}/yolculuk")); print("BAŞARILI" if all(tamam) else "ÇÖKME VAR"); sys.exit(0 if all(tamam) else 1)

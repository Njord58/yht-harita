"""Gerçek zamanlı uzun yolculuk: sanal Android'de sefer saatlerce sürer, bellek izlenir, sonunda bitirilip yeniden açılır.
GitHub bir işi en çok 6 saat çalıştırır. Kullanım: python3 uzun.py app-release.apk <saat>"""
import json, os, re, subprocess, sys, threading, time

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PAKET, SURE = "com.yhtharita.app", float(sys.argv[2]) * 3600
YOL = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", f"""
const {{open}}=await import('{KOK}/mobil/src/core/testkit.ts');const {{pointAt}}=await import('{KOK}/mobil/src/core/geo.ts');
const o=open('ank-siv'),L=o.route.len-15,n={int(SURE)};console.log(JSON.stringify(Array.from({{length:n}},(_,i)=>pointAt(o.route,L*i/(n-1)))));"""], stderr=subprocess.DEVNULL))
exec(open(os.path.join(KOK, "tools/uygulama/cokme.py")).read().split("# ORTAK\n")[1])  # adb, ekran, bas, ac, sonuc

adb("shell", "settings", "put", "global", "hide_error_dialogs", "1"); adb("root"); time.sleep(3); adb("wait-for-device"); print(adb("install", "-r", sys.argv[1]).strip())
adb("shell", "settings", "put", "system", "screen_off_timeout", "2147483647")
for p in ("ACCESS_FINE_LOCATION", "ACCESS_COARSE_LOCATION", "POST_NOTIFICATIONS"): adb("shell", "pm", "grant", PAKET, f"android.permission.{p}")
time.sleep(40)  # sistem açılış işlerini bitirsin
bas_t, dur = time.time(), [False]


def besle():
    while not dur[0]:
        i = min(len(YOL) - 1, int(time.time() - bas_t))
        if i % 3600 < 3300 or i > SURE - 600: x, y = YOL[i]; adb("emu", "geo", "fix", f"{x:.6f}", f"{y:.6f}", "900", "8", "95" if i < len(YOL) - 1 else "0")  # saatte 5 dakika konum yerinde donar, son 10 dakika hep akar
        time.sleep(1)


threading.Thread(target=besle, daemon=True).start()
ac(); time.sleep(8); bas("Ankara – Sivas"); time.sleep(2)
for _ in range(6):
    if bas("GPS ile başla", 4): break
    adb("shell", "input", "swipe", "500", "2000", "500", "1300", "200")
time.sleep(20); tamam = [sonuc("u0-basladi")]
if "Kaydediliyor" not in ekran(): sys.exit("yolculuk başlamadı")
k = 0
while time.time() - bas_t < SURE + 60 and tamam[-1]:
    time.sleep(300); k += 1
    # Her saatin ikinci yarısında ekran kapalı
    adb("shell", "input", "keyevent", "KEYCODE_SLEEP" if k % 12 >= 6 else "KEYCODE_WAKEUP"); adb("shell", "wm", "dismiss-keyguard") if k % 12 < 6 else None
    m = adb("shell", "dumpsys", "meminfo", PAKET); al = lambda ad: (re.search(rf"{ad}:?\s+(\d+)", m) or [0, "?"])[1]
    print(f"{(time.time() - bas_t) / 60:.0f} dk, toplam {al('TOTAL PSS')} KB, native {al('Native Heap')}, java {al('Java Heap')}, grafik {al('Graphics')}", flush=True)
    if not adb("shell", "pidof", PAKET).strip(): tamam.append(sonuc(f"u-{k}"))
adb("shell", "input", "keyevent", "KEYCODE_WAKEUP"); adb("shell", "wm", "dismiss-keyguard"); time.sleep(4); tamam.append(sonuc("u1-vardi"))
# Düğme uzun durak listesinin altında; kaydırma bitmeden okunan yeri alt sekmelerin arkasında kalabilir, orada basılmaz
for _ in range(10):
    x = ekran()
    if "Hangi trendesin" in x: break
    m = re.search(r'text="Yolculuğu bitir"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', x)
    if m and int(m[4]) < 2170: adb("shell", "input", "tap", str((int(m[1]) + int(m[3])) // 2), str((int(m[2]) + int(m[4])) // 2)); time.sleep(6)
    elif "Durak listesini aç" in x: bas("Durak listesini aç", 5); time.sleep(3)
    else: adb("shell", "input", "swipe", "500", "2000", "500", "1400", "600"); time.sleep(3)
time.sleep(5); dur[0] = True; tamam += [sonuc("u2-bitince"), "Hangi trendesin" in ekran()]
adb("shell", "am", "force-stop", PAKET); ac(); time.sleep(15); tamam.append(sonuc("u3-yeniden"))
for _ in range(6): adb("shell", "input", "swipe", "500", "2000", "500", "1200", "200")
time.sleep(1); sayi = [int(x) for x in re.findall(r"(\d+) ölçüm", ekran())]; print("listedeki ölçüm:", sayi); tamam += [any(x > SURE * 0.5 for x in sayi), sonuc("u4-liste")]
bas_satir = adb("shell", f"head -c 60 /data/data/{PAKET}/files/yolculuk/*.jsonl"); print("dosyanın başı:", bas_satir); tamam.append('"surum"' in bas_satir)
print("BAŞARILI" if all(tamam) else "ÇÖKME VAR"); sys.exit(0 if all(tamam) else 1)

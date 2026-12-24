"""Sanal iPhone'da Safari denemesi (macOS): python3 iphone.py https://…/uygulama/  (selenium ister)"""
import json, subprocess, sys, time, urllib.request
from selenium import webdriver
from selenium.webdriver.common.actions import interaction
from selenium.webdriver.common.actions.action_builder import ActionBuilder
from selenium.webdriver.common.actions.pointer_input import PointerInput
from selenium.webdriver.common.by import By
from selenium.webdriver.safari.options import Options

URL = sys.argv[1]
sim = lambda *a: subprocess.run(["xcrun", "simctl", *a], capture_output=True, text=True, timeout=300)
aygit = [(r, d) for r, l in json.loads(sim("list", "devices", "available", "-j").stdout)["devices"].items() if "iOS" in r for d in l if d["name"].startswith("iPhone 1")]
r, d = sorted(aygit, key=lambda x: [int(n) for n in x[0].split("iOS-")[1].split("-")])[-1]
print("aygıt:", d["name"], r.split(".")[-1]); U = d["udid"]
sim("boot", U); sim("bootstatus", U, "-b"); sim("privacy", U, "grant", "location", "com.apple.mobilesafari")
o = Options(); o.set_capability("platformName", "iOS"); o.set_capability("safari:useSimulator", True); o.set_capability("safari:deviceUDID", U)
surucu = subprocess.Popen(["safaridriver", "-p", "4445"])  # ilk açılışı dakikalar sürebiliyor
for i in range(90):
    try: print("sürücü hazır:", i * 2, "sn", urllib.request.urlopen("http://localhost:4445/status", timeout=5).read()[:200]); break
    except Exception as x:
        if surucu.poll() is not None: sys.exit(f"safaridriver kapandı: {surucu.returncode}")
        if i == 89: sys.exit(f"safaridriver yanıt vermiyor: {x}")
        time.sleep(2)
for i in range(3):
    try: b = webdriver.Remote("http://localhost:4445", options=o); break
    except Exception as x:
        print("oturum açılamadı:", str(x)[:400])
        if i == 2: surucu.kill(); sys.exit(1)
        time.sleep(15)
b.set_page_load_timeout(90); hata = []
resim = lambda n: (sim("io", U, "screenshot", f"iphone-{n}.png"), b.save_screenshot(f"iphone-{n}-sayfa.png"))
metin = lambda: b.execute_script("return document.body.innerText")


def bekle(yazi, sure=60):
    son = time.time() + sure
    while time.time() < son:
        if yazi in metin(): return True
        time.sleep(1)
    hata.append(f"'{yazi}' görünmedi"); print("EKRAN:", metin()[:600]); resim("dustu"); return False


def bas(yazi):
    """Önce gerçek dokunuş dener; sayfaya hangi olayların ulaştığını da yazar."""
    e = b.find_elements(By.XPATH, f"//*[normalize-space(text())='{yazi}']") or b.find_elements(By.CSS_SELECTOR, f"[aria-label='{yazi}']")
    if not e: hata.append(f"'{yazi}' yok"); return
    e = e[-1]; once = metin()
    b.execute_script("""const e=arguments[0];e.scrollIntoView({block:'nearest'});window.__o=[];
      if(!window.__d){window.__d=1;for(const t of['touchstart','touchend','touchcancel','pointerdown','pointerup','pointercancel','mousedown','click'])
      addEventListener(t,q=>{const p=q.changedTouches?q.changedTouches[0]:q;__o.push(t+'@'+Math.round(p.clientX)+','+Math.round(p.clientY)+' '+(q.target.textContent||q.target.tagName).slice(0,24))},{capture:true,passive:true})}""", e)
    time.sleep(.5)
    r = b.execute_script("const r=arguments[0].getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return [x,y,scrollX,scrollY,innerHeight,(document.elementFromPoint(x,y)||{}).textContent]", e)
    yol = {
        "dokunuş": lambda: ActionBuilder(b, mouse=PointerInput(interaction.POINTER_TOUCH, "parmak")),
        "WebDriver tıklaması": e.click,
        "betik tıklaması": lambda: b.execute_script("arguments[0].click()", e),
    }
    for ad, f in yol.items():
        try:
            q = f()
            if ad == "dokunuş":
                q.pointer_action.move_to_location(int(r[0]), int(r[1])); q.pointer_action.pointer_down(); q.pointer_action.pause(.08); q.pointer_action.pointer_up(); q.perform()
        except Exception as x: print(f"   {yazi}: {ad} hata {str(x)[:150]}"); continue
        time.sleep(1.5)
        if metin() != once: print(f"   {yazi}: {ad} çalıştı"); return
        print(f"   {yazi}: {ad} etkisiz, yer {r[:5]}, üstteki {str(r[5])[:30]!r}, olaylar", b.execute_script("return __o.splice(0)"))
    hata.append(f"'{yazi}' dokunuşa yanıt vermedi")


b.get(URL); bekle("Hangi trendesin?", 90); time.sleep(3); resim("1-acilis")
print("tuval:", b.execute_script("const c=document.querySelector('canvas');return c&&[c.width,c.height,innerWidth,innerHeight,document.documentElement.scrollWidth]"))
bas("Ankara – Sivas"); bas("Sahte trenle dene"); bekle("km/sa"); time.sleep(4); resim("2-sahte")
bas("Durak listesini aç"); bas("60 kat"); resim("3-duraklar"); bas("Durak listesini kapat")
s = [metin()]; time.sleep(6); s.append(metin()); print("tren ilerliyor:", s[0] != s[1])
if s[0] == s[1]: hata.append("tren ilerlemiyor")
print("kare/sn:", b.execute_async_script("const r=arguments[0];let n=0,t=performance.now();const f=()=>{n++;performance.now()-t>3000?r(Math.round(n/3)):requestAnimationFrame(f)};f()")); resim("4-ilerleyen")
bas("Durak listesini aç"); bas("Yolculuğu bitir")
sim("location", U, "start", "--speed=60", "--interval=1", "39.8100,35.3200", "39.7950,35.4500")
bas("Seferlere dön") if "Seferlere dön" in metin() else None
bas("Ankara – Sivas"); bas("GPS ile başla"); time.sleep(4); resim("5-izin")
try: b.switch_to.alert.accept()
except Exception as e: print("izin penceresi WebDriver'a görünmedi")
time.sleep(10); resim("6-gps"); print("GPS ekranı:", metin()[:260].replace("\n", " | "))
print("çevrimdışı kayıt:", b.execute_async_script("const r=arguments[0];Promise.race([navigator.serviceWorker.ready,new Promise(x=>setTimeout(x,15000))]).then(async()=>r(await Promise.all((await caches.keys()).map(async k=>[k,(await(await caches.open(k)).keys()).length]))))"))
b.quit(); surucu.kill(); print("SORUN:" if hata else "BAŞARILI", *hata, sep="\n"); sys.exit(bool(hata))

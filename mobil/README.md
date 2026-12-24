# Demiryolu (mobil uygulama)

Expo SDK 58, React Native, TypeScript, Skia. Node 22.18 veya üstü gerekir.

```bash
npm install
```

```bash
npx expo start
```

Çıkan karekodu telefondaki Expo Go ile okut. Android kurulum dosyası GitHub'da "Android APK" iş akışıyla derlenir. Tarayıcıda denemek için önce `npm run web:derle`, sonra `npx expo start --web`.

| Komut | İş |
|---|---|
| `npm test` | Çekirdek testleri |
| `npm run tip` | Tip denetimi |
| `npm run web:derle` | `dist/` içine web çıktısı |

`src/data/hat.json` ve `altlik.json` elle düzenlenmez; `tools/uygulama/veri.py` üretir. Durak yerleri `src/data/duraklar.ts`, geçici hız kısıtları `src/data/kisitlar.ts` içindedir.

Web yayını kökteki `uygulama/` klasörüdür, elle düzenlenmez. Kod değişince `npm run web:derle`, ardından kökte `node tools/uygulama/yayin.mjs mobil/dist uygulama` çalıştırılır.

Yazı tipi Barlow (SIL Open Font License, lisans metni `node_modules/@expo-google-fonts/barlow/LICENSE_FONT`).

// Uygulama açılışta çökerse gelen sade ekran: kayıtlar buradan gönderilir. Harita, konum ve App.tsx yüklenmeden
// çalışır; bu yüzden yalnız React Native, dosya ve paylaşma modüllerini kullanır.
import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

type Mark = { /** sağlıklı sayılmadan biten art arda açılış */ n: number; hata: string | null };
type Utils = { getGlobalHandler(): (e: unknown, fatal?: boolean) => void; setGlobalHandler(f: (e: unknown, fatal?: boolean) => void): void };

const HEALTHY = 10000; // bu kadar açık kalan uygulama sağlıklı sayılır (ms)
const markFile = () => new File(Paths.document, 'acilis.json'), half = () => new File(Paths.document, 'suren.json');
const recordings = (): File[] => {
  try { const d = new Directory(Paths.document, 'yolculuk'); return d.exists ? d.list().filter((f): f is File => f instanceof File).sort((a, b) => (a.name < b.name ? 1 : -1)) : []; } catch { return []; }
};
const read = (): Mark | null => { try { const f = markFile(); return f.exists ? (JSON.parse(f.textSync()) as Mark) : null; } catch { return null; } };
const write = (m: Mark) => { try { markFile().writeSync(JSON.stringify(m)); } catch { /* yer yoksa kurtarma ekranı gelmez, uygulama yine açılır */ } };

/** Açılışta bir kez çağrılır. Kurtarma ekranı gerekiyorsa son hatayı verir, gerekmiyorsa null. */
export function checkStart(): { hata: string | null } | null {
  const old = read(), utils = (globalThis as { ErrorUtils?: Utils }).ErrorUtils;
  const now: Mark = { n: (old?.n ?? 0) + 1, hata: null };
  if (utils) {
    const before = utils.getGlobalHandler();
    utils.setGlobalHandler((e, fatal) => {
      if (fatal) { const x = e as { message?: string; stack?: string }; write({ ...now, hata: `${x?.message ?? e}\n${x?.stack ?? ''}`.slice(0, 6000) }); }
      before(e, fatal);
    });
  }
  // İşaret hiç yoksa bu sürüm ilk kez açılıyor: eski sürüm bu kayıtlarla çökmüş olabilir
  const bad = old ? old.hata !== null || old.n >= 2 : recordings().length > 0;
  if (bad) { write({ n: 0, hata: null }); return { hata: old?.hata ?? null }; }
  write(now); watch();
  return null;
}
function watch() {
  let done = false;
  const ok = () => { if (done) return; done = true; sub.remove(); if (!read()?.hata) write({ n: 0, hata: null }); };
  const sub = AppState.addEventListener('change', s => { if (s === 'background') ok(); });
  setTimeout(ok, HEALTHY);
}

async function send(name: string, make: (to: File) => void) {
  const to = new File(Paths.cache, name);
  if (to.exists) to.delete();
  make(to);
  await shareAsync(to.uri, { mimeType: 'text/plain', dialogTitle: name });
}

export function Rescue({ hata, onOpen }: { hata: string | null; onOpen(): void }) {
  const [files] = useState(recordings), [note, setNote] = useState<string | null>(null);
  const run = (p: Promise<void>) => { setNote(null); p.catch(e => setNote(`Gönderilemedi: ${(e as Error)?.message ?? e}`)); };
  const report = () => run(send('temirka-hata.txt', to => {
    let suren = 'yok'; try { if (half().exists) suren = half().textSync(); } catch { suren = 'okunamadı'; }
    to.writeSync(`${hata ?? 'JavaScript hatası yakalanmadı'}\n\nyarım yolculuk: ${suren}\n\n${files.map(f => `${f.name} ${f.size} bayt`).join('\n')}\n`);
  }));
  const open = (close: boolean) => { if (close) try { half().delete(); } catch { /* zaten yok */ } write({ n: 1, hata: null }); watch(); onOpen(); };
  return (
    <ScrollView style={s.page} contentContainerStyle={s.in}>
      <Text style={s.h}>Kayıtların duruyor</Text>
      <Text style={s.p}>Uygulama son seferinde açılamamış ya da beklenmedik biçimde kapanmış olabilir. Önce kayıtlarını gönder, sonra uygulamayı aç.</Text>
      {files.length === 0 && <Text style={s.p}>Bu telefonda yolculuk kaydı yok.</Text>}
      {files.map(f => {
        const t = Number(f.name.split('-')[0]);
        return (
          <View key={f.name} style={s.row}>
            <View style={{ flex: 1 }}>
              <Text style={s.t}>{t ? new Date(t * 1000).toLocaleString('tr-TR') : f.name}</Text>
              <Text style={s.d}>{Math.round((f.size ?? 0) / 1024)} KB</Text>
            </View>
            <Pressable accessibilityRole="button" style={s.b} onPress={() => run(send(`${f.name.replace(/\.jsonl$/, '')}-ham.txt`, to => f.copySync(to)))}><Text style={s.bt}>Gönder</Text></Pressable>
          </View>
        );
      })}
      {note && <Text style={[s.p, { color: '#FF9B7A' }]}>{note}</Text>}
      <Pressable accessibilityRole="button" style={[s.b, s.wide]} onPress={report}><Text style={s.bt}>Hata bilgisini gönder</Text></Pressable>
      <Pressable accessibilityRole="button" style={[s.b, s.wide]} onPress={() => open(false)}><Text style={s.bt}>Uygulamayı aç</Text></Pressable>
      {half().exists && <Pressable accessibilityRole="button" style={[s.b, s.wide]} onPress={() => open(true)}><Text style={s.bt}>Yarım yolculuğu bitirip aç</Text></Pressable>}
      <Text style={s.d}>Bu düğmelerin hiçbiri kayıtlarını silmez.</Text>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0C1A24' }, in: { padding: 20, paddingTop: 64, paddingBottom: 48, gap: 12 },
  h: { color: '#EAF2F5', fontSize: 24, fontWeight: '700' }, p: { color: '#9BACB7', fontSize: 16, lineHeight: 23 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderColor: '#2A3A45', paddingVertical: 8 },
  t: { color: '#EAF2F5', fontSize: 16 }, d: { color: '#9BACB7', fontSize: 14 },
  b: { minHeight: 46, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1, borderColor: '#43C6C4', alignItems: 'center', justifyContent: 'center' },
  wide: { marginTop: 4 }, bt: { color: '#43C6C4', fontSize: 16, fontWeight: '600' },
});

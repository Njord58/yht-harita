import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { BASE, LINES } from '../data';
import { C } from '../theme';
import { T } from '../ui';

const km = (m: number) => (m / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 0 });
const NOT: Record<string, string> = {
  'polatli-konya': 'Altyapı çalışması yüzünden geçici hız kısıtı uygulanıyor.',
  'eskisehir-bilecik': 'Bozüyük–Bilecik arasında trenler eski hattı kullanır, hız düşer.',
  'pendik-halkali': 'Marmaray hattı. Banliyö trenleriyle paylaşılır.',
};
const ORDER = ['eskisehir-ankara', 'eskisehir-bilecik', 'bilecik-arifiye', 'arifiye-pendik', 'pendik-halkali', 'polatli-konya', 'polatli-ucgeni', 'konya-karaman', 'ankara-akdagmadeni', 'akdagmadeni-sivas', 'cerkezkoy-kapikule'];

export function Lines({ onShow }: { onShow(id: string): void }) {
  const total = Object.values(LINES).reduce((a, l) => a + l.m, 0);
  return (
    <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 30 }}>
      <T w="kalin" size={22}>Hatlar</T>
      <T color={C.soluk} style={{ marginTop: 2, marginBottom: 10 }}>{km(total)} km, {ORDER.length} parça. Haritada görmek için dokun.</T>
      {ORDER.map(id => {
        const l = LINES[id], tn = l.tunel.reduce((a, t) => a + t[1] - t[0], 0), top = Math.max(...l.hiz.map(h => h[1]));
        return (
          <Pressable key={id} accessibilityRole="button" onPress={() => onShow(id)} style={({ pressed }) => [s.row, pressed && { backgroundColor: C.secili }]}>
            <View style={s.top}><T w="orta" size={17} style={{ flexShrink: 1 }}>{l.ad}</T><T w="orta" size={16}>{km(l.m)} km</T></View>
            <T size={14} color={C.soluk}>En çok {top} km/sa{tn > 500 ? `, ${km(tn)} km tünel` : ''}</T>
            {NOT[id] && <T size={14} color={C.soluk}>{NOT[id]}</T>}
          </Pressable>
        );
      })}
      <T w="kalin" size={20} style={{ marginTop: 26 }}>Yapımı sürenler</T>
      <T color={C.soluk} style={{ marginTop: 2, marginBottom: 10 }}>Haritada kesik çizgi. Güzergâh yaklaşıktır, uydu görüntüsünden çizilmedi. Bilgiler Aralık 2026 haberlerinden.</T>
      {BASE.yapim.map(y => (
        <Pressable key={y.id} accessibilityRole="button" onPress={() => onShow(y.id)} style={({ pressed }) => [s.row, pressed && { backgroundColor: C.secili }]}>
          <View style={s.top}><T w="orta" size={17} style={{ flexShrink: 1 }}>{y.ad}</T><T size={14} color={C.soluk}>yaklaşık {y.km} km</T></View>
          <T size={14} color={C.soluk}>{y.durum}</T>
        </Pressable>
      ))}
    </ScrollView>
  );
}
const s = StyleSheet.create({
  row: { paddingVertical: 12, paddingHorizontal: 4, borderBottomWidth: 1, borderColor: C.cizgi },
  top: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
});

// Sefer seçimi: güzergâh, yön, duraklar, tren, konum kaynağı.
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { STATION } from '../data/duraklar';
import { SERVICES } from '../data/seferler';
import { TRAINS } from '../data/trenler';
import { C } from '../theme';
import { Button, Choice, T } from '../ui';
import { Records } from './Records';
import { serviceOf, type TripConfig } from '../useTrip';

export function Setup({ onStart, onPreview }: { onStart(c: TripConfig): void; onPreview(id: string): void }) {
  const [id, setId] = useState<string | null>(null), [back, setBack] = useState(false), [train, setTrain] = useState('ht80000'), [skip, setSkip] = useState<string[]>([]);

  if (!id) return (
    <ScrollView contentContainerStyle={s.pad}>
      <T w="kalin" size={22}>Hangi trendesin?</T>
      <View style={{ marginTop: 10 }}>
        {SERVICES.map(v => (
          <Pressable key={v.id} accessibilityRole="button" onPress={() => { setId(v.id); setBack(false); setSkip([]); setTrain(v.trains[0]); onPreview(v.id); }} style={({ pressed }) => [s.row, pressed && { backgroundColor: C.secili }]}>
            <T w="orta" size={17}>{v.ad}</T>
            <T size={14} color={C.soluk}>{v.stops.length} durak</T>
          </Pressable>
        ))}
      </View>
      <Records />
    </ScrollView>
  );

  const svc = serviceOf(id, back), last = svc.stops.length - 1, stops = svc.stops.filter(x => !skip.includes(x));
  const start = (source: 'gps' | 'sahte') => onStart({ service: id, back, train, stops, source, seed: Math.floor(Math.random() * 1e6) });
  return (
    <ScrollView contentContainerStyle={s.pad}>
      <Pressable onPress={() => setId(null)} accessibilityRole="button" style={s.back}><T w="orta" size={14} color={C.yht}>Seferlere dön</T></Pressable>
      <T w="kalin" size={22}>{svc.ad}</T>
      <View style={s.wrap}>
        {[false, true].map(b => { const q = serviceOf(id, b); return <Choice key={String(b)} label={`${STATION[q.stops[q.stops.length - 1]].ad} yönü`} on={back === b} onPress={() => setBack(b)} />; })}
      </View>
      {svc.trains.length > 1 && <>
        <T w="orta" size={14} color={C.soluk} style={s.head}>Tren</T>
        <View style={s.wrap}>{svc.trains.map(k => <Choice key={k} label={`${TRAINS[k].ad}, ${TRAINS[k].uretici}`} on={train === k} onPress={() => setTrain(k)} />)}</View>
      </>}
      <T w="orta" size={14} color={C.soluk} style={s.head}>Duraklar. Biletinde olmayanı dokunup çıkar.</T>
      <View style={s.wrap}>
        {svc.stops.map((x, i) => (
          <Choice key={x} label={STATION[x].ad} on={!skip.includes(x)} onPress={() => { if (i > 0 && i < last) setSkip(skip.includes(x) ? skip.filter(y => y !== x) : [...skip, x]); }} />
        ))}
      </View>
      <Button label="GPS ile başla" onPress={() => start('gps')} style={{ marginTop: 20 }} />
      <T size={14} color={C.soluk} style={{ marginTop: 8 }}>{Platform.OS === 'web' ? 'Tarayıcıda ekran açık ve bu sayfa önde kalmalı.' : 'Ekran kapalıyken de sürer. Varış saati bildirimde görünür.'}</T>
      <Button label="Sahte trenle dene" kind="cizgi" onPress={() => start('sahte')} style={{ marginTop: 10 }} />
    </ScrollView>
  );
}
const s = StyleSheet.create({
  pad: { padding: 18, paddingBottom: 26 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 50, borderBottomWidth: 1, borderColor: C.cizgi, paddingHorizontal: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  head: { marginTop: 18 }, back: { minHeight: 36, justifyContent: 'center', alignSelf: 'flex-start' },
});

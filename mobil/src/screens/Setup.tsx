// Sefer seçimi: güzergâh, yön, duraklar, tren, konum kaynağı.
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { parseClock } from '../core/bilet';
import { STATION } from '../data/duraklar';
import { SERVICES } from '../data/seferler';
import { TRAINS } from '../data/trenler';
import { C, F } from '../theme';
import { Button, Choice, T, TrainRow } from '../ui';
import { LOOKS } from '../data/trenkarti';
import { Records } from './Records';
import { prepareWarning } from '../uyar';
import { serviceOf, type TripConfig } from '../useTrip';

type Props = { onStart(c: TripConfig): void; onPreview(id: string): void; onCard(c: { trains: string[]; selected: string; onPick(id: string): void }): void };
export function Setup({ onStart, onPreview, onCard }: Props) {
  const [id, setId] = useState<string | null>(null), [back, setBack] = useState(false), [train, setTrain] = useState('ht80000'), [skip, setSkip] = useState<string[]>([]);
  const [off, setOff] = useState<string | null>(null), [time, setTime] = useState('');

  if (!id) return (
    <ScrollView contentContainerStyle={s.pad}>
      <T w="kalin" size={22}>Hangi trendesin?</T>
      <View style={{ marginTop: 10 }}>
        {SERVICES.map(v => (
          <Pressable key={v.id} accessibilityRole="button" onPress={() => { setId(v.id); setBack(false); setSkip([]); setOff(null); setTime(''); setTrain(v.trains[0]); onPreview(v.id); }} style={({ pressed }) => [s.row, pressed && { backgroundColor: C.secili }]}>
            <T w="orta" size={17}>{v.ad}</T>
            <T size={14} color={C.soluk}>{v.stops.length} durak</T>
          </Pressable>
        ))}
      </View>
      <Records />
    </ScrollView>
  );

  const svc = serviceOf(id, back), last = svc.stops.length - 1, stops = svc.stops.filter(x => !skip.includes(x));
  const getOff = off && off !== stops[0] && stops.includes(off) ? off : stops[stops.length - 1], ticket = parseClock(time), wrong = time.trim() !== '' && ticket === null;
  const start = (source: 'gps' | 'sahte') => { prepareWarning(); onStart({ service: id, back, train, stops, getOff, ticket, source, seed: Math.floor(Math.random() * 1e6) }); };
  return (
    <View style={{ flexShrink: 1 }}>
    <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <Pressable onPress={() => setId(null)} accessibilityRole="button" style={s.back}><T w="orta" size={14} color={C.yht}>Seferlere dön</T></Pressable>
      <T w="kalin" size={22}>{svc.ad}</T>
      <View style={s.wrap}>
        {[false, true].map(b => { const q = serviceOf(id, b); return <Choice key={String(b)} label={`${STATION[q.stops[q.stops.length - 1]].ad} yönü`} on={back === b} onPress={() => { setBack(b); setOff(null); }} />; })}
      </View>
      {svc.trains.length > 1 && <>
        <T w="orta" size={14} color={C.soluk} style={s.head}>Tren</T>
        <View style={s.wrap}>{svc.trains.map(k => <Choice key={k} label={`${TRAINS[k].ad}, ${TRAINS[k].uretici}`} on={train === k} onPress={() => setTrain(k)} />)}</View>
        <TrainRow photo={LOOKS[train].dis[0].src} title="Hangi tren olduğunu nasıl anlarsın?" text="Numarasının yeri, dışı ve içi" onPress={() => onCard({ trains: svc.trains, selected: train, onPick: setTrain })} />
      </>}
      <T w="orta" size={14} color={C.soluk} style={s.head}>Duraklar. Biletinde olmayanı dokunup çıkar.</T>
      <View style={s.wrap}>
        {svc.stops.map((x, i) => (
          <Choice key={x} label={STATION[x].ad} on={!skip.includes(x)} onPress={() => { if (i > 0 && i < last) setSkip(skip.includes(x) ? skip.filter(y => y !== x) : [...skip, x]); }} />
        ))}
      </View>
      <T w="orta" size={14} color={C.soluk} style={s.head}>Nerede ineceksin? 10 dakika kala uyarılırsın.</T>
      <View style={s.wrap}>{stops.slice(1).map(x => <Choice key={x} label={STATION[x].ad} name={`İniş ${STATION[x].ad}`} on={getOff === x} onPress={() => setOff(x)} />)}</View>
      <T w="orta" size={14} color={C.soluk} style={s.head}>{STATION[getOff].ad} için biletindeki varış saati (yazarsan gecikme gösterilir)</T>
      <TextInput value={time} onChangeText={setTime} placeholder="14.05" placeholderTextColor={C.soluk} maxLength={5} keyboardType="numbers-and-punctuation" accessibilityLabel="Biletteki varış saati" style={[s.input, wrong && { borderColor: C.uyari }]} />
      {wrong && <T size={14} color={C.uyari} style={{ marginTop: 4 }}>Saati 14.05 gibi yaz.</T>}
      <T size={14} color={C.soluk} style={{ marginTop: 16 }}>{Platform.OS === 'web' ? 'Tarayıcıda ekran açık ve bu sayfa önde kalmalı.' : 'Ekran kapalıyken de sürer. Varış saati bildirimde görünür.'}</T>
    </ScrollView>
    <View style={s.foot}>
      <Button label="GPS ile başla" onPress={() => start('gps')} style={{ flex: 1 }} />
      <Button label="Sahte trenle dene" kind="cizgi" onPress={() => start('sahte')} />
    </View>
    </View>
  );
}
const s = StyleSheet.create({
  pad: { padding: 18, paddingBottom: 26 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 50, borderBottomWidth: 1, borderColor: C.cizgi, paddingHorizontal: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  input: { width: 110, height: 46, borderRadius: 8, borderWidth: 1, borderColor: C.cizgi, color: C.yazi, fontFamily: F.orta, fontSize: 18, paddingHorizontal: 13, marginTop: 10 },
  foot: { flexDirection: 'row', gap: 10, paddingHorizontal: 18, paddingVertical: 12, borderTopWidth: 1, borderColor: C.cizgi },
  head: { marginTop: 18 }, back: { minHeight: 36, justifyContent: 'center', alignSelf: 'flex-start' },
});

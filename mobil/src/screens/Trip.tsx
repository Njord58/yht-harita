// Yolculuk paneli: sıradaki durak, varış saati ve payı, kalan duraklar.
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { Stop } from '../core/geo';
import { C } from '../theme';
import { Button, Choice, T } from '../ui';
import type { Ahead, Snapshot } from '../useTrip';

export const clock = (t: number) => { const d = new Date(t * 1000); return `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`; };
export const span = (s: number) => { const m = Math.max(0, Math.round(s / 60)); return m < 60 ? `${m} dk` : `${Math.floor(m / 60)} sa ${m % 60} dk`; };
const range = (t: number, e: number) => `${clock(t - e)}–${clock(t + e)}`;

type Props = {
  snap: Snapshot | null; stops: Stop[]; error: string | null; ahead: Ahead; open: boolean; onToggle(): void; onEnd(): void;
  sim: boolean; speed: number; onSpeed(n: number): void;
};

export function Trip({ snap, stops, error, ahead, open, onToggle, onEnd, sim, speed, onSpeed }: Props) {
  if (!snap || snap.mode === 'bekliyor') return (
    <View style={s.pad}>
      <T w="kalin" size={20}>{error ? 'Konum yok' : 'Konum bekleniyor'}</T>
      <T color={C.soluk} style={{ marginTop: 4, marginBottom: 16 }}>{error ?? 'Tren hattın üstünde görülünce takip başlar. Cam kenarında daha hızlı bulunur.'}</T>
      <Button label="Vazgeç" kind="cizgi" onPress={onEnd} />
    </View>
  );
  const first = snap.etas[0], here = first?.here ? first : null, target = here ? snap.etas[1] : first;
  const over = here && here.stop === stops.length - 1;
  return (
    <View style={{ flexShrink: 1 }}>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityLabel={open ? 'Durak listesini kapat' : 'Durak listesini aç'} style={s.pad}>
        <View style={s.grip} />
        <T size={14} color={C.soluk}>{over ? 'Yolculuk bitti' : here ? `${stops[here.stop].ad} durağında, sıradaki` : 'Sıradaki durak'}</T>
        <View style={s.main}>
          <T w="kalin" size={27} lines={1} style={{ flexShrink: 1 }}>{over ? stops[here.stop].ad : stops[target.stop].ad}</T>
          {!over && <T w="kalin" size={27} color={C.sefer}>{clock(target.t)}</T>}
        </View>
        {!over && <View style={s.main}>
          <T color={C.soluk}>{span(target.t - snap.now)}, {((stops[target.stop].s - snap.s) / 1000).toFixed(0)} km</T>
          <T color={C.soluk}>{range(target.t, target.err)}</T>
        </View>}
        <View style={s.facts}>
          <T w="orta" size={16}>{Math.round(snap.v * 3.6)} km/sa</T>
          {ahead && !over && <T size={14} color={C.soluk} lines={1} style={{ flexShrink: 1 }}>{ahead.text}</T>}
        </View>
      </Pressable>
      {open && (
        <ScrollView style={s.list} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 14 }}>
          {stops.map((x, i) => {
            const e = snap.etas.find(q => q.stop === i);
            return (
              <View key={x.id} style={s.stop}>
                <View style={[s.dot, e ? { backgroundColor: C.sefer } : { backgroundColor: C.cizgi }]} />
                <T w={e ? 'orta' : 'normal'} size={16} color={e ? C.yazi : C.soluk} style={{ flex: 1 }}>{x.ad}</T>
                {e && !e.here && <T size={13} color={C.soluk}>{range(e.t, e.err)}</T>}
                <T w="orta" size={16} color={e ? C.yazi : C.soluk} style={s.time}>{e ? (e.here ? 'burada' : clock(e.t)) : 'geçildi'}</T>
              </View>
            );
          })}
          {sim && <>
            <T w="orta" size={14} color={C.soluk} style={{ marginTop: 16 }}>Sahte trenin hızı</T>
            <View style={s.wrap}>{[1, 10, 60].map(n => <Choice key={n} label={`${n} kat`} on={speed === n} onPress={() => onSpeed(n)} />)}</View>
          </>}
          <Button label="Yolculuğu bitir" kind="cizgi" onPress={onEnd} style={{ marginTop: 18 }} />
        </ScrollView>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  pad: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 14 },
  grip: { width: 38, height: 4, borderRadius: 2, backgroundColor: C.cizgi, alignSelf: 'center', marginBottom: 8 },
  main: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 14 },
  facts: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: C.cizgi },
  list: { flexShrink: 1, borderTopWidth: 1, borderColor: C.cizgi },
  stop: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 10 },
  dot: { width: 9, height: 9, borderRadius: 5 }, time: { minWidth: 58, textAlign: 'right' },
  wrap: { flexDirection: 'row', gap: 8, marginTop: 10 },
});

// Yolculuk paneli: sıradaki durak, varış saati ve payı, kalan duraklar.
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { lateBy, lateText } from '../core/bilet';
import { clock, span } from '../core/format';
import type { Stop } from '../core/geo';
import type { Match } from '../data/seferler';
import { C } from '../theme';
import { Button, Choice, T, TrainRow } from '../ui';
import { LOOKS } from '../data/trenkarti';
import { TRAINS } from '../data/trenler';
import { serviceOf, type Ahead, type Snapshot } from '../useTrip';

const range = (t: number, e: number) => `${clock(t - e)}–${clock(t + e)}`;

type Props = {
  snap: Snapshot | null; stops: Stop[]; error: string | null; ahead: Ahead; open: boolean; onToggle(): void; onEnd(): void; onSwitch(m: Match): void;
  /** tren kartı; kartı olmayan trende boş */ train: string; onCard?: () => void;
  getOff: string; ticket: number | null; sim: boolean; speed: number; onSpeed(n: number): void;
  /** seferin durulmayacak durakları */ skipped: Stop[]; onStop(id: string, on: boolean): void;
};

export function Trip({ snap, stops, error, ahead, open, onToggle, onEnd, onSwitch, train, onCard, getOff, ticket, sim, speed, onSpeed, skipped, onStop }: Props) {
  if (snap?.off) return (
    <View style={s.pad}>
      <T w="kalin" size={20}>Seçtiğin hatta değilsin</T>
      <T color={C.soluk} style={{ marginTop: 4, marginBottom: 14 }}>{snap.off.length ? 'Haritadaki nokta gerçek yerin. Bulunduğun yerden şu seferler geçiyor:' : 'Haritadaki nokta gerçek yerin. Yakınında hızlı tren hattı yok; tren hatta girince takip başlar.'}</T>
      {snap.off.map(m => <Button key={m.service} label={serviceOf(m.service, m.back).ad} onPress={() => onSwitch(m)} style={{ marginBottom: 10 }} />)}
      <Button label="Yolculuğu bitir" kind="cizgi" onPress={onEnd} />
    </View>
  );
  if (!snap || snap.mode === 'bekliyor') return (
    <View style={s.pad}>
      <T w="kalin" size={20}>{error ? 'Konum yok' : 'Konum bekleniyor'}</T>
      <T color={C.soluk} style={{ marginTop: 4, marginBottom: 16 }}>{error ?? 'Tren hattın üstünde görülünce takip başlar. Cam kenarında daha hızlı bulunur.'}</T>
      <Button label="Vazgeç" kind="cizgi" onPress={onEnd} />
    </View>
  );
  const first = snap.etas[0], here = first?.here ? first : null, target = here ? snap.etas[1] : first;
  const over = here && here.stop === stops.length - 1;
  const off = snap.etas.find(e => stops[e.stop].id === getOff && !e.here), late = off && ticket !== null ? lateBy(off.t, ticket) : null;
  const warned = snap.warned && off !== undefined;
  return (
    <View style={{ flexShrink: 1 }}>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityLabel={`${open ? 'Durak listesini kapat' : 'Durak listesini aç'}, ${over ? 'yolculuk bitti' : `sıradaki durak ${stops[target.stop].ad}, varış ${clock(target.t)}`}`} style={s.pad}>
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
        {off && (warned || late !== null || off !== target) && <View style={[s.off, warned && s.warned]}>
          {(warned || off !== target) && <T w="orta" size={15} color={warned ? C.sefer : C.yazi}>{warned ? `${stops[off.stop].ad} durağına ${span(off.t - snap.now)} kaldı, hazırlan` : `İniş: ${stops[off.stop].ad} ${clock(off.t)}, ${span(off.t - snap.now)}`}</T>}
          {late !== null && <T size={14} color={late > 90 ? C.uyari : C.soluk}>{lateText(late)}</T>}
        </View>}
        <View style={s.facts}>
          <T w="orta" size={16}>{Math.round(snap.v * 3.6)} km/sa</T>
          {ahead && !over && <T size={14} color={C.soluk} lines={1} style={{ flexShrink: 1 }}>{ahead.text}</T>}
        </View>
      </Pressable>
      {open && (
        <ScrollView style={s.list} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 14 }}>
          {[...stops, ...skipped.filter(x => x.s > snap.s)].sort((a, b) => a.s - b.s).map(x => {
            const i = stops.indexOf(x), e = snap.etas.find(q => q.stop === i);
            if (i < 0) return (
              <View key={x.id} style={s.stop}>
                <View style={[s.dot, { borderWidth: 1, borderColor: C.cizgi }]} />
                <T size={16} color={C.soluk} style={{ flex: 1 }}>{x.ad}, durmuyor</T>
                <Small label="Ekle" name={`${x.ad} durağını ekle`} onPress={() => onStop(x.id, true)} />
              </View>
            );
            return (
              <View key={x.id} style={s.stop}>
                <View style={[s.dot, e ? { backgroundColor: C.sefer } : { backgroundColor: C.cizgi }]} />
                <T w={e ? 'orta' : 'normal'} size={16} color={e ? C.yazi : C.soluk} style={{ flex: 1 }}>{x.ad}</T>
                {e && !e.here && <T size={13} color={C.soluk}>{range(e.t, e.err)}</T>}
                <T w="orta" size={16} color={e ? C.yazi : C.soluk} style={s.time}>{e ? (e.here ? 'burada' : clock(e.t)) : 'geçildi'}</T>
                {e && !e.here && i < stops.length - 1 && <Small label="Çıkar" name={`${x.ad} durağını çıkar`} onPress={() => onStop(x.id, false)} />}
              </View>
            );
          })}
          {sim && <>
            <T w="orta" size={14} color={C.soluk} style={{ marginTop: 16 }}>Sahte trenin hızı</T>
            <View style={s.wrap}>{[1, 10, 60].map(n => <Choice key={n} label={`${n} kat`} on={speed === n} onPress={() => onSpeed(n)} />)}</View>
          </>}
          {onCard && <TrainRow photo={LOOKS[train].dis[0].src} title={`Tren: ${TRAINS[train].ad}, ${TRAINS[train].uretici}`} text="Nasıl anlaşılır, dışı ve içi" onPress={onCard} />}
          <Button label="Yolculuğu bitir" kind="cizgi" onPress={onEnd} style={{ marginTop: 18 }} />
        </ScrollView>
      )}
    </View>
  );
}
const Small = ({ label, name, onPress }: { label: string; name: string; onPress(): void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={name} onPress={onPress} hitSlop={8} style={s.small}><T size={13} color={C.soluk}>{label}</T></Pressable>
);
const s = StyleSheet.create({
  small: { borderWidth: 1, borderColor: C.cizgi, borderRadius: 6, paddingHorizontal: 8, minHeight: 30, justifyContent: 'center', marginLeft: 10 },
  pad: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 14 },
  grip: { width: 38, height: 4, borderRadius: 2, backgroundColor: C.cizgi, alignSelf: 'center', marginBottom: 8 },
  main: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 14 },
  off: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 14, marginTop: 8 },
  warned: { backgroundColor: C.secili, borderRadius: 8, borderWidth: 1, borderColor: C.sefer, paddingHorizontal: 10, paddingVertical: 8 },
  facts: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: C.cizgi },
  list: { flexShrink: 1, borderTopWidth: 1, borderColor: C.cizgi },
  stop: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 10 },
  dot: { width: 9, height: 9, borderRadius: 5 }, time: { minWidth: 58, textAlign: 'right' },
  wrap: { flexDirection: 'row', gap: 8, marginTop: 10 },
});

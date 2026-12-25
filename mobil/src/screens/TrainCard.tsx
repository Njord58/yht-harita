// Tren tanıma kartı: numarası nerede yazar, dışı ve içi neye benzer.
import { useEffect, useState } from 'react';
import { BackHandler, Image, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { FIND, LOOKS, type Photo } from '../data/trenkarti';
import { TRAINS } from '../data/trenler';
import { C } from '../theme';
import { Button, Choice, T } from '../ui';

const Pic = ({ p }: { p: Photo }) => (
  <View style={{ marginTop: 14 }}>
    <View style={[s.pic, { aspectRatio: p.oran }]}><Image source={p.src} accessibilityLabel={p.ad} resizeMode="cover" style={{ width: '100%', height: '100%' }} /></View>
    <T w="orta" size={15} style={{ marginTop: 6 }}>{p.ad}</T>
    <Pressable accessibilityRole="link" onPress={() => { Linking.openURL(p.sayfa).catch(() => {}); }} style={s.credit}><T size={13} color={C.soluk}>{`Fotoğraf: ${p.kim}, ${p.lisans}, küçültüldü`}</T></Pressable>
  </View>
);

type Props = { trains: string[]; selected: string; /** boşsa seçim düğmesi çıkmaz */ onPick?: (id: string) => void; onClose(): void };
export function TrainCard({ trains, selected, onPick, onClose }: Props) {
  const [id, setId] = useState(selected), t = TRAINS[id], look = LOOKS[id];
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { onClose(); return true; });
    return () => sub.remove();
  }, [onClose]);
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.pad}>
        <Pressable onPress={onClose} accessibilityRole="button" style={s.back}><T w="orta" size={14} color={C.yht}>Geri dön</T></Pressable>
        <T w="kalin" size={22}>Hangi trendesin?</T>
        {FIND.metin.map(m => <T key={m} color={C.soluk} style={{ marginTop: 6 }}>{m}</T>)}
        {FIND.foto.map(p => <Pic key={p.ad} p={p} />)}
        <View style={s.wrap}>{trains.map(k => <Choice key={k} label={`${TRAINS[k].ad}, ${TRAINS[k].uretici}`} name={`${TRAINS[k].ad} görünüşü`} on={id === k} onPress={() => setId(k)} />)}</View>
        <T w="kalin" size={20} style={{ marginTop: 18 }}>{`${t.ad}, ${t.uretici}`}</T>
        {look.ipucu.map(m => <View key={m} style={s.cue}><View style={s.dot} /><T style={{ flex: 1 }}>{m}</T></View>)}
        {([['Dışı', look.dis], ['İçi', look.ic]] as const).map(([h, list]) => <View key={h}>
          <T w="orta" size={17} style={{ marginTop: 22 }}>{h}</T>
          {list.map(p => <Pic key={p.ad} p={p} />)}
        </View>)}
        {look.not && <T size={14} color={C.soluk} style={{ marginTop: 10 }}>{look.not}</T>}
      </ScrollView>
      {onPick && <View style={s.foot}><Button label={id === selected ? `${t.ad} seçili, dön` : `Bu trendeyim: ${t.ad}`} onPress={() => { if (id !== selected) onPick(id); onClose(); }} style={{ flex: 1 }} /></View>}
    </View>
  );
}
const s = StyleSheet.create({
  pad: { padding: 18, paddingBottom: 30 }, back: { minHeight: 40, justifyContent: 'center', alignSelf: 'flex-start' },
  pic: { borderRadius: 10, overflow: 'hidden', backgroundColor: C.secili }, credit: { minHeight: 28, justifyContent: 'center', alignSelf: 'flex-start' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 24, paddingTop: 18, borderTopWidth: 1, borderColor: C.cizgi },
  cue: { flexDirection: 'row', gap: 10, marginTop: 8 }, dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.sefer, marginTop: 7 },
  foot: { flexDirection: 'row', paddingHorizontal: 18, paddingVertical: 12, borderTopWidth: 1, borderColor: C.cizgi },
});

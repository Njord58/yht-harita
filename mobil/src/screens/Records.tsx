// Kaydedilmiş yolculuklar: paylaş, sil.
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { span } from '../core/format';
import { KEEP } from '../core/recording';
import { listRecordings, removeRecording, shareRecording, type Meta } from '../kayit';
import { C } from '../theme';
import { T } from '../ui';
import { serviceOf } from '../useTrip';

export function Records() {
  const [list, setList] = useState<Meta[]>([]), [asking, setAsking] = useState<string | null>(null), [error, setError] = useState(false);
  const load = useCallback(() => { listRecordings().then(setList, () => setError(true)); }, []);
  useEffect(load, [load]);
  if (error) return <T size={14} color={C.uyari} style={{ marginTop: 18 }}>Kayıtlar okunamadı. Gizli sekmede kayıt tutulamaz.</T>;
  if (!list.length) return null;
  return (
    <View style={{ marginTop: 24 }}>
      <T w="kalin" size={18}>Kayıtlı yolculuklar</T>
      <T size={14} color={C.soluk} style={{ marginTop: 2 }}>Son {KEEP} yolculuk saklanır, daha eskisi kendiliğinden silinir.</T>
      {list.map(m => (
        <View key={m.id} style={s.row}>
          <View style={{ flex: 1 }}>
            <T w="orta" size={16}>{serviceOf(m.service, m.back).ad}</T>
            <T size={14} color={C.soluk}>{new Date(m.start * 1000).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}, {span(m.end - m.start)}, {m.count} ölçüm</T>
          </View>
          {asking === m.id ? <>
            <Pressable accessibilityRole="button" onPress={() => setAsking(null)} style={s.act}><T w="orta" size={14} color={C.soluk}>Vazgeç</T></Pressable>
            <Pressable accessibilityRole="button" onPress={() => { removeRecording(m.id).then(load, () => setError(true)); setAsking(null); }} style={s.act}><T w="orta" size={14} color={C.uyari}>Kaydı sil</T></Pressable>
          </> : <>
            <Pressable accessibilityRole="button" onPress={() => { shareRecording(m.id).catch(() => setError(true)); }} style={s.act}><T w="orta" size={14} color={C.yht}>Paylaş</T></Pressable>
            <Pressable accessibilityRole="button" onPress={() => setAsking(m.id)} style={s.act}><T w="orta" size={14} color={C.soluk}>Sil</T></Pressable>
          </>}
        </View>
      ))}
    </View>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: C.cizgi, paddingVertical: 8, paddingHorizontal: 4 },
  act: { minHeight: 44, minWidth: 44, paddingHorizontal: 9, alignItems: 'center', justifyContent: 'center' },
});

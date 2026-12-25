import { useFonts } from 'expo-font';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { clock } from './core/format';
import { STATION } from './data/duraklar';
import { MapView, type MapHandle } from './map/MapView';
import { LINE_ROUTES } from './map/scene';
import { boundsOf, TURKEY, type Bounds } from './map/world';
import { About } from './screens/About';
import { Lines } from './screens/Lines';
import { Setup } from './screens/Setup';
import { Trip } from './screens/Trip';
import { C } from './theme';
import { T } from './ui';
import { interrupted, serviceOf, useTrip, type TripConfig } from './useTrip';

const TABS = ['Yolculuk', 'Harita', 'Hatlar', 'Hakkında'] as const;
type Tab = (typeof TABS)[number];
const TAB_H = 54;

export default function App() {
  const [ready] = useFonts({
    Barlow_500Medium: require('@expo-google-fonts/barlow/500Medium/Barlow_500Medium.ttf'),
    Barlow_600SemiBold: require('@expo-google-fonts/barlow/600SemiBold/Barlow_600SemiBold.ttf'),
    Barlow_700Bold: require('@expo-google-fonts/barlow/700Bold/Barlow_700Bold.ttf'),
  });
  if (!ready) return <View style={{ flex: 1, backgroundColor: C.deniz }} />;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.deniz }}>
      <SafeAreaProvider><StatusBar style="light" /><Main /></SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Yolculuk sürerken ekran kapanmaz. Tarayıcı izin vermezse sessizce geçilir. */
function KeepAwake() {
  useEffect(() => {
    let open = true;
    const wake = () => { if (open) activateKeepAwakeAsync('yolculuk').then(() => (open ? undefined : deactivateKeepAwake('yolculuk'))).catch(() => {}); };
    wake();
    // Tarayıcı, sayfadan çıkılınca ekran kilidini bırakır; geri dönünce yeniden istenir
    const sub = AppState.addEventListener('change', st => { if (st === 'active') wake(); });
    return () => { open = false; sub.remove(); Promise.resolve(deactivateKeepAwake('yolculuk')).catch(() => {}); };
  }, []);
  return null;
}

const routeBounds = (lines: string[]): Bounds => boundsOf(lines.flatMap(l => LINE_ROUTES[l].lon), lines.flatMap(l => LINE_ROUTES[l].lat));

function Main() {
  const inset = useSafeAreaInsets(), { height } = useWindowDimensions();
  const [tab, setTab] = useState<Tab>('Yolculuk'), [config, setConfig] = useState<TripConfig | null>(interrupted), [speed, setSpeed] = useState(10);
  const [follow, setFollow] = useState(true), [open, setOpen] = useState(false), [picked, setPicked] = useState<string | null>(null), [panel, setPanel] = useState(0), [note, setNote] = useState<string | null>(null);
  const map = useRef<MapHandle | null>(null);
  const setMap = useCallback((h: MapHandle) => { map.current = h; }, []);
  const reverse = useCallback(() => {
    setConfig(c => c && { ...c, back: !c.back, stops: [...c.stops].reverse(), resume: undefined });
    setNote('Tren ters yöne gidiyor, sefer yönü çevrildi.'); setTimeout(() => setNote(null), 6000);
  }, []);
  const { trip, layer, train, done, snap, error, ahead, recording } = useTrip(config, speed, reverse);
  const resumed = useRef(!!config);
  useEffect(() => {
    if (!resumed.current) return;
    setNote('Yolculuk kaldığı yerden sürüyor.');
    const a = setTimeout(() => map.current?.scaleTo(1 / 260), 400), b = setTimeout(() => setNote(null), 6000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  const onPan = useCallback(() => setFollow(false), []);

  const start = (c: TripConfig) => { setConfig(c); setSpeed(10); setOpen(false); setPicked(null); setFollow(true); setTimeout(() => map.current?.scaleTo(1 / 260), 60); };
  const end = () => { setConfig(null); setOpen(false); setTimeout(() => map.current?.fit(TURKEY), 60); };
  const showPanel = tab === 'Yolculuk', bottom = showPanel ? panel : 0;
  const mode = snap?.off ? 'GPS, seçilen hattın dışında' : snap && config && snap.mode !== 'bekliyor' ? (snap.mode === 'gps' ? 'GPS' : snap.tunnel ? 'Tahmini, tünel' : `Tahmini, ${Math.round(snap.silent)} sn GPS yok`) : null;
  const eta = picked && snap && trip ? snap.etas.find(e => trip.stops[e.stop].id === picked) : null;

  return (
    <View style={{ flex: 1 }}>
      {/* Telefonda GPS yolculuğu arka planda da sürer, ekranın açık kalması gerekmez */}
      {config && (Platform.OS === 'web' || config.source === 'sahte') && <KeepAwake />}
      <View style={{ flex: 1, overflow: 'hidden' }}>
        <MapView train={train} done={done} trip={layer} follow={follow && !!config} onPan={onPan} onStation={setPicked} selected={picked} bottom={bottom} handle={setMap} />

        <View pointerEvents="box-none" style={[s.top, { top: inset.top + 12 }]}>
          {mode && <View style={s.chip}><View style={[s.led, { backgroundColor: snap!.mode === 'gps' && !snap!.off ? C.yht : C.sefer }]} /><T w="orta" size={14}>{mode}</T></View>}
          {config?.source === 'sahte' && <View style={s.chip}><T w="orta" size={14} color={C.soluk}>Sahte tren, {speed} kat hızlı</T></View>}
          {recording !== 'yok' && <View style={s.chip}><T w="orta" size={14} color={recording === 'hata' ? C.uyari : C.soluk}>{recording === 'hata' ? 'Kayıt tutulamıyor' : 'Kaydediliyor'}</T></View>}
          {picked && <View style={s.chip}><T w="orta" size={14}>{STATION[picked].ad}{eta ? (eta.here ? ', tren burada' : `, varış ${clock(eta.t)}`) : ''}</T></View>}
          {note && <View style={s.chip}><T w="orta" size={14} color={C.uyari}>{note}</T></View>}
        </View>
        {config && !follow && (
          <Pressable accessibilityRole="button" onPress={() => { setFollow(true); }} style={[s.chip, s.follow, { bottom: bottom + 14 }]}><T w="orta" size={14} color={C.sefer}>Treni izle</T></Pressable>
        )}
        <View style={[s.zoom, { bottom: bottom + 14 }]}>
          {([['+', 2, 'Yakınlaştır'], ['−', 0.5, 'Uzaklaştır']] as const).map(([t, f, l]) => (
            <Pressable key={t} accessibilityRole="button" accessibilityLabel={l} onPress={() => map.current?.zoom(f)} style={s.zoomBtn}><T w="orta" size={20}>{t}</T></Pressable>
          ))}
        </View>

        {showPanel && (
          <View style={[s.panel, { maxHeight: height * (config ? 0.62 : 0.56) }]} onLayout={e => setPanel(e.nativeEvent.layout.height)}>
            {config && trip
              ? <Trip snap={snap} stops={trip.stops} error={error} ahead={snap ? ahead(snap.s) : null} open={open} onToggle={() => setOpen(!open)} onEnd={end} onSwitch={m => start({ service: m.service, back: m.back, train: config.train, stops: serviceOf(m.service, m.back).stops, source: 'gps', seed: 0 })} sim={config.source === 'sahte'} speed={speed} onSpeed={setSpeed} />
              : <Setup onStart={start} onPreview={id => map.current?.fit(routeBounds(serviceOf(id, false).segments.map(q => q.line)))} />}
          </View>
        )}
        {(tab === 'Hatlar' || tab === 'Hakkında') && (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: C.panel, paddingTop: inset.top }]}>
            <View style={s.page}>{tab === 'Hatlar' ? <Lines onShow={id => { setTab('Harita'); setFollow(false); setTimeout(() => map.current?.fit(routeBounds([id])), 60); }} /> : <About />}</View>
          </View>
        )}
      </View>
      <View style={[s.tabs, { paddingBottom: inset.bottom }]} accessibilityRole="tablist">
        {TABS.map(t => (
          <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} onPress={() => setTab(t)} style={s.tab}>
            <View style={[s.bar, tab === t && { backgroundColor: C.sefer }]} />
            <T w="orta" size={14} color={tab === t ? C.yazi : C.soluk}>{t}</T>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  top: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.panel, borderWidth: 1, borderColor: C.cizgi, borderRadius: 8, paddingHorizontal: 12, minHeight: 36 },
  led: { width: 9, height: 9, borderRadius: 5 },
  follow: { position: 'absolute', left: 12, minHeight: 44 },
  zoom: { position: 'absolute', right: 12, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: C.cizgi, backgroundColor: C.panel },
  zoomBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  panel: { position: 'absolute', bottom: 0, width: '100%', maxWidth: 560, alignSelf: 'center', backgroundColor: C.panel, borderTopLeftRadius: 16, borderTopRightRadius: 16, borderWidth: 1, borderBottomWidth: 0, borderColor: C.cizgi },
  page: { flex: 1, width: '100%', maxWidth: 620, alignSelf: 'center' },
  tabs: { flexDirection: 'row', backgroundColor: C.panel, borderTopWidth: 1, borderColor: C.cizgi },
  tab: { flex: 1, height: TAB_H, alignItems: 'center', justifyContent: 'center' },
  bar: { position: 'absolute', top: 0, height: 3, width: 34, borderRadius: 2 },
});

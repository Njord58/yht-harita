// Kilit ekranındaki sessiz bildirim: sıradaki durak ve varış saati. Hep aynı bildirim yenilenir.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const ID = 'siradaki-durak', KANAL = 'yolculuk';
let ready: Promise<boolean> | null = null;

/** İzin ister. İzin verilmezse yolculuk yine sürer, yalnız bu bildirim çıkmaz. */
export const prepareNotice = (): Promise<boolean> => ready ??= (async () => {
  Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(KANAL, { name: 'Yolculuk', importance: Notifications.AndroidImportance.LOW, lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC });
  const ok = (await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: false, allowBadge: false } })).granted;
  if (!ok) ready = null; // sonra ayarlardan açılırsa yeniden denensin
  return ok;
})().catch(() => { ready = null; return false; });

export async function showNotice(title: string, body: string): Promise<void> {
  if (!(await prepareNotice())) return;
  await Notifications.scheduleNotificationAsync({ identifier: ID, content: { title, body, sticky: true, autoDismiss: false, sound: false, interruptionLevel: 'passive' }, trigger: Platform.OS === 'android' ? { channelId: KANAL } : null }).catch(() => {});
}
export async function clearNotice(): Promise<void> { await Notifications.dismissNotificationAsync(ID).catch(() => {}); }

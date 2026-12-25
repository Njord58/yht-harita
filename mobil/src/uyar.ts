// İniş uyarısı (telefon): ses ve titreşimli ayrı bir bildirim. Ekran kapalıyken de gelir.
import * as N from 'expo-notifications';
import { Platform } from 'react-native';

const KANAL = 'inis';
N.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });

/** Yolculuk başlarken çağrılır. */
export function prepareWarning(): void {
  if (Platform.OS === 'android') N.setNotificationChannelAsync(KANAL, { name: 'İniş uyarısı', importance: N.AndroidImportance.HIGH, vibrationPattern: [0, 600, 300, 600, 300, 600], lockscreenVisibility: N.AndroidNotificationVisibility.PUBLIC }).catch(() => {});
}
export function warn(title: string, body: string): void {
  N.scheduleNotificationAsync({ content: { title, body, vibrate: [0, 600, 300, 600, 300, 600] }, trigger: Platform.OS === 'android' ? { channelId: KANAL } : null }).catch(() => {});
}

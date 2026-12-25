import { ScrollView } from 'react-native';
import { C } from '../theme';
import { T } from '../ui';

const P = ({ h, children }: { h: string; children: string }) => <>
  <T w="orta" size={17} style={{ marginTop: 20 }}>{h}</T>
  <T color={C.soluk} style={{ marginTop: 4, maxWidth: 560 }}>{children}</T>
</>;

export const About = () => (
  <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 30 }}>
    <T w="kalin" size={22}>Hakkında</T>
    <P h="Varış saati nasıl bulunuyor?">Hattın her 25 metresi için trenin çıkabileceği hız hesaplanır: hat sınırı, kurplar, yokuş ve inişler, geçici kısıtlar, trenin hızlanması ve fren mesafesi. Buna duraklardaki bekleme eklenir. Yolculuk sırasında trenin gerçek temposuna göre düzeltilir.</P>
    <P h="GPS kesilince">Tünelde konum alınamaz. O sırada tren hız hesabına göre ilerletilir ve ekranda “Tahmini” yazar. Haritadaki açık renkli şerit, trenin bulunabileceği yeri gösterir.</P>
    <P h="Neler kesin değil?">Hat hız sınırları ve durak bekleme süreleri resmî tablodan alınmadı. Yayımlanmış sefer saatlerine göre ayarlandı. Bu uygulama TCDD’ye ait değildir; biletindeki saat esastır.</P>
    <P h="Konumun">Konum yalnız telefonda kullanılır, hiçbir yere gönderilmez. GPS ile yapılan yolculuk telefonda kaydedilir; kayıt yalnız sen paylaşırsan dışarı çıkar. Harita internetsiz çalışır.</P>
    <P h="İniş uyarısı">İneceğin durağa 10 dakika kala telefonda sesli bildirim gelir. Tarayıcıda bip sesi çalar; bunun için sayfa açık ve telefonun sesi açık olmalı.</P>
    <P h="Harita">Hatlar uydu görüntüsünden elle çizildi. Yapımı süren hatların güzergâhı yaklaşıktır. Contains modified Copernicus Sentinel data 2026. Eğimler: produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. Kıyı, il ve şehirler Natural Earth, ilçe adları Wikidata. Tren fotoğrafları Wikimedia Commons; çekenin adı ve lisansı her fotoğrafın altında yazar.</P>
  </ScrollView>
);

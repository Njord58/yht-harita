// Duraklar: hangi hattın kaçıncı metresi. Yerler kendi çizimimiz üstünde, uydu görüntüsündeki peron ve
// gar binasından okundu; bağımsız bir haritayla yalnız karşılaştırıldı (docs/notlar/04-durak-yerleri.md). tahmini: görüntüde bina seçilemedi, yer yaklaşık.
export type Station = { id: string; ad: string; line: string; m: number; /** 1 büyük gar, 2 ara durak */ onem: 1 | 2; dwell: number; tahmini?: true };

const S = (id: string, ad: string, line: string, m: number, onem: 1 | 2, dwell: number, tahmini?: true): Station => ({ id, ad, line, m, onem, dwell, tahmini });

export const STATIONS: Station[] = [
  S('halkali', 'Halkalı', 'pendik-halkali', 55428, 1, 120),
  S('bakirkoy', 'Bakırköy', 'pendik-halkali', 40480, 2, 60),
  S('sogutlucesme', 'Söğütlüçeşme', 'pendik-halkali', 22400, 1, 120, true),
  S('bostanci', 'Bostancı', 'pendik-halkali', 15200, 2, 60),
  S('pendik', 'Pendik', 'arifiye-pendik', 105700, 1, 90),
  S('gebze', 'Gebze', 'arifiye-pendik', 86450, 2, 60),
  S('izmit', 'İzmit', 'arifiye-pendik', 39920, 1, 60),
  S('arifiye', 'Arifiye', 'arifiye-pendik', 0, 2, 60),
  S('bilecik', 'Bilecik', 'bilecik-arifiye', 50, 2, 60),
  S('bozuyuk', 'Bozüyük', 'eskisehir-bilecik', 42450, 2, 60),
  S('eskisehir', 'Eskişehir', 'eskisehir-ankara', 30, 1, 120),
  S('polatli', 'Polatlı', 'eskisehir-ankara', 161000, 2, 60),
  S('eryaman', 'Eryaman', 'eskisehir-ankara', 225400, 2, 60),
  S('ankara', 'Ankara', 'eskisehir-ankara', 245355, 1, 300),
  S('selcuklu', 'Selçuklu', 'polatli-konya', 208250, 2, 60),
  S('konya', 'Konya', 'polatli-konya', 212547, 1, 180),
  S('karaman', 'Karaman', 'konya-karaman', 101810, 1, 120),
  S('elmadag', 'Elmadağ', 'ankara-akdagmadeni', 35020, 2, 60),
  S('kirikkale', 'Kırıkkale', 'ankara-akdagmadeni', 75440, 1, 60),
  S('yerkoy', 'Yerköy', 'ankara-akdagmadeni', 168550, 2, 60),
  S('yozgat', 'Yozgat', 'ankara-akdagmadeni', 203750, 1, 60),
  S('sorgun', 'Sorgun', 'ankara-akdagmadeni', 232530, 2, 60),
  S('akdagmadeni', 'Akdağmadeni', 'ankara-akdagmadeni', 298150, 2, 60),
  S('yildizeli', 'Yıldızeli', 'akdagmadeni-sivas', 46250, 2, 60),
  S('sivas', 'Sivas', 'akdagmadeni-sivas', 92047, 1, 120),
  S('cerkezkoy', 'Çerkezköy', 'cerkezkoy-kapikule', 20, 1, 60),
  S('buyukkaristiran', 'Büyükkarıştıran', 'cerkezkoy-kapikule', 38000, 2, 60),
  S('luleburgaz', 'Lüleburgaz', 'cerkezkoy-kapikule', 57850, 2, 60),
  S('babaeski', 'Babaeski', 'cerkezkoy-kapikule', 79000, 2, 60),
  S('edirne', 'Edirne', 'cerkezkoy-kapikule', 132050, 1, 60),
  S('kapikule', 'Kapıkule', 'cerkezkoy-kapikule', 151900, 2, 60),
];
export const STATION: Record<string, Station> = Object.fromEntries(STATIONS.map(s => [s.id, s]));

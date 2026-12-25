// Tren tanıma kartının metni ve fotoğrafları. Fotoğraflar Wikimedia Commons'tan, küçültüldü; kaynağı her birinin altında yazar.
// Numaranın yeri fotoğraflardan okundu, vagon sayısı ve hız trenler.ts ile aynı.
export type Photo = { src: number; /** en / boy */ oran: number; ad: string; kim: string; lisans: string; sayfa: string };
export type Look = { ipucu: string[]; dis: Photo[]; ic: Photo[]; not?: string };

const D = 'https://commons.wikimedia.org/wiki/File:', BY = 'CC BY 4.0', SA = 'CC BY-SA 4.0';

export const FIND: { metin: string[]; foto: Photo[] } = {
  metin: [
    'Binmeden bak: numara trenin dışında, en öndeki ve en arkadaki vagonun yanında, makinist bölümündeki Türk bayrağının dibinde yazar.',
    'HT 80 ile başlıyorsa Siemens, HT 65 ile başlıyorsa CAF. Bindikten sonra aşağıdaki iç fotoğraflarla karşılaştır.',
  ],
  foto: [
    { src: require('../../assets/tren/ht80-numara.jpg'), oran: 4 / 3, ad: 'Siemens trende numara bayrağın solunda', kim: 'Kayra', lisans: BY, sayfa: `${D}HT80000_tren_kodu_2025.jpg` },
    { src: require('../../assets/tren/ikisi.jpg'), oran: 1080 / 960, ad: 'Solda CAF, sağda Siemens. CAF’ta numara küçük, bayrağın altında', kim: 'Ail Subway', lisans: SA, sayfa: `${D}CAF_Siemens.jpg` },
  ],
};

export const LOOKS: Record<string, Look> = {
  ht80000: {
    ipucu: ['Burnu uzun ve sivri, boyası beyaz, turkuaz ve gri.', '8 vagon. Vagon numaran 7 ya da 8 ise büyük olasılıkla bu tren.', 'Bir vagonunda 4 koltuklu kapalı localar var.'],
    dis: [{ src: require('../../assets/tren/ht80-dis.jpg'), oran: 4 / 3, ad: 'Ankara YHT Garı, 2025', kim: 'Kayra', lisans: BY, sayfa: `${D}HT80113_treni_Ankara_Y%C3%BCksek_H%C4%B1zl%C4%B1_Tren_Gar%C4%B1%E2%80%98nda_2025.jpg` }],
    ic: [
      { src: require('../../assets/tren/ht80-ekonomi.jpg'), oran: 4 / 3, ad: 'Ekonomi, 2025', kim: 'Kayra', lisans: BY, sayfa: `${D}HT80000_i%C3%A7i_(ekonomi)_2025.jpg` },
      { src: require('../../assets/tren/ht80-business.jpg'), oran: 3 / 2, ad: 'Business, 2016', kim: 'ubahnverleih', lisans: 'CC0', sayfa: `${D}InnoTrans_2016_-_TCDD_HT_80000_-_Siemens_Velaro_TR_(12).jpg` },
      { src: require('../../assets/tren/ht80-loca.jpg'), oran: 3 / 2, ad: 'Loca, 2016', kim: 'ubahnverleih', lisans: 'CC0', sayfa: `${D}InnoTrans_2016_-_TCDD_HT_80000_-_Siemens_Velaro_TR_(19).jpg` },
    ],
  },
  ht65000: {
    ipucu: ['Burnu kısa ve dik, boyası beyaz, önünde kırmızı ve lacivert şerit.', '6 vagon.', 'Farların arasında siyah zeminde YHT yazar.'],
    dis: [{ src: require('../../assets/tren/ht65-dis.jpg'), oran: 4 / 3, ad: 'Edirne Garı, 2026', kim: 'Krnzysf', lisans: BY, sayfa: `${D}Edirne_YHT.jpg` }],
    ic: [{ src: require('../../assets/tren/ht65-business.jpg'), oran: 4 / 3, ad: 'Business, 2014', kim: 'Ex13', lisans: SA, sayfa: `${D}YHT_Business_class.JPG` }],
    not: 'Ekonomi bölümünün serbestçe kullanılabilen bir fotoğrafı bulunamadı.',
  },
};

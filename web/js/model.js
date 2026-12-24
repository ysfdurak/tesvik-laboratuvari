// Teşvik Laboratuvarı · model tanımları: çalışan tipleri, ortam, kural blokları.
// Dönem bir aydır. Ölçü birimi "satır" (toplama satırı); başka işte adet, çağrı, sipariş diye okunabilir.
// Her varsayılanın gerekçesi yanında yazılı; arayüz ve veri sözlüğü bu tabloları gösterir.

export const SURUM = '0.1.4';

// Aylık brüt asgari ücret (₺). Kaynak: Çalışma ve Sosyal Güvenlik Bakanlığı "Asgari Ücret 2026" ve "Asgari Ücret 2027" cetvelleri
// (24 Aralık 2026'da bakıldı). Yalnız taban ücret alanının altındaki notta gösterilir, hesaba girmez.
export const ASGARI_BRUT = { 2026: 33030, 2027: 42966 };

// Özen düzeyi: 0 özensiz (hızlı ama hatalı), 1 normal, 2 özenli. Hız ve hata çarpanları.
export const OZEN = [
  { hiz: 1.10, hata: 1.8 },
  { hiz: 1.00, hata: 1.0 },
  { hiz: 0.92, hata: 0.6 },
];
export const KOLAY_SECIM_GUCU = 0.6;   // en saldırgan seçici zor işlerin en çok %60'ından kaçabilir (havuzda zor iş de kalır)
export const YARDIM_VERIM = 0.9;       // yardım saatinde üretilen iş, yardım edenin hızının %90'ı (ekibe sayılır)
export const ADIMLAR = {
  efor: 0.025,                         // efor ızgarası: eMin..eMax, 0,025 adım
  yardim: [0, 4, 8, 12],               // ayda yardım saati
  secim: [0, 0.5, 1],                  // kolay iş seçme yoğunluğu
  gizle: [0, 0.5, 1],                  // hataların gizlenen payı
};

export const ORTAM = {
  saat: 180,          // ayda çalışma saati (45 saat × 4 hafta)
  zorPay: 0.3,        // satırların %30'u zor (ağır, uzak, üst raf)
  zorKat: 1.8,        // zor satır kolay satırın 1,8 katı sürer
  isSecimi: true,     // işler havuzdan mı alınıyor? false: sistem sırayla atar, kolay iş seçilemez
  kaydirma: false,    // iş bir sonraki aya kaydırılabiliyor mu (satır kapatmayı geciktirmek gibi)
  dalga: 0.06,        // kişinin aylık çıktısındaki rastgele dalgalanma (standart sapma, oran)
  akilcilik: 0.85,    // 1: herkes tam en iyi tepkiyi verir; düşükse alışkanlıktan zor ayrılır
  iskonto: 0.9,       // hedef yükseltmede gelecek ayın bugünkü ağırlığı
  maliyetKat: 1,      // işverene maliyet = brüt ücret × bu katsayı (SGK ve işsizlik işveren payı); 1: yalnız brüt. Kullanıcı doldurur
  eMin: 0.7, eMax: 1.3, // efor sınırları: kişi ortalamasının en çok %30 altı/üstü (tempo tavanı)
};
export const ORTAM_ARALIK = {
  saat: [40, 260], zorPay: [0, 0.9], zorKat: [1, 4], dalga: [0, 0.3], akilcilik: [0.2, 1], iskonto: [0, 0.99], maliyetKat: [1, 3], eMin: [0.5, 1], eMax: [1, 1.6],
};

// Çalışan tipleri. v: normal eforda kolay satır/saat; k: normal özende binde hata;
// eta: teşvike duyarlılık (efor maliyetinin tersi); e0: alışkanlık eforu; q0: alışkanlık özeni;
// tau: özen alışkanlığından ayrılma maliyeti; zeta: kolay iş kapmanın vicdani maliyeti;
// h0: alışkanlık yardım saati; chi: yardım alışkanlığından ayrılma maliyeti; dur: dürüstlük
// (hata gizleme ve iş kaydırma maliyeti); recip: karşılıklılık (ekip priminde ekibin temposuna uyma);
// risk: belirsizlikten kaçınma.
export const TIPLER = {
  hizli:    { v: 100, k: 3.0, eta: 1.3, e0: 1.00, q0: 1, tau: 0.6, zeta: 0.3, h0: 4, chi: 0.8, dur: 0.5, recip: 0.3, risk: 0.3 },
  titiz:    { v: 78,  k: 1.5, eta: 0.8, e0: 1.00, q0: 2, tau: 2.0, zeta: 1.2, h0: 8, chi: 1.5, dur: 1.0, recip: 0.6, risk: 0.5 },
  ortalama: { v: 85,  k: 3.5, eta: 1.0, e0: 1.00, q0: 1, tau: 1.0, zeta: 0.6, h0: 4, chi: 1.0, dur: 0.7, recip: 0.5, risk: 0.5 },
  bedavaci: { v: 84,  k: 4.5, eta: 0.7, e0: 0.90, q0: 1, tau: 0.6, zeta: 0.2, h0: 0, chi: 0.6, dur: 0.3, recip: 0.1, risk: 0.4 },
  yeni:     { v: 62,  k: 6.0, eta: 1.0, e0: 1.00, q0: 1, tau: 1.0, zeta: 0.7, h0: 0, chi: 1.0, dur: 0.7, recip: 0.5, risk: 0.7 },
};
export const TIP_SIRA = ['hizli', 'titiz', 'ortalama', 'bedavaci', 'yeni'];
export const PARAM_ARALIK = {
  v: [5, 1000], k: [0, 100], eta: [0.1, 3], e0: [0.6, 1.3], q0: [0, 2], tau: [0, 5], zeta: [0, 5], h0: [0, 12], chi: [0, 5], dur: [0, 2], recip: [0, 1], risk: [0, 2],
};

// Kural blokları. Her parametre: [en az, en çok, varsayılan]. olcu: 'ham' (satır) | 'zorluk' (zor satır zorKat sayılır).
export const BLOKLAR = {
  adet:     { p: { oran: [0, 1000, 0.3], esik: [0, 1e7, 10000] }, olcu: true, tek: false },
  esik:     { p: { esik: [0, 1e7, 13500], tutar: [0, 1e6, 3000] }, olcu: true, tek: false },
  kademe:   { p: {}, basamak: true, olcu: true, tek: false },
  ekip:     { p: { oran: [0, 1000, 0.3], esik: [0, 1e7, 10000] }, paylasim: ['esit', 'katki'], olcu: true, tek: true },
  siralama: { p: { pay: [0.01, 0.9, 0.2], tutar: [0, 1e6, 5000] }, olcu: true, tek: true },
  kalite:   { p: { sinir: [0, 1000, 6] }, etki: ['tum', 'yarim'], tek: true },
  hata:     { p: { tutar: [0, 1e5, 60] }, kaynak: ['prim', 'ucret'], tek: true },
  tavan:    { p: { tutar: [0, 1e7, 4000] }, tek: true },
  hedef:    { p: { oran: [0, 1, 0.5] }, tek: true },
  denetim:  { p: { oran: [0, 1, 0.1], carpan: [1, 10, 2] }, tek: true },
};
export const BLOK_SIRA = ['adet', 'esik', 'kademe', 'ekip', 'siralama', 'kalite', 'hata', 'tavan', 'hedef', 'denetim'];
export const SINIR = { kisi: 200, blok: 12, basamak: 8, kural: 4, gerceklesme: 50 };

// Kurgusal adlar (ekipte gerçek kişi yok).
export const ADLAR = ['Ali', 'Ayşe', 'Mehmet', 'Fatma', 'Mustafa', 'Zeynep', 'Hasan', 'Elif', 'Hüseyin', 'Emine', 'İbrahim', 'Hatice', 'Murat', 'Merve', 'Ömer', 'Esra', 'Yusuf', 'Kübra', 'Emre', 'Büşra',
  'Burak', 'Derya', 'Serkan', 'Gamze', 'Kemal', 'Sevgi', 'Okan', 'Yasemin', 'Tolga', 'Özlem', 'Cem', 'Pınar', 'Volkan', 'Aslı', 'Kaan', 'Dilek', 'Onur', 'Gül', 'Erkan', 'Selin',
  'Barış', 'Tuğba', 'Selim', 'Ebru', 'Uğur', 'Nur', 'Can', 'İrem', 'Berk', 'Melek', 'Hakan', 'Sibel', 'Levent', 'Hande', 'Taner', 'Seda', 'Sinan', 'Burcu', 'Erdem', 'Ceren'];
// İngilizce arayüzde örnek ekip İngilizce adlarla kurulur (Türkçe listeyle aynı sıra ve sayı).
export const ADLAR_EN = ['Chris', 'Sarah', 'Matt', 'Holly', 'Martin', 'Rachel', 'Peter', 'Sophie', 'Luke', 'Emily', 'Adam', 'Grace', 'Daniel', 'Leah', 'Shane', 'Rosie', 'Toby', 'Tessa', 'Ben', 'Beth',
  'Tyler', 'Ellie', 'Liam', 'Abby', 'Steve', 'Emma', 'Rob', 'Jasmine', 'James', 'Amber', 'Jake', 'Hannah', 'Marcus', 'Faith', 'Owen', 'Gail', 'Kevin', 'Ruth', 'Simon', 'Amy',
  'Oscar', 'Megan', 'Scott', 'Olivia', 'Neil', 'Nora', 'Nathan', 'Kate', 'Lucas', 'Iris', 'Ethan', 'Jess', 'Paul', 'Claire', 'Wade', 'Fiona', 'Jack', 'Lily', 'Colin', 'Zoe'];

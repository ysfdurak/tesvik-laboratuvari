// Teşvik Laboratuvarı · hazır kurallar (başlangıç için). Ay: 180 saat; ortalama toplayıcı normal tempoda ~85 kolay satır/saat;
// satırların %30'u zor olduğundan ayda ~12.300 satır (iş içeriği ~15.300 kolay satır eşdeğeri). Taban 30.000 ₺ varsayılan; kullanıcı kendi tabanını yazar.
export const SABLONLAR = {
  sabit:    { ad: { tr: 'Primsiz (sabit ücret)', en: 'No bonus (fixed pay)' }, bloklar: [] },
  adet:     { ad: { tr: 'Satır başı prim', en: 'Per-line bonus' }, bloklar: [{ tur: 'adet', oran: 0.3, esik: 10000, olcu: 'ham' }] },
  esik:     { ad: { tr: 'Eşik primi', en: 'Threshold bonus' }, bloklar: [{ tur: 'esik', esik: 13500, tutar: 3000, olcu: 'ham' }] },
  ekip:     { ad: { tr: 'Ekip primi', en: 'Team bonus' }, bloklar: [{ tur: 'ekip', oran: 0.3, esik: 10000, paylasim: 'esit', olcu: 'ham' }] },
  siralama: { ad: { tr: 'Ayın en iyileri', en: 'Top performers' }, bloklar: [{ tur: 'siralama', pay: 0.2, tutar: 5000, olcu: 'ham' }] },
  hedefli:  { ad: { tr: 'Yükselen hedefli prim', en: 'Ratcheting target' }, bloklar: [{ tur: 'adet', oran: 0.3, esik: 10000, olcu: 'ham' }, { tur: 'hedef', oran: 0.5 }] },
  cezali:   { ad: { tr: 'Hata kesintili prim', en: 'Bonus with error deduction' }, bloklar: [{ tur: 'adet', oran: 0.3, esik: 10000, olcu: 'ham' }, { tur: 'hata', tutar: 60, kaynak: 'ucret' }, { tur: 'denetim', oran: 0.1, carpan: 2 }] },
  dengeli:  { ad: { tr: 'Dengeli kural', en: 'Balanced rule' }, bloklar: [
    { tur: 'adet', oran: 0.22, esik: 12000, olcu: 'zorluk' },
    { tur: 'ekip', oran: 0.05, esik: 12000, paylasim: 'esit', olcu: 'zorluk' },
    { tur: 'kalite', sinir: 6, etki: 'yarim' },
    { tur: 'tavan', tutar: 4000 },
    { tur: 'denetim', oran: 0.1, carpan: 2 }] },
};
export const SABLON_SIRA = ['adet', 'esik', 'ekip', 'siralama', 'hedefli', 'cezali', 'dengeli', 'sabit'];
export function sablon(ad, dil = 'tr', taban = 30000) {
  const s = SABLONLAR[ad] || SABLONLAR.adet;
  return { ad: s.ad[dil] || s.ad.tr, taban, bloklar: JSON.parse(JSON.stringify(s.bloklar)) };
}

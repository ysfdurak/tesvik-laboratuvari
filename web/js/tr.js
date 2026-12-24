// Türkçe ekler: sayı ve adlardan sonra gelen ek, sayının okunuşunun son sözcüğüne göre seçilir
// (%40'ı = kırkı, %50'si = ellisi, %3'ü = üçü). Ünlü uyumu son ünlüye göre: a/ı → ı, e/i → i, o/u → u, ö/ü → ü.
const BIRLER = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const ONLAR = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];

// Sayının okunuşundaki son sözcük
export function sonSozcuk(metin) {
  const s = String(metin).replace(/[%\s₺]/g, '');
  const [tam, ond] = s.split(/[,]/);
  const sayi = ond && /[1-9]/.test(ond) ? parseInt(ond.replace(/0+$/, ''), 10) : parseInt((tam || '0').replace(/\./g, ''), 10);
  if (!Number.isFinite(sayi) || sayi === 0) return 'sıfır';
  if (sayi % 10) return BIRLER[sayi % 10];
  if (Math.floor(sayi / 10) % 10) return ONLAR[Math.floor(sayi / 10) % 10];
  if (Math.floor(sayi / 100) % 10) return 'yüz';
  if (Math.floor(sayi / 1000) % 1000) return 'bin';
  if (Math.floor(sayi / 1e6) % 1000) return 'milyon';
  return 'milyar';
}
const UNLU = 'aeıioöuüAEIİOÖUÜ';
function uyum(sozcuk) {
  for (let i = sozcuk.length - 1; i >= 0; i--) {
    const c = sozcuk[i].toLocaleLowerCase('tr');
    if ('aı'.includes(c)) return 'ı'; if ('ei'.includes(c)) return 'i'; if ('ou'.includes(c)) return 'u'; if ('öü'.includes(c)) return 'ü';
  }
  return 'i';
}
const unluyleBiter = s => UNLU.includes(s[s.length - 1]);
const genis = v => ({ ı: 'a', u: 'a', i: 'e', ü: 'e' })[v];

// sozcuk: ekin uyacağı okunuş (sayılar için sonSozcuk, adlar için adın kendisi)
export const ekler = {
  iyelik: w => (unluyleBiter(w) ? 's' : '') + uyum(w),                 // %40'ı, %50'si
  belirtme: w => (unluyleBiter(w) ? 'y' : '') + uyum(w),               // 6'yı, 8'i
  ilgi: w => (unluyleBiter(w) ? 'n' : '') + uyum(w) + 'n',             // Mustafa'nın, Mehmet'in, %15'in
  yonelme: w => (unluyleBiter(w) ? 'y' : '') + genis(uyum(w)),            // Emre'ye, Mehmet'e, Yusuf'a
  bulunma: w => ('fstkçşhp'.includes(w[w.length - 1]) ? 't' : 'd') + genis(uyum(w)),   // 2026'da, 2027'de, 2030'da, 2025'te
  iyelikYonelme: w => (unluyleBiter(w) ? 's' : '') + uyum(w) + 'n' + genis(uyum(w)), // %20'sine, %30'una
};
// "x" + kesme + ek. Sayılar için okunuşa göre, metin için kendisine göre.
export function ek(x, tur) {
  const s = String(x), w = /\d/.test(s) ? sonSozcuk(s) : s;
  return s + "'" + ekler[tur](w);
}

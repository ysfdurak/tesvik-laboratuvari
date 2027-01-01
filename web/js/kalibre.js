// Teşvik Laboratuvarı · dökümden kalibrasyon: kişi, dönem, satır, hata, saat (ve isteğe bağlı zor iş payı)
// sütunlarından kişi başına hız (v) ve hata oranı (k) çıkarılır. Model, BUGÜNKÜ kurala göre bugünkü
// davranışı tutturacak biçimde sabit nokta yinelemesiyle ayarlanır. Davranış eğilimleri (teşvike duyarlılık,
// dürüstlük, yardım) veriden çıkmaz: tip varsayılanı olarak kalır ve öyle işaretlenir.
import { TIPLER, OZEN } from './model.js';
import { kisiDuzelt, ortamDuzelt } from './ekip.js';
import { kuralDuzelt } from './kural.js';
import { denge } from './denge.js';
import { alanSayisiDenetle, sayiCoz, veriSatiriMi, IceAktarmaHatasi, sutunuCoz } from './ice-aktarma.js';

const sade = s => String(s == null ? '' : s).toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[^a-z0-9]/g, '');
const ADLAR = {
  kisi: ['kisi', 'personel', 'calisan', 'adsoyad', 'ad', 'isim', 'sicil', 'sicilno', 'toplayici', 'person', 'name', 'employee', 'worker', 'kullanici', 'user'],
  donem: ['hafta', 'ay', 'donem', 'tarih', 'gun', 'week', 'month', 'period', 'date', 'day'],
  satir: ['satir', 'satirsayisi', 'adet', 'miktar', 'toplanan', 'toplanansatir', 'cikti', 'lines', 'units', 'qty', 'quantity', 'output', 'picks'],
  hata: ['hata', 'hatasayisi', 'yanlis', 'error', 'errors', 'mistakes'],
  saat: ['saat', 'calismasaati', 'calisilansaat', 'sure', 'hours', 'hour', 'workhours', 'dakika', 'calismadakikasi', 'minutes', 'workminutes'],
  zor: ['zor', 'zorpay', 'zorsatir', 'zorsatirsayisi', 'zororan', 'hard', 'hardshare', 'hardlines'],
};
/**
 * Eksi yazımları (ortak kural K3 eki): "250-", "−250" (U+2212), bitişik "–250", "(250)", "(-250)", "1.250,50- TL" → "-250" ailesi.
 * Hücrenin tamamı sayı değilse ("10-20", "250-A", "0212-250", "-250-") olduğu gibi döner.
 */
const PARA = '(?:₺|TL|TRY|\\$|€|USD|EUR)', EKSI = '(?:[-\\u2010\\u2011\\u2212\\ufe63\\uff0d]|[\\u2012\\u2013](?=\\S))', SONEKSI = '(?:\\s*[-\\u2010\\u2011\\u2212\\ufe63\\uff0d]|(?<!\\s)[\\u2012\\u2013])';
const EKSILI = new RegExp(`^(\\()?\\s*${PARA}?\\s*(${EKSI})?\\s*${PARA}?\\s*(\\d[\\d.,]*(?:e[-+]?\\d+)?|[.,]\\d+)\\s*${PARA}?(${SONEKSI})?\\s*${PARA}?\\s*(\\))?$`, 'i');
/** Boş yerine tek başına yazılan tire ("-", "₺ -"): boş hücre sayılır, uyarı yazılmaz. */
const TEK_TIRE = new RegExp(`^\\s*${PARA}?\\s*[-\\u2010-\\u2015\\u2212]\\s*${PARA}?\\s*$`, 'i');
export function eksiDuzle(v) {
  if (typeof v !== 'string') return v;
  const m = EKSILI.exec(v.trim()); if (!m) return v;
  const [, ac, bas, sayi, son, kapa] = m;
  return !ac !== !kapa || (son && (bas || ac)) || !(ac || bas || son) ? v : '-' + sayi;
}
/**
 * Bir sayı sütunu, ortak çözücüyle (ice-aktarma.js): tek okunuşlu yazım olduğu gibi okunur ("1,234,567", "1.234,5", "2,5");
 * aynı sütundaki tek okunuşlu hücre belirsiz olanı çözer ("2,5" yanında "1,125" = 1,125). Geriye kalan iki anlamlı hücre
 * (tek ayraç + üç hane: "12,500", "12.500") seçilen yazımla okunur ve SAYILIR: çağıran bunu kullanıcıya söyler (ortak kural K3).
 * yazim: 'tr' (12.500 = on iki bin beş yüz) ya da 'en' (12,500 = on iki bin beş yüz).
 */
function sutunOku(hucreler, yazim) {
  let adet = 0, ornek = null, okunamayan = 0, okunamayanOrnek = null;
  const ilk = {};
  const degerler = sutunuCoz(hucreler.map(eksiDuzle), null).map((r, i) => {
    if (r.durum === 'sayi') return r.deger;
    if (r.durum === 'gecersiz' && !TEK_TIRE.test(String(hucreler[i]))) { okunamayan++; if (okunamayanOrnek == null) okunamayanOrnek = String(hucreler[i]).trim().slice(0, 40); }
    if (r.durum !== 'belirsiz') return NaN;
    const ham = String(hucreler[i]).trim(), c = ham.includes(',') ? ',' : '.';
    const tr = r.adaylar[c === '.' ? 1 : 0], en = r.adaylar[c === ',' ? 1 : 0];
    adet++; if (!ornek) ornek = { ornek: ham, tr, en }; if (!ilk[c]) ilk[c] = { i, ham };
    return yazim === 'en' ? en : tr;
  });
  // İki ayraç da iki anlamlı hücrede geçiyorsa sütun karışıktır: hangi yazım seçilirse seçilsin biri ondalık okunur
  const karisik = ilk['.'] && ilk[','] ? [ilk['.'], ilk[',']].sort((a, b) => a.i - b.i).map(x => x.ham) : null;
  return { degerler, adet, ornek, karisik, okunamayan, okunamayanOrnek };
}

/**
 * CSV'de alan sayısı başlıkla tutmayan satırlar (ortak kural K4; paketin alanSayisiDenetle'si). Kaymış olabilen satır alınmaz ve
 * söylenir. Fazla alan kullanılan sütunların sağındaysa (tırnaksız "geç geldi; izinli" notu) satır sağlamdır, alınır: son kullanılan
 * sayı sütununun yanındaki hücre metindir; araya alan girseydi o sayı bir sağa kayar, yanında sayı görünürdü.
 * → { disla: Set(satır dizisi), uyari: [{ kod, … }], kesin }
 */
function alanDenetimi(rows, bi, sut, ayrac) {
  const ham = rows.map(r => r.map(v => (v == null ? '' : String(v)))), sayilar = ['satir', 'saat', 'hata', 'zor'].filter(k => sut[k] != null).map(k => sut[k]), son = Math.max(...Object.values(sut));
  const sayiMi = v => sayiCoz(eksiDuzle(v)).durum !== 'gecersiz', dolu = v => String(v ?? '').trim() !== '';
  const saglam = r => sayilar.includes(son) && dolu(r[son + 1]) && !veriSatiriMi([r[son + 1]]) && [sut.satir, sut.saat].every(i => dolu(r[i])) && sayilar.every(i => !dolu(r[i]) || sayiMi(r[i]));
  const uyari = []; let d, G, fazla;
  try { d = alanSayisiDenetle(ham, bi, ayrac); G = d.genislik; fazla = d.atlananlar.filter(a => a.neden === 'alan-fazla').map(a => a.satir); }
  catch (e) {
    // Satırların çoğu başlıktan geniş (adsız son sütun ya da başlıkta eksik ad): dosya eskisi gibi okunur, sağlam değilse söylenir
    if (!(e instanceof IceAktarmaHatasi) || e.kod !== 'baslik-uyusmuyor') throw e;
    G = e.ayrinti.beklenen; fazla = []; for (let i = bi + 1; i < ham.length; i++) if (ham[i].slice(G).some(dolu)) fazla.push(i + 1);
    const supheli = fazla.filter(s => !saglam(ham[s - 1]));
    if (supheli.length) return { disla: new Set(), uyari: [{ kod: 'baslikUyusmuyor', n: supheli.length, ilk: supheli[0], beklenen: G }], kesin: false };
  }
  const alinan = fazla.filter(s => saglam(ham[s - 1])), al = new Set(alinan);
  const atla = d ? d.atlananlar.filter(a => !al.has(a.satir)) : [];
  if (atla.length) uyari.push({ kod: 'alanSayisi', n: atla.length + atla.reduce((t, a) => t + (a.yutulan || 0), 0), ilk: atla[0].satir, beklenen: G });
  if (alinan.length) uyari.push({ kod: 'fazlaAlan', n: alinan.length, ilk: alinan[0] });
  // Satır ya da saati de olmayan kısa satır (dip not, toplam) hesaba zaten girmez, "atlanan"da sayılır
  const kisa = d ? d.doldurulanlar.filter(s => dolu(ham[s - 1][sut.satir]) && dolu(ham[s - 1][sut.saat])) : [];
  if (kisa.length) uyari.push({ kod: 'alanEksik', n: kisa.length, ilk: kisa[0], beklenen: G });
  let kesin = !atla.length;
  for (const u of d ? d.uyarilar : []) {
    if (u.kod !== 'kayma-supheli' && u.kod !== 'cok-satirli-hucre') continue;
    uyari.push({ kod: u.kod === 'kayma-supheli' ? 'kayma' : 'cokSatirli', n: u.sayi, ilk: u.ilk }); kesin = false;
  }
  return { disla: new Set(atla.map(a => rows[a.satir - 1])), uyari, kesin };
}

// Toplam satırı çalışan değildir. Üç kanıt: adın kendisi ("TOPLAM", "GENEL TOPLAM (3 kişi)", "Depo Toplamı", "Shift total"), Excel alt toplamı
// ("Ali Toplam", Ali de listedeyse) ve sayı (satır ve saat öteki satırların toplamına eşit). Soyadı Toplam olan kişi bu yüzden kalır.
const DIP = new Set(['toplam', 'toplami', 'toplamlar', 'toplamlari', 'geneltoplam', 'geneltoplamlar', 'aratoplam', 'aratoplamlar', 'alttoplam', 'total', 'totals', 'grandtotal', 'grandtotals', 'subtotal', 'subtotals', 'sum', 'ortalama', 'genelortalama', 'average', 'mean']);
const GRUP = /^(depo|vardiya|ekip|takim|bolum|birim|sube|hat|departman|grup|saha|hafta|haftalik|aylik|gunluk|sayfa|rapor|genel|kisi|personel|calisan|warehouse|shift|team|department|dept|site|line|group|week|weekly|month|monthly|day|daily|page|report|overall|employee|staff|section|area)(?![a-z])/;
const sozcukler = s => String(s ?? '').replace(/\([^)]*\)/g, ' ').split(/[^\p{L}]+/u).map(sade).filter(x => x && !['kisi', 'kisilik', 'people', 'persons', 'employees'].includes(x));
function dipSatirlari(adlar, satir, saat) {
  const S = adlar.map(sade), var_ = new Set(S), W = adlar.map(sozcukler), n = adlar.length;
  const dip = S.map((a, i) => DIP.has(a) || DIP.has(W[i].join('')) || /(?:toplami|toplamlari?)$/.test(a) || [/^(.+?)(?:toplami?|total)$/].some(r => { const m = r.exec(a); return !!m && var_.has(m[1]); })
    || (W[i].length > 1 && /^(toplam|totals?)$/.test(W[i][W[i].length - 1]) && GRUP.test(W[i][0])));
  const sayi = i => Number.isFinite(satir[i]) && Number.isFinite(saat[i]) && satir[i] > 0 && saat[i] > 0;
  // Öteki satırların ya da son toplam satırından beri gelenlerin toplamı mı? Yuvarlanmış saat için satır başına 0,05 pay
  const esit = (i, pay) => {
    const bak = l => l.length > 1 && Math.abs(l.reduce((t, k) => t + (satir[k] || 0), 0) - satir[i]) < 0.5 && Math.abs(l.reduce((t, k) => t + (saat[k] || 0), 0) - saat[i]) <= pay * l.length;
    const oteki = []; for (let k = 0; k < n; k++) if (k !== i && !dip[k]) oteki.push(k);
    const blok = []; for (let k = i - 1; k >= 0 && !dip[k]; k--) blok.push(k);
    return bak(oteki) || bak(blok);
  };
  const aday = new Map(); S.forEach((a, i) => { if (!dip[i] && (!a || W[i].some(w => /^(toplam|totals?|genel|hepsi|tumu|tum|overall|all)$/.test(w)))) aday.set(a, [...(aday.get(a) || []), i]); });
  for (const l of aday.values()) if (l.every(i => sayi(i) && esit(i, 0.05))) l.forEach(i => { dip[i] = true; });
  // Adı hiçbir şey söylemeyen son satır ("DEPO 1"): en az üç satırın toplamına kuruşu kuruşuna eşitse
  const kalan = dip.filter(x => !x).length, son = n - 1; if (kalan > 3 && !dip[son] && sayi(son) && S.indexOf(S[son]) === son && esit(son, 1e-6)) dip[son] = true;
  return dip;
}
// Süre sütununun birimi başlıkta yazar: "Süre (dk)", "Çalışma Dakikası", "SureDk", "Minutes". Yazmıyorsa saattir.
// İki birim birden yazıyorsa ("Süre (saat/dk)", "Saat (min. 30)") hangisi olduğu bilinmez: bölünmez, söylenir.
const BIRIM = [[1, /^(saat\p{L}*|sa|hours?|hrs?)$/u], [60, /^(dk|dak|dakika\p{L}*|mins?|minutes?)$/u], [3600, /^(sn|saniye\p{L}*|secs?|seconds?)$/u]];
function saatBirimi(baslik) {
  const s = String(baslik ?? '').replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2').toLowerCase().replace(/\u0307/g, ''), w = s.split(/[^\p{L}]+/u).flatMap(x => { const m = /^(s[uü]re(?:si)?|[cç]al[ıi][sş]ma|work|time|duration)(dk|dak|dakika\p{L}*|sn|saniye\p{L}*|mins?|minutes?|secs?|seconds?|saat\p{L}*|hours?)$/u.exec(x); return m ? [m[1], m[2]] : [x]; });
  const b = BIRIM.filter(([, r]) => w.some(x => r.test(x))).map(x => x[0]);
  return { bolen: b.length === 1 ? b[0] : 1, belirsiz: b.length > 1 };
}
/**
 * Zor iş payının ölçeği sütunun tamamından anlaşılır, hücre hücre değil: "Zor %" altında 1 yazan yüzde 1'dir, %100 değil.
 * Yüzde biçimli Excel hücresi ise kesir gelir (0,25): başlıkta % varken bütün değerler 1'i geçmiyor ve kesirli değer varsa kesirdir.
 */
function zorBoleni(degerler, baslik) {
  const v = degerler.filter(Number.isFinite); if (!v.length) return 1;
  if (v.some(x => x > 1)) return 100;
  return /%|yüzde|yuzde|percent/i.test(String(baslik)) && v.every(Number.isInteger) ? 100 : 1;
}

// rows: dizi dizileri (ilk anlamlı satır başlık). Dönüş: { kayitlar, sutunlar, eksik, sayiYazimi }
// secenek: { csv: { ayrac } (CSV'den geldiyse alan sayısı denetlenir), yuzde: read.js'ten yüzde biçimli hücreler (sütun → satır kümesi), dil: arayüz dili ('en' ise varsayılan İngilizce yazım, değilse Türkçe), sayiYazimi: kullanıcının seçimi ('tr' | 'en') }
// sayiYazimi: { secilen, kaynak: 'kullanici' | 'dil', belirsiz: [{ sutun, baslik, adet, ornek, tr, en }], karisik: [{ sutun, baslik, ornekler }] }
export function dokumOku(rows, secenek = {}) {
  const secim = ['tr', 'en'].includes(secenek.sayiYazimi) ? secenek.sayiYazimi : null, yazim = secim || (secenek.dil === 'en' ? 'en' : 'tr');
  const R = (rows || []).filter(r => Array.isArray(r) && r.some(c => String(c ?? '').trim() !== ''));
  const satirNo = new Map(); if (secenek.yuzde) rows.forEach((r, i) => satirNo.set(r, i));
  for (let h = 0; h < Math.min(10, R.length); h++) {
    const bas = R[h].map(sade), sut = {};
    for (const [k, adlar] of Object.entries(ADLAR)) {
      let i = bas.findIndex(b => adlar.includes(b));
      if (i < 0) i = bas.findIndex(b => b && adlar.some(a => a.length >= 4 && b.startsWith(a)));
      if (i >= 0 && !Object.values(sut).includes(i)) sut[k] = i;
    }
    if (sut.kisi != null && sut.satir != null && sut.saat != null) {
      const zorBaslik = sut.zor != null ? bas[sut.zor] : '';
      const alan = secenek.csv ? alanDenetimi(rows, rows.indexOf(R[h]), sut, secenek.csv.ayrac) : { disla: new Set(), uyari: [], kesin: true };
      const aday = R.slice(h + 1).filter(r => String(r[sut.kisi] ?? '').trim() && !alan.disla.has(r)), dip = dipSatirlari(aday.map(r => r[sut.kisi]), ...[sut.satir, sut.saat].map(i => sutunOku(aday.map(r => r[i]), yazim).degerler));
      const veri = aday.filter((r, i) => !dip[i]), nDip = aday.length - veri.length;
      if (nDip) alan.uyari.push({ kod: 'dipSatiri', n: nDip, a: String(aday[dip.indexOf(true)][sut.kisi]).trim().slice(0, 40) });
      const sayiYazimi = { secilen: yazim, kaynak: secim ? 'kullanici' : 'dil', belirsiz: [], karisik: [] }, say = {}, okunamayan = [];
      for (const k of ['satir', 'saat', 'hata', 'zor']) {
        if (sut[k] == null) continue;
        const o = sutunOku(veri.map(r => r[sut[k]]), yazim), baslik = String(R[h][sut[k]]);
        say[k] = o.degerler;
        if (o.adet) sayiYazimi.belirsiz.push({ sutun: k, baslik, adet: o.adet, ...o.ornek });
        // Satır ve saatte okunamayan hücre satırı düşürür ve "atlanan"da sayılır; hata ve zor sütununda satır kalır, ayrıca söylenir
        if (o.okunamayan && (k === 'hata' || k === 'zor')) okunamayan.push({ baslik, n: o.okunamayan, ornek: o.okunamayanOrnek });
        if (o.karisik) sayiYazimi.karisik.push({ sutun: k, baslik, ornekler: o.karisik });
      }
      const { bolen, belirsiz } = saatBirimi(R[h][sut.saat]);
      if (belirsiz) { alan.uyari.push({ kod: 'sureBelirsiz', sutun: String(R[h][sut.saat]) }); alan.kesin = false; }
      if (bolen > 1) { say.saat = say.saat.map(x => x / bolen); alan.uyari.push({ kod: bolen === 60 ? 'sureDakika' : 'sureSaniye', sutun: String(R[h][sut.saat]) }); }
      const zorSayi = /satir|lines|adet/.test(zorBaslik) && !/pay|oran|share|yuzde|ratio/.test(zorBaslik);
      if (say.zor && !zorSayi) {
        // Excel'de yüzde biçimli hücre kesir gelir (%100 = 1): biçim bilindiği için ölçek tahmin edilmez
        const yuzdeli = secenek.yuzde && secenek.yuzde[sut.zor], kesir = veri.map((r, i) => !!yuzdeli && say.zor[i] <= 1 && yuzdeli.has(satirNo.get(r)));
        const b = zorBoleni(say.zor.filter((x, i) => !kesir[i]), R[h][sut.zor]); if (b > 1) say.zor = say.zor.map((x, i) => (kesir[i] ? x : x / b));
      }
      const kayitlar = veri.map((r, i) => ({ kisi: String(r[sut.kisi]).trim(), donem: sut.donem != null ? String(r[sut.donem] ?? '') : '', satir: say.satir[i], saat: say.saat[i],
        hata: say.hata ? say.hata[i] : NaN, zor: say.zor ? say.zor[i] : NaN }));
      return { kayitlar, sutunlar: Object.fromEntries(Object.entries(sut).map(([k, i]) => [k, String(R[h][i])])), zorSayi, eksik: [], sayiYazimi, okunamayan, alan: { uyari: alan.uyari, kesin: alan.kesin } };
    }
  }
  const eksik = []; const bas = (R[0] || []).map(sade);
  for (const k of ['kisi', 'satir', 'saat']) if (!bas.some(b => ADLAR[k].includes(b))) eksik.push(k);
  return { kayitlar: [], sutunlar: {}, eksik };
}

const ortanca = a => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return NaN; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const yuzdelik = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))]; };

/** Harf büyüklüğü, fazla boşluk ve I/İ/ı farkı kişiyi ayırmaz; başka her harf, rakam ve işaret ayırır ("Ali Y." ile "Ali Yılmaz" iki kişidir). */
const kisiAnahtari = ad => String(ad).normalize('NFC').replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr').replace(/ı/g, 'i');

// kayitlar: dokumOku çıktısı; secenek: { kural (bugünkü), ortam, takmaAd, zorSayi }
export function kalibreEt(okunan, secenek = {}) {
  const kayit = (okunan.kayitlar || []).filter(k => k.satir >= 0 && k.saat > 0);
  const uyari = [];
  // Sayı yazımı (K3): iki anlamlı sütun varsa seçim söylenir; kullanıcı seçene kadar ve karışık sütunda toplam kesin değildir
  const yazim = okunan.sayiYazimi || { secilen: 'tr', kaynak: 'dil', belirsiz: [], karisik: [] };
  if (yazim.belirsiz.length) { const b = yazim.belirsiz[0]; uyari.push({ kod: yazim.kaynak === 'kullanici' ? 'sayiYazimiSecildi' : 'sayiYazimi', sutun: yazim.belirsiz.map(x => x.baslik).join(', '), ornek: b.ornek, tr: b.tr, en: b.en, yazim: yazim.secilen }); }
  for (const k of yazim.karisik) uyari.push({ kod: 'karisikYazim', sutun: k.baslik, a: k.ornekler[0], b: k.ornekler[1] });
  for (const k of okunan.okunamayan || []) uyari.push({ kod: 'okunamayanYazim', sutun: k.baslik, n: k.n, a: k.ornek });
  const alan = okunan.alan || { uyari: [], kesin: true }; uyari.push(...alan.uyari);
  const yazimKesin = !yazim.karisik.length && !(yazim.belirsiz.length && yazim.kaynak !== 'kullanici'), toplamKesin = yazimKesin && alan.kesin;
  const atlanan = (okunan.kayitlar || []).length - kayit.length; if (atlanan) uyari.push({ kod: 'atlanan', n: atlanan });
  // Yazımı farklı aynı ad ("ALİ YILMAZ", "Ali  Yılmaz") tek kişidir; birleşen kişi sayısı söylenir (ad yazılmaz: takma ad açık olabilir)
  const gr = new Map(), yazimlar = new Map();
  for (const k of kayit) {
    const a = kisiAnahtari(k.kisi);
    if (!gr.has(a)) { gr.set(a, []); yazimlar.set(a, new Set()); }
    gr.get(a).push(k); yazimlar.get(a).add(k.kisi);
  }
  const cokYazim = [...yazimlar.values()].filter(y => y.size > 1).length;
  if (cokYazim) uyari.push({ kod: 'ayniKisi', n: cokYazim });
  if (!gr.size) throw Object.assign(new Error('dokumBos'), { code: 'dokumBos' });
  if (gr.size > 200) throw Object.assign(new Error('cokKisi'), { code: 'cokKisi' });
  const hataVar = kayit.some(k => Number.isFinite(k.hata)), zorVar = kayit.some(k => Number.isFinite(k.zor));
  const ortam0 = ortamDuzelt(secenek.ortam);
  const ozet = [...gr.values()].map(ks => {
    const ad = ks[0].kisi.replace(/\s+/g, ' ');
    const S = ks.reduce((t, k) => t + k.satir, 0), H = ks.reduce((t, k) => t + k.saat, 0);
    const E = hataVar ? ks.reduce((t, k) => t + (Number.isFinite(k.hata) ? k.hata : 0), 0) : NaN;
    let f = NaN;
    if (zorVar) {
      const zs = ks.filter(k => Number.isFinite(k.zor));
      const zt = zs.reduce((t, k) => t + (okunan.zorSayi ? k.zor : k.zor * k.satir), 0), st = zs.reduce((t, k) => t + k.satir, 0);
      if (st > 0) f = Math.min(1, zt / st);
    }
    const oranlar = ks.filter(k => k.saat > 0).map(k => k.satir / k.saat), ort = oranlar.reduce((t, x) => t + x, 0) / oranlar.length;
    const cv = oranlar.length >= 4 && ort > 0 ? Math.sqrt(oranlar.reduce((t, x) => t + (x - ort) ** 2, 0) / (oranlar.length - 1)) / ort : NaN;
    return { ad, S, H, E, gozlenenHata: S > 0 && ks.some(k => Number.isFinite(k.hata)) ? E / S * 1000 : null, f, donem: ks.length, cv, saatDonem: H / ks.length };
  });
  const zorPay = zorVar ? (() => { const a = ozet.filter(o => Number.isFinite(o.f)); const st = a.reduce((t, o) => t + o.S, 0); return st ? a.reduce((t, o) => t + o.f * o.S, 0) / st : ortam0.zorPay; })() : ortam0.zorPay;
  // dönem uzunluğu: dönem başına saat ≤ 12 gün, ≤ 60 hafta, üstü ay
  const sd = ortanca(ozet.map(o => o.saatDonem)), donemTuru = sd <= 12 ? 'gun' : sd <= 60 ? 'hafta' : 'ay';
  const cvO = ortanca(ozet.map(o => o.cv));
  const dalga = Number.isFinite(cvO) ? Math.min(0.2, Math.max(0.02, cvO / Math.sqrt(donemTuru === 'gun' ? 22 : donemTuru === 'hafta' ? 4.3 : 1))) : ortam0.dalga;
  const ortam = ortamDuzelt({ ...ortam0, zorPay, dalga });
  const z = ortam.zorKat;
  // ilk tahmin ve tip ataması
  const v0 = ozet.map(o => (o.S / o.H) * (1 + (Number.isFinite(o.f) ? o.f : zorPay) * (z - 1)));
  const k0 = ozet.map(o => Number.isFinite(o.E) && o.S > 0 ? o.E / o.S * 1000 : NaN);
  const vP75 = yuzdelik(v0, 0.75), kP50 = ortanca(k0), kP25 = Number.isFinite(kP50) ? yuzdelik(k0.filter(Number.isFinite), 0.25) : NaN;
  const hMed = ortanca(ozet.map(o => o.H)), dMax = Math.max(...ozet.map(o => o.donem));
  let kisiler = ozet.map((o, i) => {
    let tip = 'ortalama';
    if (o.H < 0.5 * hMed || o.donem < 0.5 * dMax) tip = 'yeni';
    else if (Number.isFinite(k0[i]) && k0[i] <= kP25) tip = 'titiz';
    else if (v0[i] >= vP75 && (!Number.isFinite(k0[i]) || k0[i] >= kP50)) tip = 'hizli';
    const t = TIPLER[tip], oz = OZEN[t.q0];
    const ad = secenek.takmaAd === false ? o.ad : (secenek.dil === 'en' ? 'Person ' : 'Kişi ') + String(i + 1).padStart(2, '0');
    return kisiDuzelt({ ...t, tip, ad, v: v0[i] / (t.e0 * oz.hiz), k: Number.isFinite(k0[i]) ? k0[i] / oz.hata : t.k, kaynak: { v: 'dokum', k: Number.isFinite(k0[i]) ? 'dokum' : 'tip' } }, i);
  });
  if (!hataVar) uyari.push({ kod: 'hataYok' });
  for (const o of ozet) if (o.donem < 2 || o.H < 20) { uyari.push({ kod: 'azVeri', ad: secenek.takmaAd === false ? o.ad : null }); break; }
  // sabit nokta: bugünkü kurala göre tahmin edilen hız ve sayılan hata gözlenene eşit olsun
  const kural = kuralDuzelt(secenek.kural || { bloklar: [] });
  const hedefHiz = ozet.map(o => o.S / o.H), hedefHata = k0;
  let D, fark = { hiz: 0, hata: 0 }, en = null;
  // Efor ızgarası basamaklı olduğu için tam eşitlik her zaman bulunmaz: yarı adımla (sönümlü) yaklaşılır, en iyi tur tutulur.
  for (let t = 0; t < 14; t++) {
    D = denge(kisiler, kural, ortam, { tohum: 1 });
    let mh = 0, me = 0, ne = 0;
    const once = kisiler;
    const yeni = kisiler.map((p, i) => {
      const pr = D.P[i], x = D.X[i], hiz = pr.T > 0 ? pr.L / pr.T : 0;
      const gizli = pr.E * x.g, sayilan = pr.E - gizli + gizli * D.c.aud, hata = pr.L > 0 ? sayilan / pr.L * 1000 : 0;
      mh += Math.abs(hiz / hedefHiz[i] - 1);
      const s = t < 2 ? 1 : 0.5, y = { ...p, v: hiz > 0 ? p.v * (hedefHiz[i] / hiz) ** s : p.v };
      if (Number.isFinite(hedefHata[i]) && hata > 0) { me += Math.abs(hata / Math.max(1e-9, hedefHata[i]) - 1) * (hedefHata[i] > 0 ? 1 : 0); ne++; y.k = hedefHata[i] > 0 ? p.k * hedefHata[i] / hata : 0; }
      return kisiDuzelt(y, i);
    });
    fark = { hiz: mh / kisiler.length, hata: ne ? me / ne : null };
    const puan = fark.hiz + (fark.hata || 0);
    if (!en || puan < en.puan) en = { puan, kisiler: once, fark };
    kisiler = yeni;
    if (fark.hiz < 0.002 && (fark.hata == null || fark.hata < 0.005)) break;
  }
  kisiler = en.kisiler; fark = en.fark;
  // Gözlenen değer kişiyle aynı kayıtta döner: çağıran dökümü bir daha gruplayıp sırayla eşlemesin
  return { kisiler, gozlenen: kisiler.map((kisi, i) => ({ kisi, hiz: hedefHiz[i], hata: ozet[i].gozlenenHata })), ortam, rapor: { kisiSayisi: kisiler.length, kayitSayisi: kayit.length, satirToplami: ozet.reduce((t, o) => t + o.S, 0), saatToplami: ozet.reduce((t, o) => t + o.H, 0), toplamKesin, kesinDegil: !yazimKesin ? 'e.kesinDegil' : alan.uyari.some(u => u.kod === 'sureBelirsiz') ? 'e.sureBelirsiz' : !alan.kesin ? 'e.eksikToplam' : null, sayiYazimi: yazim, donemTuru, zorPay, dalga, sutunlar: okunan.sutunlar, uyum: fark, uyari, tipler: kisiler.reduce((m, p) => { m[p.tip] = (m[p.tip] || 0) + 1; return m; }, {}) } };
}

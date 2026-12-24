// Teşvik Laboratuvarı · kural: doğrulama, düz Türkçe/İngilizce okunuş, derleme.
// Kural = { ad, taban, bloklar: [{ tur, ... }] }. Dışarıdan gelen her kural önce kuralDuzelt'ten geçer:
// bilinmeyen blok atılır, sayılar aralığa çekilir, tek olması gereken blok bir kez kalır.
import { BLOKLAR, SINIR } from './model.js';
import { ek } from './tr.js';

const sayi = (v, d) => { const n = typeof v === 'string' ? Number(v.replace(',', '.')) : Number(v); return Number.isFinite(n) ? n : d; };
const sinirla = (v, a, b) => Math.min(b, Math.max(a, v));
const metin = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

export function kuralDuzelt(k = {}) {
  const out = { ad: metin(k && k.ad, 60) || 'Kural', taban: sinirla(sayi(k && k.taban, 30000), 0, 1e7), bloklar: [] };
  const liste = Array.isArray(k && k.bloklar) ? k.bloklar.slice(0, SINIR.blok) : [];
  for (const b of liste) {
    const d = b && BLOKLAR[b.tur]; if (!d) continue;
    if (d.tek && out.bloklar.some(x => x.tur === b.tur)) continue;
    const o = { tur: b.tur };
    for (const [ad, [lo, hi, def]] of Object.entries(d.p)) o[ad] = sinirla(sayi(b[ad], def), lo, hi);
    if (d.olcu) o.olcu = b.olcu === 'zorluk' ? 'zorluk' : 'ham';
    if (d.paylasim) o.paylasim = d.paylasim.includes(b.paylasim) ? b.paylasim : d.paylasim[0];
    if (d.etki) o.etki = d.etki.includes(b.etki) ? b.etki : d.etki[0];
    if (d.kaynak) o.kaynak = d.kaynak.includes(b.kaynak) ? b.kaynak : d.kaynak[0];
    if (d.basamak) {
      let bs = (Array.isArray(b.basamaklar) ? b.basamaklar : []).slice(0, SINIR.basamak)
        .map(x => ({ esik: sinirla(sayi(x && x.esik, NaN), 0, 1e7), tutar: sinirla(sayi(x && x.tutar, NaN), 0, 1e6) }))
        .filter(x => Number.isFinite(x.esik) && Number.isFinite(x.tutar)).sort((a, c) => a.esik - c.esik);
      if (!bs.length) bs = [{ esik: 11000, tutar: 1000 }, { esik: 13000, tutar: 2000 }, { esik: 15000, tutar: 3000 }];
      let m = 0; for (const x of bs) { m = Math.max(m, x.tutar); x.tutar = m; } // kademe tutarı azalmaz
      o.basamaklar = bs;
    }
    out.bloklar.push(o);
  }
  return out;
}

// Hesap için derlenmiş biçim: bireysel miktar blokları, ekip, kapılar, kesintiler, hedef yükseltmenin ana eşiği.
export function derle(kural) {
  const k = kuralDuzelt(kural), B = k.bloklar, bul = t => B.find(b => b.tur === t) || null;
  const ind = B.filter(b => ['adet', 'esik', 'kademe', 'siralama'].includes(b.tur));
  const esikler = [];
  for (const b of ind) {
    if (b.tur === 'adet' && b.esik > 0) esikler.push({ olcu: b.olcu, esik: b.esik });
    if (b.tur === 'esik') esikler.push({ olcu: b.olcu, esik: b.esik });
    if (b.tur === 'kademe') esikler.push({ olcu: b.olcu, esik: b.basamaklar[0].esik });
  }
  esikler.sort((a, b) => a.esik - b.esik);
  const ekip = bul('ekip'), den = bul('denetim'), hedef = bul('hedef');
  return {
    kural: k, taban: k.taban, ind, ekip, kalite: bul('kalite'), hata: bul('hata'), tavan: bul('tavan'),
    hedef: hedef && hedef.oran > 0 && esikler.length ? hedef : null, ana: esikler[0] || null,
    aud: den ? den.oran : 0, carpan: den ? den.carpan : 1,
    ekipAgirlik: ekip ? (ekip.paylasim === 'esit' ? 1 : 0.5) : 0,
    cezaVar: !!(bul('hata') || bul('kalite')),
    degiskenVar: ind.length > 0 || !!ekip,
  };
}

// Düz okunuş. Sayılar dile göre biçimlenir.
export function bicim(dil, x, ondalik) {
  const d = ondalik != null ? ondalik : (Math.abs(x) < 10 && x % 1 ? 2 : 0);
  return Number(x).toLocaleString(dil === 'en' ? 'en-GB' : 'tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: d });
}
const para = (dil, x) => dil === 'en' ? '₺' + bicim(dil, x) : bicim(dil, x) + ' ₺';
const yuzde = (dil, x) => dil === 'en' ? bicim(dil, x * 100, 1) + '%' : '%' + bicim(dil, x * 100, 1);

export function okunus(kural, dil = 'tr', ortam = {}) {
  const k = kuralDuzelt(kural), z = bicim(dil, ortam.zorKat || 1.8, 1), tr = dil !== 'en';
  const olc = b => b.olcu === 'zorluk' ? (tr ? ` (zor satır ${z} satır sayılır)` : ` (a hard line counts as ${z})`) : '';
  const s = [tr ? `Brüt taban ücret ayda ${para(dil, k.taban)}.` : `Gross base pay ${para(dil, k.taban)} a month.`];
  for (const b of k.bloklar) {
    const n = v => bicim(dil, v);
    switch (b.tur) {
      case 'adet': s.push(b.esik > 0
        ? (tr ? `Ayda ${n(b.esik)} satırı aşan her satır için ${para(dil, b.oran)}${olc(b)}.` : `${para(dil, b.oran)} for every line above ${n(b.esik)} a month${olc(b)}.`)
        : (tr ? `Her satır için ${para(dil, b.oran)}${olc(b)}.` : `${para(dil, b.oran)} for every line${olc(b)}.`)); break;
      case 'esik': s.push(tr ? `Ayda ${n(b.esik)} satıra ulaşana ${para(dil, b.tutar)}${olc(b)}.` : `${para(dil, b.tutar)} for reaching ${n(b.esik)} lines a month${olc(b)}.`); break;
      case 'kademe': s.push((tr ? 'Kademeli prim: ' : 'Tiered bonus: ') + b.basamaklar.map(x => tr ? `${n(x.esik)} satıra ${para(dil, x.tutar)}` : `${para(dil, x.tutar)} at ${n(x.esik)} lines`).join(', ') + olc(b) + '.'); break;
      case 'ekip': s.push(tr
        ? `Ekip kişi başı ortalama ${n(b.esik)} satırı aşarsa aşan her satır için ${para(dil, b.oran)} havuza girer; havuz ${b.paylasim === 'esit' ? 'eşit' : 'herkesin kendi satır payına göre'} paylaşılır${olc(b)}.`
        : `If the team averages more than ${n(b.esik)} lines per person, ${para(dil, b.oran)} per extra line goes into a pool shared ${b.paylasim === 'esit' ? 'equally' : 'by each person\'s share of lines'}${olc(b)}.`); break;
      case 'siralama': s.push(tr ? `Ayın en çok satır yapan ${ek(yuzde(dil, b.pay), 'iyelikYonelme')} ${para(dil, b.tutar)}${olc(b)}.` : `${para(dil, b.tutar)} for the top ${yuzde(dil, b.pay)} by lines each month${olc(b)}.`); break;
      case 'kalite': s.push(tr ? `Sayılan hata binde ${ek(bicim(dil, b.sinir, 1), 'belirtme')} geçerse prim ${b.etki === 'tum' ? 'ödenmez' : 'yarıya iner'}.` : `If counted errors exceed ${bicim(dil, b.sinir, 1)} per 1,000 lines, the bonus is ${b.etki === 'tum' ? 'not paid' : 'halved'}.`); break;
      case 'hata': s.push(tr ? `Sayılan her hata için ${para(dil, b.tutar)} ${b.kaynak === 'prim' ? 'primden düşülür (prim sıfırın altına inmez)' : 'ücretten kesilir'}.` : `${para(dil, b.tutar)} per counted error is ${b.kaynak === 'prim' ? 'taken off the bonus (never below zero)' : 'deducted from pay'}.`); break;
      case 'tavan': s.push(tr ? `Aylık prim en çok ${para(dil, b.tutar)}.` : `Monthly bonus is capped at ${para(dil, b.tutar)}.`); break;
      case 'hedef': s.push(tr ? `Eşikler her ay, aşılan kısmın ${ek(yuzde(dil, b.oran), 'iyelik')} kadar yükseltilir.` : `Thresholds rise each month by ${yuzde(dil, b.oran)} of the amount exceeded.`); break;
      case 'denetim': s.push(tr ? `Hataların ${ek(yuzde(dil, b.oran), 'iyelik')} denetimde kontrol edilir; gizlenen hata yakalanırsa ${bicim(dil, b.carpan, 1)} kat sayılır.` : `${yuzde(dil, b.oran)} of errors are audited; a hidden error that is caught counts ${bicim(dil, b.carpan, 1)} times.`); break;
    }
  }
  if (k.bloklar.length === 0) s.push(tr ? 'Prim yok: herkes taban ücret alır.' : 'No bonus: everyone gets base pay.');
  return s;
}

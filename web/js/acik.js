// Teşvik Laboratuvarı · açık bulucu: dengedeki davranışlardan kuralın nerede delindiğini çıkarır,
// her bulgu için bir düzeltme (yama) önerir. Yama kuralı (gerekirse ortamı) değiştirir; "Dene" ile sonucu ölçülür.
import { bicim } from './kural.js';
import { ek } from './tr.js';

const kopya = o => JSON.parse(JSON.stringify(o));
const say = (K, kod) => K.filter(k => k.neden.includes(kod));
const adlar = (L, n = 4) => L.slice(0, n).map(k => k.ad);
const yuv = (x, d = 1) => Math.round(x * 10 ** d) / 10 ** d;
const yuzdelik = (xs, p) => { const a = xs.slice().sort((x, y) => x - y); const k = (a.length - 1) * p, i = Math.floor(k); return a[i] + ((a[Math.min(a.length - 1, i + 1)] - a[i]) * (k - i) || 0); };

// Yamalar: (kural, ortam, bağlam) → { kural, ortam }
const YAMA = {
  // Ölçüyü zorluk ağırlıklı yap; eşikleri ve oranları ortalama ağırlıkla ölçekle ki prim bütçesi kabaca aynı kalsın.
  zorluk: (k, o) => {
    const y = kopya(k), w = 1 + o.zorPay * (o.zorKat - 1);
    for (const b of y.bloklar) if (b.olcu === 'ham') {
      b.olcu = 'zorluk';
      if ('esik' in b) b.esik = yuv(b.esik * w, -2);
      if ('oran' in b) b.oran = yuv(b.oran / w, 3);
      if (b.basamaklar) b.basamaklar.forEach(s => { s.esik = yuv(s.esik * w, -2); });
    }
    return { kural: y, ortam: o };
  },
  kaynakPrim: (k, o) => { const y = kopya(k); for (const b of y.bloklar) if (b.tur === 'hata') b.kaynak = 'prim'; return { kural: y, ortam: o }; },
  denetim: (k, o) => {
    const y = kopya(k), d = y.bloklar.find(b => b.tur === 'denetim');
    if (d) { d.oran = Math.max(0.3, d.oran); d.carpan = Math.max(3, d.carpan); } else y.bloklar.push({ tur: 'denetim', oran: 0.3, carpan: 3 });
    for (const b of y.bloklar) if (b.tur === 'hata') b.tutar = yuv(b.tutar * 0.5, 0);
    return { kural: y, ortam: o };
  },
  kademe: (k, o) => {
    const y = kopya(k), i = y.bloklar.findIndex(b => b.tur === 'esik');
    if (i >= 0) { const b = y.bloklar[i]; y.bloklar[i] = { tur: 'kademe', olcu: b.olcu, basamaklar: [
      { esik: yuv(b.esik * 0.85, -2), tutar: yuv(b.tutar * 0.3, -1) }, { esik: yuv(b.esik * 0.93, -2), tutar: yuv(b.tutar * 0.6, -1) }, { esik: b.esik, tutar: b.tutar }, { esik: yuv(b.esik * 1.08, -2), tutar: yuv(b.tutar * 1.3, -1) }] }; }
    else { const kd = y.bloklar.find(b => b.tur === 'kademe'); if (kd) { const f = kd.basamaklar[0]; kd.basamaklar.unshift({ esik: yuv(f.esik * 0.88, -2), tutar: yuv(f.tutar * 0.4, -1) }); } }
    return { kural: y, ortam: o };
  },
  bireysel: (k, o) => {
    const y = kopya(k), e = y.bloklar.find(b => b.tur === 'ekip'); if (!e) return { kural: y, ortam: o };
    const a = y.bloklar.find(b => b.tur === 'adet' && b.olcu === e.olcu);
    if (a) a.oran = yuv(a.oran + e.oran * 0.7, 3); else y.bloklar.unshift({ tur: 'adet', oran: yuv(e.oran * 0.7, 3), esik: e.esik, olcu: e.olcu });
    e.oran = yuv(e.oran * 0.3, 3);
    return { kural: y, ortam: o };
  },
  hedefYok: (k, o) => { const y = kopya(k); y.bloklar = y.bloklar.filter(b => b.tur !== 'hedef'); return { kural: y, ortam: o }; },
  kalite: (k, o, B) => {
    const y = kopya(k), q = y.bloklar.find(b => b.tur === 'kalite');
    if (q) q.sinir = yuv(q.sinir * 0.85); else y.bloklar.push({ tur: 'kalite', sinir: yuv(Math.max(1, B.M.hataSayilan * 1.25)), etki: 'yarim' });
    return { kural: y, ortam: o };
  },
  kaliteGevset: (k, o) => { const y = kopya(k), q = y.bloklar.find(b => b.tur === 'kalite'); if (q) { q.etki = 'yarim'; q.sinir = yuv(q.sinir * 1.3); } return { kural: y, ortam: o }; },
  yardim: (k, o) => {
    const y = kopya(k); if (y.bloklar.some(b => b.tur === 'ekip')) return { kural: y, ortam: o };
    const a = y.bloklar.find(b => b.tur === 'adet'), olcu = a ? a.olcu : 'ham', esik = a ? a.esik : 10000;
    if (a) { y.bloklar.push({ tur: 'ekip', oran: yuv(a.oran * 0.25, 3), esik, paylasim: 'esit', olcu }); a.oran = yuv(a.oran * 0.8, 3); }
    else y.bloklar.push({ tur: 'ekip', oran: 0.06, esik, paylasim: 'esit', olcu });
    return { kural: y, ortam: o };
  },
  tavanArtir: (k, o) => { const y = kopya(k); for (const b of y.bloklar) if (b.tur === 'tavan') b.tutar = yuv(b.tutar * 1.5, -2); return { kural: y, ortam: o }; },
  tavanEkle: (k, o, B, S) => {
    const y = kopya(k); if (y.bloklar.some(b => b.tur === 'tavan')) return { kural: y, ortam: o };
    y.bloklar.push({ tur: 'tavan', tutar: Math.max(500, yuv(yuzdelik(S.K.map(x => x.prim), 0.75), -2)) }); return { kural: y, ortam: o };
  },
  siralamaYerine: (k, o, B) => {
    const y = kopya(k), i = y.bloklar.findIndex(b => b.tur === 'siralama'); if (i < 0) return { kural: y, ortam: o };
    const b = y.bloklar[i], n = B.K.length, T = b.tutar * Math.max(1, Math.round(b.pay * n)), Q = B.K.map(x => b.olcu === 'zorluk' ? x.W : x.L);
    const t1 = yuv(T / (0.7 * n), -1);
    y.bloklar[i] = { tur: 'kademe', olcu: b.olcu, basamaklar: [{ esik: yuv(yuzdelik(Q, 0.5) * 1.04, -2), tutar: t1 }, { esik: yuv(yuzdelik(Q, 0.8) * 1.04, -2), tutar: yuv(t1 * 2, -1) }] };
    return { kural: y, ortam: o };
  },
  ucuzlat: (k, o) => { const y = kopya(k); for (const b of y.bloklar) { if ('oran' in b && ['adet', 'ekip'].includes(b.tur)) b.oran = yuv(b.oran * 0.6, 3); if ('tutar' in b && ['esik', 'siralama'].includes(b.tur)) b.tutar = yuv(b.tutar * 0.6, -1); if (b.basamaklar) b.basamaklar.forEach(s => { s.tutar = yuv(s.tutar * 0.6, -1); }); } return { kural: y, ortam: o }; },
};

const ONEM = { yuksek: 0, orta: 1, dusuk: 2 };

// S: kuralın sonucu { M, K }, B: primsiz sonuç { M, K }, c: derlenmiş kural
export function bulgular(S, B, c, ortam) {
  const { M, K } = S, n = K.length, out = [], ekle = (kod, onem, veri, yama) => out.push({ kod, onem, veri, yama: yama || null });
  if (c.hata && c.hata.kaynak === 'ucret') ekle('md38', 'yuksek', { kisi: M.kesintiKisi, enCok: M.kesintiEnCok, sinir: 2 * c.taban / 30, asan: K.filter(k => k.kesinti > 2 * c.taban / 30).length }, 'kaynakPrim');
  const kolay = say(K, 'kolayIs');
  if (kolay.length) {
    const yuklu = new Set(M.zorEnCok.map(z => z.ad)), ort = L => L.length ? L.reduce((t, k) => t + k.prim, 0) / L.length : 0;
    ekle('kolayIs', (M.zorYogunluk - B.M.zorYogunluk >= 0.1 || M.zorEnCok[0].f >= 0.5) ? 'yuksek' : 'orta',
      { kisi: kolay.length, adlar: adlar(kolay), zor: M.zorYogunluk, zorBaz: B.M.zorYogunluk, enCok: M.zorEnCok, fBaz: ortam.zorPay,
        primYuklu: ort(K.filter(k => yuklu.has(k.ad))), primDiger: ort(K.filter(k => !yuklu.has(k.ad))) }, 'zorluk');
  }
  if (M.gizliPay >= 0.05) ekle('gizleme', M.gizliPay >= 0.2 ? 'yuksek' : 'orta', { pay: M.gizliPay, gercek: M.hataGercek, sayilan: M.hataSayilan, kisi: say(K, 'gizliyor').length }, 'denetim');
  for (const t of M.esikler) if (t.tur !== 'adet' && t.yakin >= Math.max(2, 0.2 * n)) { ekle('esikKumelenme', 'orta', { esik: t.esik, kisi: t.yakin, olcu: t.olcu, tur: t.tur, pencere: t.pencere }, t.tur === 'esik' ? 'kademe' : null); break; }
  const vaz = say(K, 'vazgecti');
  if (vaz.length >= Math.max(1, Math.round(0.1 * n)) && !c.ind.some(b => b.tur === 'siralama')) ekle('vazgecme', 'orta', { kisi: vaz.length, adlar: adlar(vaz) }, c.ind.some(b => b.tur === 'esik' || b.tur === 'kademe') ? 'kademe' : null);
  if (c.ekip && c.ekip.paylasim === 'esit' && n >= 5 && M.eforOrt - B.M.eforOrt < 0.03) ekle('bedavacilik', 'orta', { n, pay: 1 / n, eforOrt: M.eforOrt, eforBaz: B.M.eforOrt, yavas: say(K, 'ekipYavas').length }, 'bireysel');
  const hd = say(K, 'hedefYukselmesin');
  if (hd.length) ekle('hedef', hd.length >= 0.3 * n ? 'yuksek' : 'orta', { kisi: hd.length, adlar: adlar(hd), fark: hd.reduce((t, k) => t + (k.hedefsiz - k.x.e), 0) / hd.length }, 'hedefYok');
  const oz = say(K, 'ozensiz');
  if (oz.length >= Math.max(1, Math.round(0.1 * n)) || M.hataGercek >= 1.2 * B.M.hataGercek + 0.1) ekle('ozensizlik', 'orta', { kisi: oz.length, hata: M.hataGercek, baz: B.M.hataGercek }, 'kalite');
  const kk = say(K, 'kaliteKapisi');
  if (kk.length) ekle('kaliteKapisi', 'orta', { kisi: kk.length, adlar: adlar(kk), sinir: c.kalite.sinir }, 'kaliteGevset');
  if (B.M.yardim > 0 && M.yardim <= 0.7 * B.M.yardim) ekle('yardim', 'orta', { once: B.M.yardim, sonra: M.yardim }, c.ekip ? null : 'yardim');
  const tv = say(K, 'tavanda');
  if (tv.length >= Math.max(1, Math.round(0.15 * n))) ekle('tavan', 'dusuk', { kisi: tv.length, tavan: c.tavan.tutar }, 'tavanArtir');
  const sr = c.ind.find(b => b.tur === 'siralama');
  if (sr) ekle('siralama', 'orta', { kazanan: Math.max(1, Math.round(sr.pay * n)), vazgecen: K.filter(k => k.x.e <= k.e0 + 0.026).length, tempo: say(K, 'tempoSiniri').length, yardimOnce: B.M.yardim, yardimSonra: M.yardim }, 'siralamaYerine');
  const tp = say(K, 'tempoSiniri');
  if (tp.length) ekle('tempo', 'orta', { kisi: tp.length, adlar: adlar(tp), eMax: ortam.eMax }, c.tavan ? null : 'tavanEkle');
  const ciktiArtis = B.M.cikti ? M.cikti / B.M.cikti - 1 : 0;
  if (c.degiskenVar && ciktiArtis < 0.02 && M.primToplam > 0.02 * M.ucretToplam) ekle('maliyet', 'orta', { ciktiArtis, primKisi: M.primKisi }, 'ucuzlat');
  if (!M.yakinsadi) ekle('yakinsama', 'dusuk', { tur: M.tur }, null);
  return out.sort((a, b) => ONEM[a.onem] - ONEM[b.onem]);
}

export function yamaUygula(bulgu, kural, ortam, S, B) {
  const f = bulgu.yama && YAMA[bulgu.yama];
  return f ? f(kural, ortam, B, S) : null;
}

// Metinler
const yz = (dil, x, d = 0) => dil === 'en' ? bicim(dil, x * 100, d) + '%' : '%' + bicim(dil, x * 100, d);
const tl = (dil, x) => dil === 'en' ? '₺' + bicim(dil, Math.round(x)) : bicim(dil, Math.round(x)) + ' ₺';
const listeYon = a => a.length <= 1 ? ek(a[0] || '', 'yonelme') : a.slice(0, -1).join(', ') + ' ve ' + ek(a[a.length - 1], 'yonelme');
const liste = (dil, a) => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + (dil === 'en' ? ' and ' : ' ve ') + a[a.length - 1];

export function bulguMetni(b, dil = 'tr') {
  const v = b.veri, n = x => bicim(dil, x), tr = dil !== 'en';
  switch (b.kod) {
    case 'md38': return tr
      ? { baslik: 'Hata kesintisi taban ücretten yapılıyor', metin: `${n(v.kisi)} kişinin ücretinden ortalama bir ayda kesinti çıkıyor (en çok ${tl(dil, v.enCok)}). İş Kanunu md. 38: ücret kesme cezası yalnız sözleşmede yazan sebeplerle verilebilir ve ayda iki gündeliği (${tl(dil, v.sinir)}) aşamaz${v.asan ? `; ${n(v.asan)} kişide bu sınır aşılıyor` : ''}. Hukuki görüş değildir.`, oneri: 'Kesintiyi yalnız primden yap (prim sıfırın altına inmesin).' }
      : { baslik: 'Error deductions come out of base pay', metin: `${n(v.kisi)} people lose part of their base pay in an average month (up to ${tl(dil, v.enCok)}). Turkish Labour Law art. 38: pay deductions as a penalty are allowed only for reasons written in the contract and may not exceed two days' pay a month (${tl(dil, v.sinir)})${v.asan ? `; ${n(v.asan)} people exceed it` : ''}. Not legal advice.`, oneri: 'Deduct from the bonus only (never below zero).' };
    case 'kolayIs': return tr
      ? { baslik: 'Kolay işler kapılıyor, zor işler birkaç kişiye kalıyor', metin: `${n(v.kisi)} kişi (${liste(dil, v.adlar)}${v.kisi > v.adlar.length ? '…' : ''}) kolay satırları seçiyor çünkü prim satır sayıyor, zorluğu saymıyor. Zor iş en çok ${listeYon(v.enCok.slice(0, 4).map(x => x.ad))} biniyor: satırlarının ${ek(yz(dil, v.zor), 'iyelik')} zor (ekip geneli ${yz(dil, v.fBaz)}, primsiz bu pay ${yz(dil, v.zorBaz)}).${v.primDiger > v.primYuklu * 1.5 + 100 ? ` Zor işi taşıyanlar ayda ortalama ${tl(dil, v.primYuklu)} prim alıyor, diğerleri ${tl(dil, v.primDiger)}.` : ''}`, oneri: 'Primi zorluğa göre ağırlıklı say (zor satır daha çok sayılsın). Ya da işleri sistem atasın.' }
      : { baslik: 'Easy work gets grabbed, hard work piles on a few', metin: `${n(v.kisi)} people (${liste(dil, v.adlar)}${v.kisi > v.adlar.length ? '…' : ''}) pick easy lines because the bonus counts lines, not difficulty. Hard work lands mostly on ${liste(dil, v.enCok.slice(0, 4).map(x => x.ad))}: ${yz(dil, v.zor)} of their lines are hard (team-wide ${yz(dil, v.fBaz)}, ${yz(dil, v.zorBaz)} without a bonus).${v.primDiger > v.primYuklu * 1.5 + 100 ? ` Those carrying the hard work earn ${tl(dil, v.primYuklu)} a month in bonus on average; the others ${tl(dil, v.primDiger)}.` : ''}`, oneri: 'Weight the bonus by difficulty (hard lines count more). Or let the system assign work.' };
    case 'gizleme': return tr
      ? { baslik: 'Hatalar gizleniyor', metin: `Hataların ${ek(yz(dil, v.pay), 'iyelik')} bildirilmiyor (${n(v.kisi)} kişi). Raporda binde ${bicim(dil, v.sayilan, 1)} görünen hata gerçekte binde ${bicim(dil, v.gercek, 1)}.`, oneri: 'Denetimi artır (%30) ve bildirilen hataya cezayı yarıya indir; gizlenip yakalanan hata 3 kat sayılsın.' }
      : { baslik: 'Errors are being hidden', metin: `${yz(dil, v.pay)} of errors go unreported (${n(v.kisi)} people). The report shows ${bicim(dil, v.sayilan, 1)} per 1,000 lines; the real rate is ${bicim(dil, v.gercek, 1)}.`, oneri: 'Audit more (30%) and halve the penalty for reported errors; a hidden error that is caught counts 3 times.' };
    case 'esikKumelenme': return tr
      ? { baslik: 'Eşiği geçen duruyor', metin: `${n(v.kisi)} kişi ${n(v.esik)} satır eşiğinin hemen üstünde (en çok ${yz(dil, v.pencere - 1)} fazlası; ay dalgalanırsa eşiği kaçırmamak için bırakılan pay) duruyor: eşikten sonrası için ödül yok.`, oneri: 'Tek eşik yerine kademeli prim: birkaç basamak, her basamakta biraz daha.' }
      : { baslik: 'People stop just past the threshold', metin: `${n(v.kisi)} people stop just above the ${n(v.esik)}-line threshold (at most ${yz(dil, v.pencere - 1)} over, a safety margin against monthly swings): there is no reward beyond it.`, oneri: 'Use a tiered bonus instead of a single threshold.' };
    case 'vazgecme': return tr
      ? { baslik: 'Eşiğe uzak olanlar denemeyi bırakıyor', metin: `${n(v.kisi)} kişi (${liste(dil, v.adlar)}) eşiği geçme şansını çok düşük görüyor (%15'in altında) ve eforunu artırmıyor.`, oneri: 'Daha alçak bir ilk basamak ekle; herkesin ulaşabileceği bir hedef olsun.' }
      : { baslik: 'Those far from the threshold give up', metin: `${n(v.kisi)} people (${liste(dil, v.adlar)}) see little chance (under 15%) of reaching the threshold and do not try harder.`, oneri: 'Add a lower first step that everyone can reach.' };
    case 'bedavacilik': return tr
      ? { baslik: 'Ekip priminde kişinin kendi emeğinin karşılığı küçük', metin: `${n(v.n)} kişilik ekipte kişinin kendi fazladan satırından eline geçen pay ${yz(dil, v.pay, 1)}. Ortalama efor ${bicim(dil, v.eforOrt, 2)} (primsiz ${bicim(dil, v.eforBaz, 2)}): prim neredeyse davranış değiştirmiyor${v.yavas ? `; ${n(v.yavas)} kişi ekibin yavaş temposuna uyup kendisi de yavaşlıyor` : ''}.`, oneri: 'Ekip payını küçült (%30), kalanını bireysel prime aktar.' }
      : { baslik: 'In a team bonus, your own extra effort pays you little', metin: `In a team of ${n(v.n)}, you keep ${yz(dil, v.pay, 1)} of what your own extra lines bring. Average effort is ${bicim(dil, v.eforOrt, 2)} (${bicim(dil, v.eforBaz, 2)} without a bonus): the bonus barely changes behaviour${v.yavas ? `; ${n(v.yavas)} people slow down to the team's pace` : ''}.`, oneri: 'Shrink the team share (30%) and move the rest into an individual bonus.' };
    case 'hedef': return tr
      ? { baslik: 'Hedef yükselmesin diye yavaşlayanlar var', metin: `${n(v.kisi)} kişi (${liste(dil, v.adlar)}) gelecek ay eşiğin yükseleceğini bildiği için bu ay ortalama ${bicim(dil, v.fark * 100, 0)} puan daha az efor veriyor.`, oneri: 'Hedefi bir süre (ör. 6 ay) sabit tut; yükseltmeyi performansa değil plana bağla.' }
      : { baslik: 'Some slow down so the target does not rise', metin: `${n(v.kisi)} people (${liste(dil, v.adlar)}) give on average ${bicim(dil, v.fark * 100, 0)} points less effort this month because next month's threshold would rise.`, oneri: 'Keep the target fixed for a while (e.g. 6 months).' };
    case 'ozensizlik': return tr
      ? { baslik: 'Hız için özen azalıyor', metin: `${n(v.kisi)} kişi özensiz çalışmaya geçiyor; gerçek hata binde ${bicim(dil, v.hata, 1)} (primsiz binde ${bicim(dil, v.baz, 1)}).`, oneri: 'Kalite kapısı ekle: sayılan hata sınırı geçerse prim yarıya insin.' }
      : { baslik: 'Care drops for speed', metin: `${n(v.kisi)} people switch to careless work; the real error rate is ${bicim(dil, v.hata, 1)} per 1,000 (${bicim(dil, v.baz, 1)} without a bonus).`, oneri: 'Add a quality gate: above the error limit the bonus is halved.' };
    case 'kaliteKapisi': return tr
      ? { baslik: 'Kalite kapısını geçemeyenler var', metin: `${n(v.kisi)} kişi (${liste(dil, v.adlar)}) binde ${bicim(dil, v.sinir, 1)} sınırını büyük olasılıkla geçemiyor; primi zaten alamayacağı için çabalamıyor.`, oneri: 'Sınırı gevşet ya da etkiyi "yarıya iner" yap.' }
      : { baslik: 'Some cannot pass the quality gate', metin: `${n(v.kisi)} people (${liste(dil, v.adlar)}) are unlikely to stay under ${bicim(dil, v.sinir, 1)} errors per 1,000, so they do not try for the bonus.`, oneri: 'Loosen the limit or only halve the bonus.' };
    case 'yardim': return tr
      ? { baslik: 'Ekip arkadaşına yardım azalıyor', metin: `Ayda toplam yardım ${n(v.once)} saatten ${n(v.sonra)} saate iniyor: yardım saati kişinin kendi primini düşürüyor.`, oneri: 'Küçük bir ekip payı ekle (bireysel oranı biraz düşürerek).' }
      : { baslik: 'Helping teammates drops', metin: `Monthly helping time falls from ${n(v.once)} to ${n(v.sonra)} hours: helping lowers your own bonus.`, oneri: 'Add a small team share (lowering the individual rate a little).' };
    case 'tavan': return tr
      ? { baslik: 'Tavana dayananlar duruyor', metin: `${n(v.kisi)} kişi ${tl(dil, v.tavan)} tavanına ulaşınca daha fazla çabalamıyor.`, oneri: 'Tavanı yükselt ya da tavana yakın oranı düşür.' }
      : { baslik: 'People stop at the cap', metin: `${n(v.kisi)} people stop trying once they reach the ${tl(dil, v.tavan)} cap.`, oneri: 'Raise the cap.' };
    case 'siralama': return tr
      ? { baslik: 'Sıralama primi azınlığı koşturuyor, çoğunluğu bıraktırıyor', metin: `Ödülü ${n(v.kazanan)} kişi alabiliyor; ${n(v.vazgecen)} kişi şansı olmadığı için eforunu artırmıyor${v.tempo ? `, ${n(v.tempo)} kişi tempo tavanında` : ''}. Yardım ${n(v.yardimOnce)} saatten ${n(v.yardimSonra)} saate iniyor.`, oneri: 'Aynı bütçeyle herkesin ulaşabileceği kademeli prim.' }
      : { baslik: 'A ranking bonus drives a few and stops the rest', metin: `Only ${n(v.kazanan)} people can win; ${n(v.vazgecen)} see no chance and do not try harder${v.tempo ? `, ${n(v.tempo)} run at the pace ceiling` : ''}. Helping falls from ${n(v.yardimOnce)} to ${n(v.yardimSonra)} hours.`, oneri: 'Same budget as a tiered bonus everyone can reach.' };
    case 'tempo': return tr
      ? { baslik: 'Tempo tavanında çalışanlar (İSG)', metin: `${n(v.kisi)} kişi (${liste(dil, v.adlar)}) normal temposunun %${bicim(dil, (v.eMax - 1) * 100, 0)} üstünde çalışıyor. Bu hızda yorgunluk ve kaza riski artar.`, oneri: 'Aylık prime tavan koy; tempo bu düzeyde sürekli olmasın.' }
      : { baslik: 'People at the pace ceiling (safety)', metin: `${n(v.kisi)} people (${liste(dil, v.adlar)}) work ${bicim(dil, (v.eMax - 1) * 100, 0)}% above their normal pace. Fatigue and accident risk rise at this speed.`, oneri: 'Cap the monthly bonus.' };
    case 'maliyet': return tr
      ? { baslik: 'Prim ödeniyor ama çıktı artmıyor', metin: `Çıktı ${yz(dil, v.ciktiArtis, 1)} değişirken kişi başı prim ayda ${tl(dil, v.primKisi)}: prim, zaten yapılan işe ödeniyor.`, oneri: 'Oranları düşür ya da eşiği yükselt.' }
      : { baslik: 'Bonus is paid but output does not rise', metin: `Output changes by ${yz(dil, v.ciktiArtis, 1)} while the bonus is ${tl(dil, v.primKisi)} per person a month: it pays for work already being done.`, oneri: 'Lower the rates or raise the threshold.' };
    case 'dengeYok': return tr
      ? { baslik: 'Kesin denge doğrulanamadı', metin: `Bir kişi tek başına davranışını değiştirerek taban ücretin ${ek(yz(dil, v.kazanc, 1), 'iyelik')} kadar kazanabiliyor.${v.siralama ? ' Sıralama primlerinde rakipler birbirine göre sürekli konum değiştirebilir (kesin denge olmayabilir); sonuç rakiplerin ortalama davranışına göre hesaplandı.' : ''} Sonuçları eğilim olarak oku.`, oneri: '' }
      : { baslik: 'Equilibrium not verified', metin: `One person could gain ${yz(dil, v.kazanc, 1)} of base pay by changing alone.${v.siralama ? ' In ranking bonuses rivals may keep repositioning (there may be no exact equilibrium); the result uses rivals\' average behaviour.' : ''} Read the results as tendencies.`, oneri: '' };
    case 'yakinsama': return tr
      ? { baslik: 'Denge bulunamadı', metin: `${n(v.tur)} turda kimse yerine oturmadı: kural davranışları döngüye sokuyor. Sonuçlar son turun durumudur; dikkatli yorumla.`, oneri: '' }
      : { baslik: 'No equilibrium found', metin: `After ${n(v.tur)} rounds behaviour still cycles. Results show the last round; read them with care.`, oneri: '' };
  }
  return { baslik: b.kod, metin: '', oneri: '' };
}

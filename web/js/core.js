// Teşvik Laboratuvarı · çekirdek: tek kuralı dene, kuralları karşılaştır, bir açığın düzeltmesini dene.
// Web (Worker) ve MCP aynı işlevleri kullanır; çıktı düz veridir (JSON'a çevrilebilir).
import { SURUM, SINIR } from './model.js';
import { kuralDuzelt, derle, bicim } from './kural.js';
import { ekipKur, ortamDuzelt } from './ekip.js';
import { denge, dogrula } from './denge.js';
import { olc } from './olcut.js';
import { bulgular, yamaUygula, bulguMetni } from './acik.js';

function baz(kisiler, taban, ortam, tohum, gs) {
  const D = denge(kisiler, { taban, bloklar: [] }, ortam, { tohum });
  return olc(D, { gerceklesmeSayisi: gs, tohum });
}

// girdi: { kural, ekip: { tipler } | { kisiler }, ortam, tohum, gerceklesme, dogrulama }
export function calistir(girdi = {}, onbellek = {}) {
  const ortam = ortamDuzelt(girdi.ortam), tohum = Math.abs(Math.floor(Number(girdi.tohum) || 1)) % 2147483647 || 1;
  const gs = Math.max(1, Math.min(SINIR.gerceklesme, Math.floor(Number(girdi.gerceklesme) || 20)));
  const kisiler = onbellek.kisiler || ekipKur(girdi.ekip || {}, tohum);
  if (!kisiler.length) throw Object.assign(new Error('bosEkip'), { code: 'bosEkip' });
  const kural = kuralDuzelt(girdi.kural);
  const t0 = Date.now();
  const D = denge(kisiler, kural, ortam, { tohum });
  const S = olc(D, { gerceklesmeSayisi: gs, tohum });
  const anahtar = kural.taban;
  const B = (onbellek.baz && onbellek.baz[anahtar]) || baz(kisiler, kural.taban, ortam, tohum, gs);
  if (onbellek.baz) onbellek.baz[anahtar] = B;
  const bl = bulgular(S, B, D.c, ortam);
  const nash = girdi.dogrulama ? dogrula(D) : null;
  if (nash && !nash.nash) bl.push({ kod: 'dengeYok', onem: 'dusuk', veri: { kazanc: nash.enBuyukKazanc, siralama: D.c.ind.some(b => b.tur === 'siralama') }, yama: null });
  return { surum: SURUM, kural, ortam, tohum, gerceklesme: gs, kisiler, S, B, bulgular: bl, nash, sure: Date.now() - t0, ekipTanim: girdi.ekip || {} };
}

export function karsilastir(girdi = {}) {
  const kurallar = (Array.isArray(girdi.kurallar) ? girdi.kurallar : []).slice(0, SINIR.kural);
  if (!kurallar.length) throw Object.assign(new Error('kuralYok'), { code: 'kuralYok' });
  const tohum = Math.abs(Math.floor(Number(girdi.tohum) || 1)) % 2147483647 || 1;
  const on = { kisiler: ekipKur(girdi.ekip || {}, tohum), baz: {} };
  const sonuclar = kurallar.map(k => calistir({ ...girdi, kural: k, tohum }, on));
  return { sonuclar, siralama: dengeliSira(sonuclar) };
}

// Dengeli sıra: çıktı (↑), birim maliyet (↓), gerçek hata (↓), zor iş yoğunlaşması (↓), emek-kazanç uyumu (↑), yüksek önemli açık (↓)
export const KARAR_OLCUTLERI = [
  ['cikti', 1], ['birimMaliyet', -1], ['hataGercek', -1], ['zorYogunluk', -1], ['emekUyum', 1], ['yuksekAcik', -1],
];
export function dengeliSira(sonuclar) {
  const deger = (s, k) => k === 'yuksekAcik' ? s.bulgular.filter(b => b.onem === 'yuksek').length : (s.S.M[k] ?? 0);
  const puan = sonuclar.map(() => 0);
  for (const [k, yon] of KARAR_OLCUTLERI) {
    const v = sonuclar.map(s => deger(s, k)), lo = Math.min(...v), hi = Math.max(...v);
    v.forEach((x, i) => { puan[i] += hi > lo ? (yon > 0 ? (x - lo) / (hi - lo) : (hi - x) / (hi - lo)) : 0.5; });
  }
  return puan.map((p, i) => ({ i, puan: p / KARAR_OLCUTLERI.length })).sort((a, b) => b.puan - a.puan);
}

// Bir bulgunun yamasını dene: önce ve sonra.
export function dene(girdi, bulgu) {
  const once = calistir(girdi);
  const b = typeof bulgu === 'number' ? once.bulgular[bulgu] : once.bulgular.find(x => x.kod === bulgu);
  if (!b) throw Object.assign(new Error('bulguYok'), { code: 'bulguYok' });
  const y = yamaUygula(b, once.kural, once.ortam, once.S, once.B);
  if (!y) throw Object.assign(new Error('yamaYok'), { code: 'yamaYok' });
  const sonra = calistir({ ...girdi, kural: y.kural, ortam: y.ortam });
  return { bulgu: b, once, sonra };
}

/**
 * Varsayım duyarlılığı (denetim GH-032): sonuç, davranış varsayımlarına ne kadar bağlı?
 * Kişilerin teşvike duyarlılığı (eta) ve dürüstlüğü (dur) ×0,5 ve ×1,5 ile, ayrıca rastgele ay tohumu değiştirilerek
 * kural yeniden çalıştırılır. Dönen: her senaryonun primsize göre değişimi ve aralık; "yön" (çıktı artar mı, maliyet
 * düşer mi) bütün senaryolarda aynıysa sonuç varsayımlara karşı sağlamdır, değilse tek tahmin gibi sunulmamalıdır.
 * Eta ve dur, kalibrasyonla dökümden ayrılamayan (docs/PROJE.md, Kalibrasyon) ve en çok tartışılan iki varsayımdır.
 */
export const DUYARLILIK_SENARYOLARI = [
  ['temel', {}], ['duyarlilikDusuk', { eta: 0.5 }], ['duyarlilikYuksek', { eta: 1.5 }],
  ['durustlukDusuk', { dur: 0.5 }], ['durustlukYuksek', { dur: 1.5 }], ['baskaAylar', { tohum: 7919 }],
];
export function duyarlilik(girdi = {}) {
  const tohum = Math.abs(Math.floor(Number(girdi.tohum) || 1)) % 2147483647 || 1;
  const temelKisiler = ekipKur(girdi.ekip || {}, tohum);
  const senaryolar = DUYARLILIK_SENARYOLARI.map(([ad, d]) => {
    const kisiler = temelKisiler.map((k) => ({ ...k, eta: k.eta * (d.eta ?? 1), dur: k.dur * (d.dur ?? 1) }));
    const r = calistir({ ...girdi, tohum: d.tohum ?? tohum, gerceklesme: Math.min(Number(girdi.gerceklesme) || 10, 10) }, { kisiler, baz: {} });
    return { ad, carpan: d, degisim: degisim(r.S, r.B), yuksekAcik: r.bulgular.filter((b) => b.onem === 'yuksek').length };
  });
  const aralik = (k) => { const v = senaryolar.map((x) => x.degisim[k]); return { en: Math.min(...v), ust: Math.max(...v) }; };
  const ayniYon = (k) => { const v = senaryolar.map((x) => Math.sign(Math.round(x.degisim[k] * 1000))); return v.every((y) => y === v[0]); };
  const sagLam = { cikti: ayniYon('cikti'), birimMaliyet: ayniYon('birimMaliyet') };
  return {
    senaryolar,
    aralik: { cikti: aralik('cikti'), birimMaliyet: aralik('birimMaliyet'), hataGercek: aralik('hataGercek') },
    saglam: sagLam.cikti && sagLam.birimMaliyet,
    yonler: sagLam,
  };
}

// Tek cümlelik özet
const yz = (dil, x, d = 1) => dil === 'en' ? bicim(dil, x * 100, d) + '%' : '%' + bicim(dil, x * 100, d);
const tl = (dil, x) => dil === 'en' ? '₺' + bicim(dil, Math.round(x)) : bicim(dil, Math.round(x)) + ' ₺';
export function degisim(S, B) {
  return { cikti: B.M.cikti ? S.M.cikti / B.M.cikti - 1 : 0, birimMaliyet: B.M.birimMaliyet ? S.M.birimMaliyet / B.M.birimMaliyet - 1 : 0, hataGercek: S.M.hataGercek - B.M.hataGercek };
}
export function ozetCumle(sonuc, dil = 'tr') {
  const d = degisim(sonuc.S, sonuc.B), M = sonuc.S.M, tr = dil !== 'en';
  if (!derle(sonuc.kural).degiskenVar && !sonuc.kural.bloklar.some(b => b.tur === 'hata')) return tr ? 'Prim yok: herkes alışkanlığıyla çalışır. Bu, diğer kuralların karşılaştırıldığı başlangıç noktasıdır.' : 'No bonus: everyone works out of habit. This is the baseline other rules are compared with.';
  const ilk = sonuc.bulgular.find(b => b.onem !== 'dusuk');
  const yon = (x, a, z) => Math.abs(x) < 0.0005 ? (tr ? 'değişmiyor' : 'is unchanged') : (x > 0 ? a : z);
  const kat = sonuc.ortam.maliyetKat, isv = kat > 1 ? (tr ? ` (işverene ${tl(dil, M.primKisi * kat)})` : ` (${tl(dil, M.primKisi * kat)} for the employer)`) : '';
  const prim = M.primKisi >= 0
    ? (tr ? `kişi başı brüt prim ayda ${tl(dil, M.primKisi)}${isv}` : `the gross bonus is ${tl(dil, M.primKisi)} per person a month${isv}`)
    : (tr ? `kişi başı ayda ortalama ${tl(dil, -M.primKisi)} kesinti var` : `people lose ${tl(dil, -M.primKisi)} a month on average`);
  let s = tr
    ? `Modele göre bu kuralla çıktı ${yz(dil, Math.abs(d.cikti))} ${yon(d.cikti, 'artıyor', 'azalıyor')}; ${prim}, iş birimi başına maliyet ${yz(dil, Math.abs(d.birimMaliyet))} ${yon(d.birimMaliyet, 'artıyor', 'düşüyor')}.`
    : `In the model, with this rule output ${yon(d.cikti, 'rises', 'falls')} by ${yz(dil, Math.abs(d.cikti))}; ${prim} and cost per work unit ${yon(d.birimMaliyet, 'rises', 'falls')} by ${yz(dil, Math.abs(d.birimMaliyet))}.`;
  s = s.replace(/%0 (değişmiyor)/, '$1').replace(/ by 0% is unchanged/, ' is unchanged');
  if (ilk) s += (tr ? ' Dikkat: ' : ' Watch out: ') + bulguMetni(ilk, dil).baslik.toLocaleLowerCase(tr ? 'tr' : 'en') + '.';
  else s += tr ? ' Belirgin bir açık bulunmadı.' : ' No clear loophole found.';
  return s;
}

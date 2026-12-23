// Teşvik Laboratuvarı · ekip ve ortam: tip sayılarından kişileri kurar (tohumlu küçük farklarla),
// dışarıdan gelen kişi listesini ve ortam ayarlarını doğrular.
import { TIPLER, TIP_SIRA, PARAM_ARALIK, ORTAM, ORTAM_ARALIK, ADLAR, ADLAR_EN, SINIR } from './model.js';
import { Rng } from './rng.js';

const sayi = (v, d) => { const n = typeof v === 'string' ? Number(v.replace(',', '.')) : Number(v); return Number.isFinite(n) ? n : d; };
const sinirla = (v, a, b) => Math.min(b, Math.max(a, v));
const metin = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);

export const VARSAYILAN_EKIP = { hizli: 4, titiz: 3, ortalama: 8, bedavaci: 3, yeni: 2 };

export function ortamDuzelt(o = {}) {
  const out = {};
  for (const [k, v] of Object.entries(ORTAM)) {
    if (typeof v === 'boolean') out[k] = o[k] == null ? v : !!o[k];
    else { const [a, b] = ORTAM_ARALIK[k] || [-Infinity, Infinity]; out[k] = sinirla(sayi(o[k], v), a, b); }
  }
  if (out.eMax < out.eMin + 0.1) out.eMax = out.eMin + 0.1;
  return out;
}

// Kişi: { ad, tip, ...parametreler, kaynak: { v: 'dokum'|'tip', ... } }
export function kisiDuzelt(p = {}, i = 0) {
  const tip = TIPLER[p.tip] ? p.tip : 'ortalama', t = TIPLER[tip], out = { ad: metin(p.ad, 40) || ornekAd(i), tip };
  for (const [k, [a, b]] of Object.entries(PARAM_ARALIK)) out[k] = sinirla(sayi(p[k], t[k]), a, b);
  out.q0 = Math.round(out.q0);
  out.kaynak = p.kaynak && typeof p.kaynak === 'object' ? { v: p.kaynak.v === 'dokum' ? 'dokum' : 'tip', k: p.kaynak.k === 'dokum' ? 'dokum' : 'tip' } : { v: 'tip', k: 'tip' };
  return out;
}

// Örnek kişinin adı: arayüz diline göre (dil yoksa Türkçe); 60 kişiden sonra "Ali 2"
const ornekAd = (i, dil) => { const A = dil === 'en' ? ADLAR_EN : ADLAR; return A[i % A.length] + (i >= A.length ? ' ' + (Math.floor(i / A.length) + 1) : ''); };

// Tip sayılarından ekip: hız ±%6, hata oranı ±%15 civarında kişiden kişiye fark (tohumlu).
export function ekipKur(spec = {}, tohum = 1) {
  if (Array.isArray(spec.kisiler) && spec.kisiler.length) return spec.kisiler.slice(0, SINIR.kisi).map((p, i) => kisiDuzelt(p, i));
  const sayilar = {};
  for (const t of TIP_SIRA) sayilar[t] = Math.round(sinirla(sayi(spec.tipler && spec.tipler[t], spec.tipler ? 0 : VARSAYILAN_EKIP[t]), 0, SINIR.kisi));
  const rng = new Rng(tohum).alt('ekip'), kisiler = [];
  for (const t of TIP_SIRA) for (let j = 0; j < sayilar[t]; j++) {
    if (kisiler.length >= SINIR.kisi) break;
    const b = TIPLER[t], i = kisiler.length;
    kisiler.push(kisiDuzelt({ ...b, tip: t, ad: ornekAd(i, spec.dil),
      v: Math.round(b.v * (1 + 0.06 * rng.normal()) * 10) / 10, k: Math.round(b.k * Math.exp(0.15 * rng.normal()) * 100) / 100 }, i));
  }
  return kisiler;
}

// Teşvik Laboratuvarı · ölçütler: dengedeki beklenen değerler (kişi kişi) ve rastgele ayların aralıkları.
import { baglam, beklenen, enIyiTepki, efor0, gerceklesme, Phi } from './denge.js';

export function gini(xs) {
  const a = xs.filter(Number.isFinite).slice().sort((x, y) => x - y), n = a.length;
  if (!n) return 0; const s = a.reduce((t, x) => t + x, 0); if (s <= 0) return 0;
  let w = 0; a.forEach((x, i) => { w += (2 * (i + 1) - n - 1) * x; });
  return w / (n * s);
}
function sira(xs) { const o = xs.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]), r = new Array(xs.length); let i = 0; while (i < o.length) { let j = i; while (j + 1 < o.length && o[j + 1][0] === o[i][0]) j++; for (let k = i; k <= j; k++) r[o[k][1]] = (i + j) / 2 + 1; i = j + 1; } return r; }
export function spearman(x, y) {
  const n = x.length; if (n < 3) return null;
  const rx = sira(x), ry = sira(y), mx = (n + 1) / 2;
  let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { a += (rx[i] - mx) * (ry[i] - mx); b += (rx[i] - mx) ** 2; c += (ry[i] - mx) ** 2; }
  return b && c ? a / Math.sqrt(b * c) : null;
}
const yuzdelik = (xs, p) => { const a = xs.slice().sort((x, y) => x - y); if (!a.length) return 0; const k = (a.length - 1) * p, i = Math.floor(k); return a[i] + (a[Math.min(a.length - 1, i + 1)] - a[i]) * (k - i); };

// Kuraldaki bireysel eşikler (kümelenme ve vazgeçme için)
function esikler(c) {
  const out = [];
  for (const b of c.ind) {
    if (b.tur === 'esik') out.push({ olcu: b.olcu, esik: b.esik, tur: 'esik' });
    if (b.tur === 'adet' && b.esik > 0) out.push({ olcu: b.olcu, esik: b.esik, tur: 'adet' });
    if (b.tur === 'kademe') b.basamaklar.forEach((s, i) => out.push({ olcu: b.olcu, esik: s.esik, tur: 'kademe', basamak: i }));
  }
  return out;
}

// D: denge sonucu. baz: aynı ekip ve ortamda primsiz denge (alışkanlıklar). gerceklesmeSayisi: aralıklar için ay sayısı.
export function olc(D, { gerceklesmeSayisi = 20, tohum = 1 } = {}) {
  const { c, ortam, kisiler, X, P, kappa } = D, n = kisiler.length;
  const ES = esikler(c);
  const K = kisiler.map((p, i) => {
    const ctx = baglam(i, kisiler, X, P, c, ortam, kappa), x = X[i], r = beklenen(p, x, ctx), pr = r.pr;
    const e0 = efor0(p, ctx), neden = [];
    if (x.a > 0) neden.push('kolayIs');
    if (x.q < p.q0) neden.push('ozensiz'); else if (x.q > p.q0) neden.push('ozenli');
    const h0 = D.G.h.reduce((m, h) => Math.abs(h - p.h0) < Math.abs(m - p.h0) ? h : m, D.G.h[0]);
    if (x.h < h0) neden.push('yardimAzaldi'); else if (x.h > h0) neden.push('yardimArtti');
    if (x.g > 0) neden.push('gizliyor');
    if (x.b > 0) neden.push('kaydiriyor');
    if (x.e >= ortam.eMax - 1e-9) neden.push('tempoSiniri');
    else if (x.e >= p.e0 + 0.074) neden.push('dahaCok');
    if (x.e <= p.e0 - 0.074) neden.push('dahaAz');
    const esikDurum = [];
    for (const t of ES) {
      const q = r.Q[t.olcu], pGec = Phi((q - t.esik) / (q * r.sig));
      esikDurum.push({ ...t, q, pGec });
    }
    const ilk = esikDurum.filter(t => t.tur !== 'kademe' || t.basamak === 0).sort((a, b) => a.esik - b.esik)[0];
    // Eşiğin hemen üstü: dalgalanmaya karşı bırakılan pay kadar (yaklaşık 3σ) üstü da "eşikte durmak" sayılır
    const pencere = 1 + 3 * r.sig + 0.01;
    const yakin = esikDurum.find(t => t.tur !== 'adet' && t.q >= t.esik && t.q <= t.esik * pencere);
    if (yakin && x.e < ortam.eMax - 1e-9) neden.push('esikteDuruyor');
    if (ilk && ilk.tur !== 'adet' && ilk.pGec < 0.15 && x.e <= e0 + 0.026) neden.push('vazgecti');
    if (c.tavan && c.degiskenVar && r.EV >= 0.9 * c.tavan.tutar * (1 - r.pKalite)) neden.push('tavanda');
    if (r.pKalite > 0.5) neden.push('kaliteKapisi');
    if (r.kesinti > 0.5) neden.push('kesinti');
    if (e0 < p.e0 - 0.02) neden.push('ekipYavas');
    let hedefsiz = null;
    if (c.hedef) {
      const y = enIyiTepki(p, x, { ...ctx, gelecekYok: true }, D.G);
      if (y.e >= x.e + 0.049) { neden.push('hedefYukselmesin'); hedefsiz = y.e; }
    }
    return { ad: p.ad, tip: p.tip, x, e0, f: pr.f, L: pr.L, W: pr.W, zor: pr.zor, yardim: x.h, yardimIs: pr.yardim, E: pr.E, gizli: r.gizli, sayilan: r.sayilan,
      ucret: r.mean, prim: r.prim, sd: r.sd, kesinti: r.kesinti, pKalite: r.pKalite, esik: esikDurum, neden, hedefsiz, kaynak: p.kaynak };
  });
  const top = (f) => K.reduce((t, k) => t + f(k), 0);
  const L = top(k => k.L), W = top(k => k.W) + top(k => k.yardimIs), E = top(k => k.E), S = top(k => k.sayilan), U = top(k => k.ucret), PR = top(k => k.prim);
  // Zor iş yoğunlaşması: zor işin en çok bindiği beşte birin ortalama zor satır payı (herkes eşit alırsa = zorPay)
  const fler = K.map(k => k.f).sort((a, b) => b - a), q5 = Math.max(1, Math.ceil(n / 5));
  const esikOzet = ES.map(t => {
    const ds = K.map(k => k.esik.find(e => e.olcu === t.olcu && e.esik === t.esik && e.tur === t.tur));
    const pencere = 1 + 3 * ortam.dalga + 0.01;
    return { ...t, pencere, gecen: ds.filter(d => d.pGec >= 0.5).length, yakin: K.filter((k, i) => ds[i].q >= t.esik && ds[i].q <= t.esik * pencere && k.x.e < ortam.eMax - 1e-9).length };
  });
  const M = {
    n, cikti: W, satir: L, hataGercek: L ? E / L * 1000 : 0, hataSayilan: L ? S / L * 1000 : 0, gizliPay: E ? top(k => k.gizli) / E : 0,
    ucretToplam: U, primToplam: PR, primKisi: PR / n, birimMaliyet: W ? U * ortam.maliyetKat / W : 0, gini: gini(K.map(k => k.ucret)),
    zorYogunluk: fler.slice(0, q5).reduce((t, x) => t + x, 0) / q5, zorEnCok: K.map((k, i) => [k.f, i]).sort((a, b) => b[0] - a[0]).slice(0, q5).map(([f, i]) => ({ ad: K[i].ad, f })),
    yardim: top(k => k.yardim), emekUyum: spearman(K.map(k => k.W + k.yardimIs), K.map(k => k.ucret)), eforOrt: top(k => k.x.e) / n,
    kesintiKisi: K.filter(k => k.kesinti > 0.5).length, kesintiEnCok: Math.max(0, ...K.map(k => k.kesinti)),
    esikler: esikOzet, vazgecen: K.filter(k => k.neden.includes('vazgecti')).length, yakinsadi: D.yakinsadi, tur: D.tur,
  };
  // Rastgele aylar: aralıklar (10. ve 90. yüzdelik)
  const ay = [];
  for (let s = 1; s <= gerceklesmeSayisi; s++) {
    const g = gerceklesme(D, tohum * 1000 + s);
    const Lg = g.R.reduce((t, r) => t + r.L, 0), Wg = g.R.reduce((t, r) => t + r.W + r.yardim, 0), Ug = g.ucret.reduce((t, u) => t + u.toplam, 0);
    ay.push({ cikti: Wg, primKisi: g.ucret.reduce((t, u) => t + u.prim, 0) / n, birimMaliyet: Wg ? Ug * ortam.maliyetKat / Wg : 0,
      hataGercek: Lg ? g.R.reduce((t, r) => t + r.E, 0) / Lg * 1000 : 0, hataSayilan: Lg ? g.R.reduce((t, r) => t + r.sayilan, 0) / Lg * 1000 : 0, gini: gini(g.ucret.map(u => u.toplam)) });
  }
  const aralik = {};
  if (ay.length) for (const k of Object.keys(ay[0])) { const v = ay.map(a => a[k]); aralik[k] = [yuzdelik(v, 0.1), yuzdelik(v, 0.9)]; }
  M.aralik = aralik;
  return { M, K };
}

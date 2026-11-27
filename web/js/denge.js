// Teşvik Laboratuvarı · denge: her kişi, diğerlerinin davranışı sabitken kendi faydasını en çoklayan
// davranışı seçer; kimse değiştirmek istemeyene kadar sırayla tekrarlanır (Nash dengesi).
//
// Davranış x = { e: efor, q: özen (0/1/2), a: kolay iş seçme, h: yardım saati, g: gizlenen hata payı, b: iş kaydırma }.
// Beklenen ücret, kişinin aylık çıktısındaki dalgalanma u ~ N(1, σ) üzerinden KAPALI BİÇİMDE hesaplanır:
// prim u'nun parça parça doğrusal (basamaklı) bir fonksiyonudur, her parçanın beklentisi normal dağılım
// formülüyle tam bulunur. Böylece eşik primi gibi basamaklı kurallarda bile fayda eforla pürüzsüz değişir.
import { OZEN, ADIMLAR, KOLAY_SECIM_GUCU, YARDIM_VERIM } from './model.js';
import { derle } from './kural.js';
import { Rng } from './rng.js';

// Normal dağılım (Abramowitz-Stegun 7.1.26, hata < 1,5e-7)
function erf(x) {
  const s = x < 0 ? -1 : 1; x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return s * y;
}
export const Phi = x => x === Infinity ? 1 : x === -Infinity ? 0 : 0.5 * (1 + erf(x / Math.SQRT2));
export const phi = x => Number.isFinite(x) ? Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI) : 0;

export function izgara(ortam, c) {
  const e = []; for (let v = ortam.eMin; v <= ortam.eMax + 1e-9; v += ADIMLAR.efor) e.push(Math.round(v * 1000) / 1000);
  return {
    e, q: [0, 1, 2],
    a: ortam.isSecimi ? ADIMLAR.secim : [0],
    h: ADIMLAR.yardim.filter(h => h < ortam.saat),
    g: c.cezaVar ? ADIMLAR.gizle : [0],
    b: ortam.kaydirma ? [0, 1] : [0],
  };
}
const yakin = (liste, v) => liste.reduce((m, x) => Math.abs(x - v) < Math.abs(m - v) ? x : m, liste[0]);
export function aliskanlik(p, ortam, c) {
  const G = izgara(ortam, c);
  return { e: yakin(G.e, p.e0), q: p.q0, a: 0, h: yakin(G.h, p.h0), g: 0, b: 0 };
}

// Üretim: zor iş payı f, satır L, iş içeriği W (zor satır zorKat sayılır), gerçek hata E.
export function uretim(p, x, ortam, kappa) {
  const T = Math.max(0, ortam.saat - x.h);
  const m = ortam.isSecimi ? 1 - KOLAY_SECIM_GUCU * x.a : 1;
  const f = Math.min(1, ortam.zorPay * kappa * m);
  const oz = OZEN[x.q];
  const W = T * p.v * x.e * oz.hiz;
  const L = W / (1 + f * (ortam.zorKat - 1));
  const E = L * p.k / 1000 * oz.hata;
  const yardim = x.h * p.v * x.e * YARDIM_VERIM;
  return { T, f, L, W, E, zor: L * f, yardim };
}
// Yardımın ekip toplamına katkısı: zorluk ölçüsünde iş içeriği, ham ölçüde ortalama zorlukla satıra çevrilir.
const yardimOlcu = (pr, olcu, ortam) => olcu === 'zorluk' ? pr.yardim : pr.yardim / (1 + ortam.zorPay * (ortam.zorKat - 1));

// Zor işlerin dağılımı: kolay iş seçenler daha az zor iş alır, kalan zor iş diğerlerine biner.
// Toplam zor satır her zaman zorPay × toplam satır olacak biçimde kappa çarpanı bulunur.
export function dagit(kisiler, X, ortam) {
  let kappa = 1;
  for (let t = 0; t < 8; t++) {
    let L = 0, ZL = 0;
    for (let i = 0; i < kisiler.length; i++) {
      const pr = uretim(kisiler[i], X[i], ortam, kappa); L += pr.L; ZL += pr.zor;
    }
    if (ZL <= 0) break;
    const yeni = kappa * (ortam.zorPay * L) / ZL;
    if (Math.abs(yeni - kappa) < 1e-6) { kappa = yeni; break; }
    kappa = yeni;
  }
  return kappa;
}

// u ~ N(1, σ) için doğrusal parçanın [a, b) aralığındaki beklenen değeri ve ikinci momenti.
function parca(a, b, al, be, sig) {
  const A = (a - 1) / sig, B = (b - 1) / sig;
  const dF = Phi(B) - Phi(A), pA = phi(A), pB = phi(B);
  const ApA = Number.isFinite(A) ? A * pA : 0, BpB = Number.isFinite(B) ? B * pB : 0;
  const m1 = dF + sig * (pA - pB);
  const m2 = dF + 2 * sig * (pA - pB) + sig * sig * (dF + ApA - BpB);
  return { m0: dF, e: al * dF + be * m1, e2: al * al * dF + 2 * al * be * m1 + be * be * m2 };
}

// Kişinin değişken ücretinin u'ya göre parçaları (azalmayan fonksiyon), tavan uygulanmış hâli.
function parcalar(Q, ctx, kayma, sig) {
  const c = ctx.c, ev = [];
  for (const b of c.ind) {
    const q = Q[b.olcu]; if (!(q > 0)) continue;
    if (b.tur === 'adet') ev.push({ u: b.esik * kayma / q, j: 0, d: b.oran * q });
    else if (b.tur === 'esik') ev.push({ u: b.esik * kayma / q, j: b.tutar, d: 0 });
    else if (b.tur === 'kademe') { let o = 0; for (const s of b.basamaklar) { ev.push({ u: s.esik * kayma / q, j: s.tutar - o, d: 0 }); o = s.tutar; } }
    else if (b.tur === 'siralama') ev.push({ u: kesimKendi(ctx.kesim[b.olcu], q, sig) / q, j: b.tutar, d: 0 });
  }
  if (c.ekip) {
    const b = c.ekip, q = Q[b.olcu];
    if (q > 0) {
      const Qo = ctx.digerToplam[b.olcu] + Q['yardim_' + b.olcu];
      const pay = b.paylasim === 'esit' ? 1 / ctx.n : q / Math.max(1e-9, Qo + q);
      ev.push({ u: (ctx.n * b.esik - Qo) / q, j: 0, d: b.oran * q * pay });
    }
  }
  const lo = Math.max(0, 1 - 9 * sig), hi = 1 + 9 * sig;
  ev.sort((x, y) => x.u - y.u);
  let V = 0, s = 0, i = 0;
  for (; i < ev.length && ev[i].u <= lo; i++) { V += ev[i].j + ev[i].d * (lo - ev[i].u); s += ev[i].d; }
  const cap = c.tavan ? c.tavan.tutar : Infinity, seg = [];
  let u = lo; V = Math.min(V, cap); if (V >= cap) s = 0;
  const ekle = (a, b, al, be) => { if (b > a) seg.push([a, b, al, be]); };
  while (u < hi) {
    const nu = i < ev.length ? Math.min(ev[i].u, hi) : hi;
    if (s > 0 && V + s * (nu - u) > cap) { const uc = u + (cap - V) / s; ekle(u, uc, V - s * u, s); ekle(uc, nu, cap, 0); V = cap; s = 0; }
    else { ekle(u, nu, V - s * u, s); V += s * (nu - u); }
    u = nu;
    if (i < ev.length && ev[i].u <= hi) { V = Math.min(cap, V + ev[i].j); if (V < cap) s += ev[i].d; else s = 0; i++; }
  }
  seg[0] && (seg[0][0] = -Infinity); seg.length && (seg[seg.length - 1][1] = Infinity);
  if (!seg.length) seg.push([-Infinity, Infinity, 0, 0]);
  return seg;
}

// Beklenen ücret ve dağılım bilgisi. kayma: hedef yükseltmede eşiklerin çarpanı.
export function beklenen(p, x, ctx, kayma = 1) {
  const { c, ortam } = ctx;
  // Kişi kendi kolay iş seçiminin zor iş dağılımını (kappa) nasıl değiştirdiğini hesaba katar.
  const pr = uretim(p, x, ortam, ctx.kappaA && ctx.kappaA.has(x.a) ? ctx.kappaA.get(x.a) : ctx.kappa);
  const Q = { ham: pr.L, zorluk: pr.W, yardim_ham: yardimOlcu(pr, 'ham', ortam), yardim_zorluk: yardimOlcu(pr, 'zorluk', ortam) };
  const sig = Math.max(1e-6, ortam.dalga * (x.b ? 0.4 : 1));
  // hata: gizlenen, bildirilen, yakalanan, sayılan
  const gizli = pr.E * x.g, bildirilen = pr.E - gizli, yakalanan = gizli * c.aud, sayilan = bildirilen + yakalanan;
  let pKalite = 0;
  if (c.kalite && c.degiskenVar) {
    const lim = c.kalite.sinir * pr.L / 1000, sd = Math.sqrt(Math.max(1e-9, bildirilen + yakalanan));
    pKalite = 1 - Phi((lim + 0.5 - sayilan) / sd);
  }
  const m = 1 - pKalite * (c.kalite && c.kalite.etki === 'yarim' ? 0.5 : 1);
  const ceza = c.hata ? c.hata.tutar * (bildirilen + yakalanan * c.carpan) : 0;
  let EV = 0, EV2 = 0, Enet = 0, P = [];
  if (c.degiskenVar) {
    for (const [a, b, al, be] of parcalar(Q, ctx, kayma, sig)) {
      const r = parca(a, b, al, be, sig); EV += r.e; EV2 += r.e2;
      if (c.hata && c.hata.kaynak === 'prim' && ceza > 0) {
        // max(0, m·V - ceza): V'nin parçasını sıfır noktasında böl
        const al2 = m * al - ceza, be2 = m * be;
        if (be2 === 0) { if (al2 > 0) Enet += al2 * r.m0; }
        else { const u0 = -al2 / be2, aa = Math.max(a, u0); if (aa < b) Enet += parca(aa, b, al2, be2, sig).e; }
      }
    }
  }
  let net, kesinti = 0;
  if (c.hata && c.hata.kaynak === 'prim' && ceza > 0) net = Enet;
  else { net = m * EV - ceza; if (ceza > 0) { /* tabandan kesinti = E[max(0, ceza - mV)] */ kesinti = Math.max(0, ceza - m * EV); } }
  const varV = Math.max(0, m * m * (EV2 - EV * EV));
  return { mean: c.taban + net, sd: Math.sqrt(varV), EV: m * EV, prim: net, kesinti, pKalite, ceza, pr, Q, gizli, bildirilen, yakalanan, sayilan, sig };
}

// Fayda: beklenen ücret − belirsizlik cezası − efor ve alışkanlıktan ayrılma maliyetleri + hedef yükseltmenin gelecek etkisi.
export function fayda(p, x, ctx, ref) {
  const r = beklenen(p, x, ctx);
  const { c, ortam } = ctx, W0 = Math.max(10000, c.taban), atalet = 1 / ortam.akilcilik;
  const e0 = efor0(p, ctx);
  let u = r.mean - p.risk * 0.5 * r.sd;
  u -= atalet * (W0 / p.eta) * (x.e - e0) ** 2 / 2;
  u -= atalet * p.tau * W0 * 0.015 * Math.abs(x.q - p.q0);
  u -= p.zeta * W0 * 0.03 * x.a;
  u -= atalet * p.chi * W0 * 0.001 * Math.abs(x.h - p.h0);
  u -= p.dur * W0 * 0.0025 * r.pr.E * x.g;
  u -= p.dur * W0 * 0.004 * x.b;
  let gelecek = 0;
  if (c.hedef && ref && !ctx.gelecekYok) {
    const q = r.Q[c.ana.olcu], th = c.ana.esik;
    const kayma = 1 + c.hedef.oran * Math.max(0, q - th) / th;
    // Kişi, gelecek ay da aynı davranırsa yükselen eşik yüzünden ne kaybedeceğini hesaba katar.
    if (kayma > 1) gelecek = -ortam.iskonto * (r.mean - beklenen(p, x, ctx, kayma).mean);
  }
  return { u: u + gelecek, r, gelecek };
}
// Karşılıklılık: ekip priminde kişi alışkanlık eforunu ekibin ortalamasına doğru kaydırır.
export const efor0 = (p, ctx) => p.e0 + p.recip * ctx.c.ekipAgirlik * (ctx.eOrt - p.e0);

// i. kişi için bağlam: diğerlerinin toplamı, sıralama kesim değerleri, ortalama efor.
export function baglam(i, kisiler, X, P, c, ortam, kappa, kesinKappa = true, Pinanc = null) {
  const n = kisiler.length, dt = { ham: 0, zorluk: 0 };
  let eT = 0;
  for (let j = 0; j < n; j++) {
    if (j === i) continue;
    dt.ham += P[j].L + yardimOlcu(P[j], 'ham', ortam); dt.zorluk += P[j].W + yardimOlcu(P[j], 'zorluk', ortam);
    eT += X[j].e;
  }
  const kesim = {};
  for (const b of c.ind) if (b.tur === 'siralama') kesim[b.olcu] = siralamaTablo(Pinanc || P, X, ortam, b.olcu, Math.max(1, Math.round(b.pay * n)), i);
  let kappaA = null;
  if (kesinKappa && ortam.isSecimi && n > 1) {
    kappaA = new Map();
    for (const a of [0, 0.5, 1]) { if (a === X[i].a) { kappaA.set(a, kappa); continue; } const Y = X.slice(); Y[i] = { ...X[i], a }; kappaA.set(a, dagit(kisiler, Y, ortam)); }
  }
  return { c, ortam, kappa, kappaA, n, digerToplam: dt, kesim, eOrt: n > 1 ? eT / (n - 1) : kisiler[i].e0 };
}

// Sıralama primi: ortak kesim değeri c, herkesin kazanma olasılıklarının toplamı ödül sayısına (k) eşit olacak
// biçimde bulunur: Σ Φ((Q_j − c) / (Q_j σ_j)) = k. Böylece kazanma olasılığı çıktıyla pürüzsüz değişir ve
// beklenen toplam ödül k × tutar olur. Kişi kendi çıktısının c'yi yükselttiğini de hesaba katar: diğerlerinin
// katkısı bir kez tabloya dökülür (siralamaTablo), kişinin her denemesinde c yeniden çözülür (kesimKendi).
export function siralamaTablo(P, X, ortam, olcu, k, haric = -1) {
  const Q = P.map(pr => olcu === 'zorluk' ? pr.W : pr.L), S = X.map(x => Math.max(1e-6, ortam.dalga * (x.b ? 0.4 : 1)));
  const hi = Math.max(1, ...Q) * 3, N = 240, adim = hi / N, deger = new Float64Array(N + 1);
  for (let g = 0; g <= N; g++) { const cc = g * adim; let t = 0; for (let j = 0; j < Q.length; j++) if (j !== haric && Q[j] > 0) t += Phi((Q[j] - cc) / (Q[j] * S[j])); deger[g] = t; }
  return { k, adim, deger, N, digerSayi: Q.length - (haric >= 0 ? 1 : 0) };
}
export function kesimKendi(T, q, sig) {
  if (T.k > T.digerSayi) return 0;
  const diger = cc => { const g = cc / T.adim, i = Math.min(T.N - 1, Math.max(0, Math.floor(g))), f = Math.min(1, Math.max(0, g - i)); return T.deger[i] * (1 - f) + T.deger[i + 1] * f; };
  const top = cc => diger(cc) + (q > 0 ? Phi((q - cc) / (q * sig)) : 0);
  let lo = 0, hi = T.adim * T.N;
  for (let t = 0; t < 40; t++) { const m = (lo + hi) / 2; if (top(m) > T.k) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

function esit(x, y) { return x.e === y.e && x.q === y.q && x.a === y.a && x.h === y.h && x.g === y.g && x.b === y.b; }

// Koordinat koordinat en iyi tepki: her boyutu sırayla tüm ızgarada dener, değişiklik kalmayana kadar.
export function enIyiTepki(p, x0, ctx, G) {
  const ref = { x: x0, ucret: beklenen(p, x0, ctx).mean };
  let x = { ...x0 }, en = fayda(p, x, ctx, ref).u;
  const bas = en, esikKazanc = 1e-4 * Math.max(10000, ctx.c.taban);
  // Eşik gibi basamaklı kurallarda tek boyutlu arama ortak sapmayı (efor + özen + iş seçimi birlikte) kaçırır:
  // önce bu dört boyutun tüm birleşimleri denenir, sonra her boyut tek tek.
  for (const e of G.e) for (const q of G.q) for (const a of G.a) for (const g of G.g) {
    if (e === x.e && q === x.q && a === x.a && g === x.g) continue;
    const y = { ...x, e, q, a, g }, u = fayda(p, y, ctx, ref).u;
    if (u > en + 1e-7) { en = u; x = y; }
  }
  for (let tur = 0; tur < 4; tur++) {
    let degisti = false;
    for (const boy of ['e', 'q', 'a', 'h', 'g', 'b']) {
      for (const v of G[boy]) {
        if (v === x[boy]) continue;
        const y = { ...x, [boy]: v }, u = fayda(p, y, ctx, ref).u;
        if (u > en + 1e-7) { en = u; x = y; degisti = true; }
      }
    }
    if (!degisti) break;
  }
  // Neredeyse eşit iki seçenek arasında gidip gelmeyi önlemek için kişi ancak kayda değer kazançta
  // (taban ücretin %0,01'i) davranış değiştirir. Doğrulama toleransı (%0,5) bunun çok üstünde.
  return en - bas > esikKazanc ? x : x0;
}

// Denge. kisiler: [{ ad, tip, v, k, eta, ... }], ortam: tam ortam.
export function denge(kisiler, kural, ortam, { tohum = 1, enCokTur = 40 } = {}) {
  const c = derle(kural), G = izgara(ortam, c), n = kisiler.length;
  const X = kisiler.map(p => aliskanlik(p, ortam, c));
  let kappa = dagit(kisiler, X, ortam);
  let P = kisiler.map((p, i) => uretim(p, X[i], ortam, kappa));
  const sira = new Rng(tohum).alt('sira').shuffle([...Array(n).keys()]);
  let tur = 0, yakinsadi = false, degisim = 0;
  // Sıralama primlerinde rakipler birbirine göre sürekli konum değiştirebilir (saf denge olmayabilir).
  // Aynı durum ikinci kez görülürse kişiler rakiplerin o ana kadarki ORTALAMA çıktısına göre karar verir
  // (fictitious play); bu çoğu zaman hesabı oturtur. Oturmazsa sonuç "denge bulunamadı" diye işaretlenir.
  const gorulen = new Set(); let inanc = null, inancSay = 0;
  const durum = () => X.map(x => `${x.e},${x.q},${x.a},${x.h},${x.g},${x.b}`).join('|');
  for (tur = 1; tur <= enCokTur; tur++) {
    let d = 0;
    if (c.ind.some(b => b.tur === 'siralama')) {
      const h = durum();
      if (!inanc && gorulen.has(h)) inanc = P.map(pr => ({ L: 0, W: 0 }));
      gorulen.add(h);
      if (inanc) { inancSay++; inanc.forEach((v, j) => { v.L += (P[j].L - v.L) / inancSay; v.W += (P[j].W - v.W) / inancSay; }); }
    }
    for (const i of sira) {
      const ctx = baglam(i, kisiler, X, P, c, ortam, kappa, true, inanc);
      const x = enIyiTepki(kisiler[i], X[i], ctx, G);
      if (!esit(x, X[i])) {
        X[i] = x; d++;
        kappa = dagit(kisiler, X, ortam);
        P = kisiler.map((p, j) => uretim(p, X[j], ortam, kappa));
      }
    }
    degisim += d;
    if (!d) { yakinsadi = true; break; }
  }
  return { c, ortam, kisiler, X, P, kappa, tur: Math.min(tur, enCokTur), yakinsadi, G };
}

// Nash doğrulaması: her kişi için tüm davranış ızgarası (diğerleri sabit) denenir.
// kazanc: tek başına değiştirerek elde edebileceği en büyük fayda artışı (taban ücretin oranı).
export function dogrula(D) {
  const { c, ortam, kisiler, X, P, kappa, G } = D, W0 = Math.max(10000, c.taban);
  let enBuyuk = 0, kim = -1;
  for (let i = 0; i < kisiler.length; i++) {
    const ctx = baglam(i, kisiler, X, P, c, ortam, kappa), p = kisiler[i];
    const ref = { x: X[i], ucret: beklenen(p, X[i], ctx).mean };
    const simdi = fayda(p, X[i], ctx, ref).u;
    let en = simdi;
    for (const e of G.e) for (const q of G.q) for (const a of G.a) for (const h of G.h) for (const g of G.g) for (const b of G.b) {
      const u = fayda(p, { e, q, a, h, g, b }, ctx, ref).u; if (u > en) en = u;
    }
    const k = (en - simdi) / W0;
    if (k > enBuyuk) { enBuyuk = k; kim = i; }
  }
  return { nash: enBuyuk <= 0.005, enBuyukKazanc: enBuyuk, kim };
}

// Gerçekleşme: bir ayın rastgele sonucu. Kurallar burada birebir (yaklaşımsız) uygulanır.
export function gerceklesme(D, tohum) {
  const { c, ortam, kisiler, X, P } = D, n = kisiler.length, rng = new Rng(tohum).alt('ay');
  const R = P.map((pr, i) => {
    const sig = ortam.dalga * (X[i].b ? 0.4 : 1), u = Math.max(0, 1 + sig * rng.normal());
    const E = rng.poisson(pr.E * u);
    let gizli = 0, yak = 0;
    for (let k = 0; k < E; k++) if (rng.next() < X[i].g) { gizli++; if (rng.next() < c.aud) yak++; }
    return { u, L: pr.L * u, W: pr.W * u, zor: pr.zor * u, E, gizli, yakalanan: yak, bildirilen: E - gizli, sayilan: E - gizli + yak, yardim: pr.yardim };
  });
  const top = { ham: 0, zorluk: 0 };
  for (const r of R) { top.ham += r.L + r.yardim / (1 + ortam.zorPay * (ortam.zorKat - 1)); top.zorluk += r.W + r.yardim; }
  const ql = (r, o) => o === 'zorluk' ? r.W : r.L;
  const kazanan = {};
  for (const b of c.ind.filter(b => b.tur === 'siralama')) {
    const k = Math.max(1, Math.round(b.pay * n));
    kazanan[b.olcu] = new Set([...R.keys()].sort((a, z) => ql(R[z], b.olcu) - ql(R[a], b.olcu) || a - z).slice(0, k));
  }
  const ucret = R.map((r, i) => {
    let V = 0;
    for (const b of c.ind) {
      const q = ql(r, b.olcu);
      if (b.tur === 'adet') V += b.oran * Math.max(0, q - b.esik);
      else if (b.tur === 'esik') V += q >= b.esik ? b.tutar : 0;
      else if (b.tur === 'kademe') { let t = 0; for (const s of b.basamaklar) if (q >= s.esik) t = s.tutar; V += t; }
      else if (b.tur === 'siralama') V += kazanan[b.olcu].has(i) ? b.tutar : 0;
    }
    if (c.ekip) {
      const b = c.ekip, havuz = b.oran * Math.max(0, top[b.olcu] - n * b.esik);
      const benim = ql(r, b.olcu), toplamKisi = R.reduce((s, x) => s + ql(x, b.olcu), 0);
      V += b.paylasim === 'esit' ? havuz / n : havuz * benim / Math.max(1e-9, toplamKisi);
    }
    if (c.tavan) V = Math.min(V, c.tavan.tutar);
    if (c.kalite && c.degiskenVar && r.sayilan / Math.max(1, r.L) * 1000 > c.kalite.sinir) V *= c.kalite.etki === 'yarim' ? 0.5 : 0;
    const ceza = c.hata ? c.hata.tutar * (r.bildirilen + r.yakalanan * c.carpan) : 0;
    let net, kesinti = 0;
    if (c.hata && c.hata.kaynak === 'prim') net = Math.max(0, V - ceza);
    else { net = V - ceza; kesinti = Math.max(0, ceza - V); }
    return { toplam: c.taban + net, prim: net, kesinti };
  });
  return { R, ucret };
}
